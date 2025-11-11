# Testing Guide for AppShield WAF

This document describes how to run tests in the AppShield WAF monorepo.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Test Structure](#test-structure)
- [Running Tests](#running-tests)
- [Environment Variables](#environment-variables)
- [Troubleshooting](#troubleshooting)

## Prerequisites

Before running tests, ensure you have:

1. **Node.js** (v18 or higher) installed
2. **npm** or **pnpm** package manager
3. **PostgreSQL** database running (for integration tests)
4. All dependencies installed: `npm ci`

## Test Structure

The monorepo uses a combination of testing frameworks:

- **Jest**: For unit and integration tests
- **Playwright**: For end-to-end (E2E) tests
- **ts-jest**: For TypeScript support in Jest

### Directory Layout

```
├── apps/
│   ├── vuln-app/
│   │   └── tests/           # Unit tests for vulnerable app
│   └── waf-proxy/
│       └── tests/           # Unit tests for WAF proxy
├── packages/
│   ├── rule-engine/
│   │   └── tests/           # Unit tests for rule engine
│   └── ...
├── tests/                   # Integration and E2E tests
│   ├── unit/                # Shared unit tests
│   ├── integration/         # Integration tests
│   └── e2e/                 # Playwright E2E tests
```

## Running Tests

### All Tests

Run the complete test suite:

```powershell
# Using the helper script
.\scripts\run_waf_tests.ps1

# Or manually
npm ci
npm run test
npm run test:e2e
```

### Unit Tests Only

Run unit tests across all workspaces:

```bash
npm run test:unit
```

**Note:** The `test:unit` script uses `--runInBand` to run tests serially, which helps avoid Jest worker exceptions.

### Integration Tests Only

Run integration tests in the `tests` workspace:

```bash
cd tests
npm run test:integration
```

### E2E Tests (Playwright)

Run end-to-end tests with Playwright:

```bash
npm run test:e2e
```

Install Playwright browsers (first time only):

```bash
cd tests
npm run e2e:install
```

Run E2E tests in headed mode (with visible browser):

```bash
cd tests
npm run e2e:headed
```

Debug E2E tests interactively:

```bash
cd tests
npm run e2e:debug
```

### Rule Engine Tests (Isolated)

If you encounter worker exceptions with rule engine tests, run them in isolation:

```bash
npm run test:rule-engine
```

This runs the rule engine tests with `--runInBand` for better stability.

## Environment Variables

### PRISMA_ENABLE_TRACING

Controls Prisma client logging verbosity. Set this to avoid "missing field `enableTracing`" errors:

```bash
# Enable detailed Prisma logging (for debugging)
$env:PRISMA_ENABLE_TRACING="true"

# Disable detailed logging (production mode, default)
$env:PRISMA_ENABLE_TRACING="false"
```

### TEST_DATABASE_URL

Specifies the test database connection string:

```bash
$env:TEST_DATABASE_URL="postgresql://user:password@localhost:5432/appshield_test"
```

### Other Environment Variables

- `PORT`: WAF proxy port (default: 8088)
- `TARGET_URL`: Vulnerable app URL (default: http://127.0.0.1:3001)
- `ADMIN_TOKEN`: Admin API authentication token

## Troubleshooting

### "No test files found"

**Problem:** Jest reports "No test files found" for some packages.

**Solution:** This is expected if a package doesn't have real tests yet. Placeholder tests have been added to all packages to prevent this error. If you see this after adding new packages, run:

```bash
node scripts/add-placeholder-tests.js
```

### "esModuleInterop" TypeScript errors

**Problem:** TypeScript complains about default imports from CommonJS modules like `supertest` or `express`.

**Solution:** The root `tsconfig.json` and all Jest configurations have been updated to enable `esModuleInterop: true`. If you still see this error:

1. Verify your package's `tsconfig.json` extends the root config
2. Check that Jest is using the correct TypeScript configuration
3. Clear Jest cache: `npx jest --clearCache`

### Jest Worker Exceptions

**Problem:** "Jest worker encountered N child process exceptions, exceeding retry limit"

**Solution:** This typically happens with Prisma-related tests. Use the `--runInBand` flag:

```bash
# Run all tests serially (slower but more stable)
npm run test:unit

# Or for specific test file
npm run test:rule-engine
```

The `jest.config.js` files have been configured with `maxWorkers: '50%'` to reduce worker-related issues.

### Playwright Tests Running in Jest

**Problem:** Playwright tests are being executed by Jest instead of Playwright test runner.

**Solution:** Ensure Playwright tests are located in the `e2e/` directory and excluded from Jest runs. This is already configured in `jest.config.js`. Playwright tests should be run separately:

```bash
npm run test:e2e
```

Never run `jest` directly on E2E test files.

### Prisma Constructor Error

**Problem:** "Failed to deserialize constructor options... missing field `enableTracing`"

**Solution:** All PrismaClient instantiations have been updated to handle the `enableTracing` field properly:

```typescript
const prisma = new PrismaClient({
  log: process.env.PRISMA_ENABLE_TRACING === 'true' 
    ? ['query', 'info', 'warn', 'error']
    : ['error']
});
```

Set the environment variable if needed:

```bash
$env:PRISMA_ENABLE_TRACING="false"
```

### Test Timeout

**Problem:** Tests fail with timeout errors.

**Solution:** The test timeout has been increased to 20000ms (20 seconds) in all Jest configurations. For specific slow tests, you can increase it further:

```typescript
it('slow test', async () => {
  // ...
}, 30000); // 30 second timeout
```

## CI/CD Integration

For continuous integration, use:

```bash
npm run test:ci
```

This runs tests in CI mode with:
- No watch mode
- Coverage reporting
- Appropriate timeouts for CI environments

## Test Coverage

Generate coverage reports:

```bash
npm run test:coverage
```

Coverage reports are generated in the `coverage/` directory and include:
- HTML report: `coverage/index.html`
- LCOV format for CI tools: `coverage/lcov.info`

## Writing New Tests

### Unit Tests

Place unit tests next to the code they test or in a `tests/` directory within the package:

```
packages/my-package/
├── src/
│   └── index.ts
└── tests/
    └── index.test.ts
```

### Integration Tests

Place integration tests in the `tests/integration/` directory:

```
tests/
└── integration/
    └── my-feature.test.ts
```

### E2E Tests

Place E2E tests in the `tests/e2e/` directory:

```
tests/
└── e2e/
    └── my-flow.spec.ts
```

## Additional Resources

- [Jest Documentation](https://jestjs.io/)
- [Playwright Documentation](https://playwright.dev/)
- [ts-jest Documentation](https://kulshekhar.github.io/ts-jest/)

---
For further assistance, contact the development team.