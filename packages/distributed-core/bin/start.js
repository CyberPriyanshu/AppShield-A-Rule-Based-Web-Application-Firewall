#!/usr/bin/env node

import { createAppShieldServer } from '../dist/server.js';

async function main() {
  const server = createAppShieldServer();
  
  try {
    await server.start();
    console.log('AppShield Distributed Server is running');
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

main();