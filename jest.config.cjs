// Root Jest configuration for AppShield WAF monorepo
// esModuleInterop enabled for ts-jest and Jest compatibility
// e2e ignored to avoid Playwright being executed by Jest
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  
  // Reduce worker threads to avoid worker exceptions (use 50% of available cores)
  maxWorkers: '50%',
  
  // Increase timeout for slower tests
  testTimeout: 20000,
  
  roots: ['<rootDir>/apps', '<rootDir>/packages', '<rootDir>/tests'],
  
  // Match test files with .test.ts or .spec.ts extensions
  testMatch: [
    '**/__tests__/**/*.+(ts|tsx|js)',
    '**/*.test.+(ts|tsx|js)',
    '**/*.spec.+(ts|tsx|js)'
  ],
  
  // Ignore e2e and playwright directories (Playwright tests run separately)
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    '/build/',
    '/e2e/',
    '/playwright/',
    '\\.e2e\\.spec\\.ts$'
  ],
  
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      tsconfig: {
        esModuleInterop: true,
        allowSyntheticDefaultImports: true
      }
    }]
  },
  
  collectCoverageFrom: [
    'apps/**/*.{ts,tsx}',
    'packages/**/*.{ts,tsx}',
    'tests/**/*.{ts,tsx}',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/dist/**',
    '!**/e2e/**',
    '!**/playwright/**'
  ],
  
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js']
};