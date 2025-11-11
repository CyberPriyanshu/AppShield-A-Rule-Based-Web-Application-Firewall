#!/usr/bin/env node
/**
 * Port allocation script for AppShield services
 * 
 * This script checks and allocates ports for:
 * - vuln-app: 3001
 * - waf-proxy: 8088
 * - dashboard: 5174 (future)
 * 
 * Ensures ports are available before starting services
 */

const net = require('net');

const DEFAULT_PORTS = {
  'vuln-app': 3001,
  'waf-proxy': 8088,
  'dashboard': 5174
};

/**
 * Check if a port is available
 */
function checkPort(port, host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    
    server.listen(port, host, () => {
      server.once('close', () => {
        resolve(true); // Port is available
      });
      server.close();
    });
    
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        resolve(false); // Port is in use
      } else {
        reject(err);
      }
    });
  });
}

/**
 * Find next available port starting from a base port
 */
async function findAvailablePort(startPort, host = '127.0.0.1', maxAttempts = 10) {
  for (let i = 0; i < maxAttempts; i++) {
    const port = startPort + i;
    if (await checkPort(port, host)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

/**
 * Main port allocation function
 */
async function allocatePorts() {
  console.log('🔍 Checking port availability for AppShield services...\n');
  
  const allocations = {};
  const conflicts = [];
  
  for (const [service, defaultPort] of Object.entries(DEFAULT_PORTS)) {
    try {
      const isAvailable = await checkPort(defaultPort);
      
      if (isAvailable) {
        allocations[service] = defaultPort;
        console.log(`✅ ${service.padEnd(12)} -> Port ${defaultPort} (default)`);
      } else {
        console.log(`⚠️  ${service.padEnd(12)} -> Port ${defaultPort} is in use`);
        
        try {
          const alternativePort = await findAvailablePort(defaultPort + 1);
          allocations[service] = alternativePort;
          console.log(`🔄 ${service.padEnd(12)} -> Port ${alternativePort} (alternative)`);
          conflicts.push({
            service,
            defaultPort,
            assignedPort: alternativePort
          });
        } catch (error) {
          console.error(`❌ ${service.padEnd(12)} -> No available ports found`);
          process.exit(1);
        }
      }
    } catch (error) {
      console.error(`❌ Error checking port for ${service}:`, error.message);
      process.exit(1);
    }
  }
  
  // Summary
  console.log('\n📋 Port Allocation Summary:');
  console.log('┌──────────────┬──────┐');
  console.log('│ Service      │ Port │');
  console.log('├──────────────┼──────┤');
  
  for (const [service, port] of Object.entries(allocations)) {
    const serviceDisplay = service.padEnd(12);
    const portDisplay = port.toString().padStart(4);
    console.log(`│ ${serviceDisplay} │ ${portDisplay} │`);
  }
  console.log('└──────────────┴──────┘');
  
  // Show conflicts and how to resolve
  if (conflicts.length > 0) {
    console.log('\n⚠️  Port Conflicts Detected:');
    for (const conflict of conflicts) {
      console.log(`   ${conflict.service}: Default port ${conflict.defaultPort} unavailable`);
      console.log(`   → Set PORT=${conflict.assignedPort} for ${conflict.service}`);
    }
    
    console.log('\n🔧 Environment Variable Override Example:');
    for (const conflict of conflicts) {
      if (conflict.service === 'vuln-app') {
        console.log(`   export PORT=${conflict.assignedPort}  # for vuln-app`);
      } else if (conflict.service === 'waf-proxy') {
        console.log(`   export PORT=${conflict.assignedPort}  # for waf-proxy`);
      }
    }
  }
  
  console.log('\n🚀 Ready to start services!');
  console.log('   Run: pnpm --filter vuln-app dev');
  console.log('   Run: pnpm --filter waf-proxy dev');
  
  return allocations;
}

// Run if called directly
if (require.main === module) {
  allocatePorts().catch(error => {
    console.error('❌ Port allocation failed:', error.message);
    process.exit(1);
  });
}

module.exports = { allocatePorts, checkPort, findAvailablePort };