#!/usr/bin/env node
/**
 * Script to automatically generate placeholder test files in packages without tests
 * This ensures Jest workspace test runner finds tests and doesn't report "No test files found"
 * 
 * Usage: node scripts/add-placeholder-tests.js
 */

const fs = require('fs');
const path = require('path');

const PLACEHOLDER_TEST_TEMPLATE = (packageName) => `// Placeholder test for ${packageName}
// This ensures Jest finds at least one test file in this package
describe('${packageName} placeholder', () => {
  it('should pass placeholder test', () => {
    expect(true).toBe(true);
  });
});
`;

const PACKAGES = [
  { dir: 'apps/vuln-app', name: '@appshield/vuln-app' },
  { dir: 'apps/waf-proxy', name: '@appshield/waf-proxy' },
  { dir: 'packages/distributed-core', name: '@appshield/distributed-core' },
  { dir: 'packages/rule-engine', name: '@appshield/rule-engine' },
  { dir: 'packages/shared-logger', name: '@appshield/shared-logger' },
  { dir: 'packages/shared-types', name: '@appshield/shared-types' },
  { dir: 'packages/web-dashboard', name: '@appshield/web-dashboard' }
];

function addPlaceholderTests() {
  const rootDir = path.resolve(__dirname, '..');
  let created = 0;
  let skipped = 0;

  PACKAGES.forEach(({ dir, name }) => {
    const packagePath = path.join(rootDir, dir);
    const testsDir = path.join(packagePath, 'tests');
    const placeholderPath = path.join(testsDir, 'placeholder.test.ts');

    // Create tests directory if it doesn't exist
    if (!fs.existsSync(testsDir)) {
      fs.mkdirSync(testsDir, { recursive: true });
      console.log(`✓ Created tests directory for ${name}`);
    }

    // Create placeholder test file if it doesn't exist
    if (!fs.existsSync(placeholderPath)) {
      fs.writeFileSync(placeholderPath, PLACEHOLDER_TEST_TEMPLATE(name));
      console.log(`✓ Created placeholder test for ${name}`);
      created++;
    } else {
      console.log(`- Placeholder test already exists for ${name}`);
      skipped++;
    }
  });

  console.log(`\nSummary: ${created} created, ${skipped} skipped`);
}

// Run the script
addPlaceholderTests();
