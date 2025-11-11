#!/usr/bin/env node

/**
 * AppShield WAF Build Automation Script
 * Builds all packages in the correct dependency order
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 AppShield WAF - Build Automation Started\n');

const projectRoot = process.cwd();

// Build order matters due to dependencies
const buildOrder = [
  'shared-types',      // Base types - no dependencies
  'shared-logger',     // Logging utilities - depends on shared-types
  'ml-security',       // ML components - depends on shared-types, shared-logger
  'rule-engine',       // Rule processing - depends on shared-types
  'distributed-core',  // Core server - depends on ml-security, rule-engine
  'analytics-engine',  // Analytics - depends on shared-types, ml-security
  'community-marketplace', // Marketplace - depends on shared-types
  'web-dashboard'      // Frontend - depends on shared-types
];

function runCommand(command, cwd = projectRoot) {
  console.log(`📦 Running: ${command}`);
  console.log(`📁 Directory: ${cwd}\n`);
  
  try {
    execSync(command, { 
      cwd, 
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'development' }
    });
    return true;
  } catch (error) {
    console.error(`❌ Command failed: ${command}`);
    console.error(`Error: ${error.message}\n`);
    return false;
  }
}

function buildPackage(packageName) {
  const packagePath = path.join(projectRoot, 'packages', packageName);
  
  if (!fs.existsSync(packagePath)) {
    console.log(`⚠️  Package ${packageName} not found, skipping...\n`);
    return true;
  }
  
  console.log(`🔨 Building package: ${packageName}`);
  console.log(`📂 Path: ${packagePath}`);
  
  // Check if package.json exists
  const packageJsonPath = path.join(packagePath, 'package.json');
  if (!fs.existsSync(packageJsonPath)) {
    console.log(`⚠️  No package.json found for ${packageName}, skipping...\n`);
    return true;
  }
  
  // Read package.json to check for build script
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  if (!packageJson.scripts || !packageJson.scripts.build) {
    console.log(`⚠️  No build script found for ${packageName}, skipping...\n`);
    return true;
  }
  
  // Clean previous build
  const distPath = path.join(packagePath, 'dist');
  if (fs.existsSync(distPath)) {
    console.log(`🧹 Cleaning previous build for ${packageName}`);
    runCommand('rm -rf dist', packagePath);
  }
  
  // Run build
  const success = runCommand('npm run build', packagePath);
  
  if (success) {
    console.log(`✅ Successfully built ${packageName}\n`);
  } else {
    console.log(`❌ Failed to build ${packageName}\n`);
  }
  
  return success;
}

async function main() {
  let allSuccessful = true;
  
  console.log('📋 Build Order:');
  buildOrder.forEach((pkg, index) => {
    console.log(`  ${index + 1}. ${pkg}`);
  });
  console.log('');
  
  // Install dependencies first (if Node.js available)
  console.log('📦 Installing dependencies...');
  if (runCommand('npm --version')) {
    console.log('📥 Installing root dependencies...');
    runCommand('npm install');
  } else {
    console.log('⚠️  npm not available - dependencies need to be installed manually');
  }
  console.log('');
  
  // Build packages in order
  for (const packageName of buildOrder) {
    const success = buildPackage(packageName);
    if (!success) {
      allSuccessful = false;
      console.log(`❌ Build failed for ${packageName}. Continuing with next package...\n`);
    }
  }
  
  // Summary
  console.log('📊 Build Summary:');
  console.log('================');
  
  if (allSuccessful) {
    console.log('🎉 All packages built successfully!');
    console.log('');
    console.log('Next steps:');
    console.log('1. Start the web dashboard: cd packages/web-dashboard && npm run dev');
    console.log('2. Start the core server: cd packages/distributed-core && npm run dev');
    console.log('3. Start the analytics engine: cd packages/analytics-engine && npm run dev');
    console.log('4. Open http://localhost:3000 to view the dashboard');
  } else {
    console.log('⚠️  Some packages failed to build. Check the logs above for details.');
    console.log('');
    console.log('Troubleshooting:');
    console.log('1. Ensure Node.js and npm are installed');
    console.log('2. Run: npm install in the project root');
    console.log('3. Check TypeScript compilation errors');
    console.log('4. Verify all dependencies are available');
  }
  
  console.log('');
  console.log('📚 For detailed setup instructions, see DEVELOPMENT_SETUP.md');
}

// Run the build process
main().catch(error => {
  console.error('💥 Build process failed:', error);
  process.exit(1);
});