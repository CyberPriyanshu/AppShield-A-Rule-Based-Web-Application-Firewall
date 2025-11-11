import { spawn, ChildProcess } from 'child_process';
import { promisify } from 'util';

const sleep = promisify(setTimeout);

const PORT = 3001;
const BASE_URL = `http://localhost:${PORT}`;

async function waitForServer(timeout = 30000): Promise<boolean> {
  const start = Date.now();
  console.log('⏳ Waiting for server to start...');
  
  while (Date.now() - start < timeout) {
    try {
      const response = await fetch(BASE_URL);
      if (response.status < 500) {
        console.log('✅ Server is ready');
        return true;
      }
    } catch (e) {
      // Server not ready yet
    }
    await sleep(1000);
  }
  return false;
}

async function testRoute(path: string, expectedText: string): Promise<boolean> {
  try {
    console.log(`🔍 Testing ${path}...`);
    const response = await fetch(`${BASE_URL}${path}`, {
      redirect: 'follow'
    });
    
    if (!response.ok) {
      console.error(`❌ ${path}: HTTP ${response.status}`);
      return false;
    }
    
    const html = await response.text();
    const hasExpectedText = html.toLowerCase().includes(expectedText.toLowerCase());
    
    if (hasExpectedText) {
      console.log(`✅ ${path}: Found "${expectedText}"`);
      return true;
    } else {
      console.error(`❌ ${path}: Missing "${expectedText}"`);
      return false;
    }
  } catch (error) {
    console.error(`❌ ${path}: ${error}`);
    return false;
  }
}

async function runCommand(command: string, args: string[], cwd?: string): Promise<boolean> {
  return new Promise((resolve) => {
    const process = spawn(command, args, { cwd, stdio: 'pipe' });
    
    process.on('close', (code) => {
      resolve(code === 0);
    });
    
    process.on('error', () => {
      resolve(false);
    });
  });
}

async function verifyFlow(): Promise<void> {
  console.log('🚀 Starting AppShield Frontend Verification Flow\n');
  
  const frontendDir = './packages/web-dashboard';
  
  // Step 1: Install dependencies
  console.log('📦 Installing dependencies...');
  const installSuccess = await runCommand('npm', ['install'], frontendDir);
  if (!installSuccess) {
    console.error('❌ Failed to install dependencies');
    process.exit(1);
  }
  console.log('✅ Dependencies installed\n');
  
  // Step 2: Check routes
  console.log('🔍 Checking routes...');
  const routeCheckSuccess = await runCommand('npx', ['tsx', '../../scripts/check-routes.ts'], frontendDir);
  if (!routeCheckSuccess) {
    console.error('❌ Route check failed');
    process.exit(1);
  }
  console.log('✅ Route check passed\n');
  
  // Step 3: Start dev server
  console.log('🌐 Starting development server...');
  const server: ChildProcess = spawn('npm', ['run', 'dev'], {
    cwd: frontendDir,
    stdio: 'pipe',
    shell: true
  });
  
  // Wait for server to be ready
  if (!(await waitForServer())) {
    console.error('❌ Server failed to start within timeout');
    server.kill();
    process.exit(1);
  }
  
  console.log('\n🧪 Running route tests...');
  
  // Step 4: Test routes
  const tests = [
    { path: '/', expectedText: 'Welcome to AppShield', description: 'Root redirects to dashboard' },
    { path: '/login', expectedText: 'Login to AppShield', description: 'Login page loads' },
    { path: '/register', expectedText: 'Register for AppShield', description: 'Register page loads' },
    { path: '/dashboard', expectedText: 'Welcome to AppShield', description: 'Dashboard page loads' }
  ];
  
  let allPassed = true;
  for (const test of tests) {
    const passed = await testRoute(test.path, test.expectedText);
    if (!passed) allPassed = false;
  }
  
  // Cleanup
  server.kill();
  await sleep(2000); // Give server time to shutdown
  
  if (allPassed) {
    console.log('\n🎉 FLOW_OK - All verification tests passed!');
    console.log('✅ Frontend is ready for development');
    process.exit(0);
  } else {
    console.log('\n❌ Some verification tests failed');
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  verifyFlow().catch((error) => {
    console.error('💥 Verification failed:', error);
    process.exit(1);
  });
}