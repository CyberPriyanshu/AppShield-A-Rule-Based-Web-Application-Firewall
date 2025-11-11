import { promises as fs } from 'fs';
import path from 'path';

interface RouteReport {
  timestamp: string;
  status: 'success' | 'error';
  routes: {
    login: boolean;
    register: boolean;
    dashboard: boolean;
  };
  files: string[];
  missing: string[];
}

async function checkRoutes(): Promise<void> {
  const frontendDir = path.join(process.cwd(), 'packages/web-dashboard');
  const srcDir = path.join(frontendDir, 'src');
  const buildDir = path.join(frontendDir, 'build');
  
  // Ensure build directory exists
  await fs.mkdir(buildDir, { recursive: true });
  
  const report: RouteReport = {
    timestamp: new Date().toISOString(),
    status: 'success',
    routes: { login: false, register: false, dashboard: false },
    files: [],
    missing: []
  };

  try {
    // Check pages directory
    const pagesDir = path.join(srcDir, 'pages');
    const files = await fs.readdir(pagesDir);
    report.files = files;

    // Check for required route files
    const requiredRoutes = ['login', 'register', 'dashboard'];
    
    for (const route of requiredRoutes) {
      const found = files.some(file => 
        file.toLowerCase().includes(route.toLowerCase()) && 
        (file.endsWith('.tsx') || file.endsWith('.ts'))
      );
      report.routes[route as keyof typeof report.routes] = found;
      if (!found) {
        report.missing.push(route);
      }
    }

    if (report.missing.length > 0) {
      report.status = 'error';
      console.error(`❌ Missing required routes: ${report.missing.join(', ')}`);
      process.exit(1);
    }

    console.log('✅ All required routes found:');
    console.log(`  - Login: ${report.routes.login ? '✓' : '✗'}`);
    console.log(`  - Register: ${report.routes.register ? '✓' : '✗'}`);
    console.log(`  - Dashboard: ${report.routes.dashboard ? '✓' : '✗'}`);
    
  } catch (error) {
    report.status = 'error';
    console.error('❌ Route check failed:', error);
    process.exit(1);
  }

  await fs.writeFile(
    path.join(buildDir, 'route-report.json'),
    JSON.stringify(report, null, 2)
  );
  
  console.log(`📊 Route report saved to: ${path.join(buildDir, 'route-report.json')}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  checkRoutes().catch(console.error);
}