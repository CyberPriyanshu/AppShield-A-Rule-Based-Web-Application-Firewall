// infra/alloc-ports.js
// Run: node infra/alloc-ports.js
const getPort = require('get-port');
const fs = require('fs');
const path = require('path');

(async () => {
  const host = '127.0.0.1';
  const preferred = { wafProxy: 8088, vulnApp: 3001, dashboard: 5174 };

  const pick = async (start) => await getPort({ port: getPort.makeRange(start, start + 200) });

  const wafPort = await pick(preferred.wafProxy);
  const vulnPort = await pick(preferred.vulnApp);
  const dashPort = await pick(preferred.dashboard);
  const adminToken = process.env.ADMIN_TOKEN || require('crypto').randomBytes(16).toString('hex');

  const ports = {
    host,
    wafProxy: { port: wafPort, url: `http://${host}:${wafPort}` },
    vulnApp: { port: vulnPort, url: `http://${host}:${vulnPort}` },
    dashboard: { port: dashPort, url: `http://${host}:${dashPort}` },
    adminToken
  };

  const outJson = path.join(__dirname, 'dev-ports.json');
  fs.writeFileSync(outJson, JSON.stringify(ports, null, 2));
  try { fs.chmodSync(outJson, 0o600); } catch(e){}

  const apps = path.resolve(__dirname, '..', 'apps');
  const writeEnv = (dir, obj) => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const p = path.join(dir, '.env');
    const lines = Object.entries(obj).map(([k, v]) => `${k}=${v}`);
    fs.writeFileSync(p, lines.join('\n') + '\n');
    try { fs.chmodSync(p, 0o600); } catch(e){}
    console.log('Wrote', p);
  };

  writeEnv(path.join(apps, 'waf-proxy'), {
    HOST: host,
    PORT: wafPort,
    TARGET_URL: `http://${host}:${vulnPort}`,
    ADMIN_TOKEN: adminToken,
    DASHBOARD_ORIGIN: `http://${host}:${dashPort}`,
    LOG_PATH: './logs/appshield.log'
  });

  writeEnv(path.join(apps, 'vuln-app'), {
    HOST: host,
    PORT: vulnPort
  });

  writeEnv(path.join(apps, 'dashboard'), {
    HOST: host,
    PORT: dashPort,
    API_BASE_URL: `http://${host}:${wafPort}/api`
  });

  console.log('Assigned ports:', ports);
})();