// Jest configuration for tests workspace
// esModuleInterop enabled for ts-jest and Jest compatibility
// e2e ignored to avoid Playwright being executed by Jest
// Use --runInBand if worker exceptions appear
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  
  // Reduce worker threads to avoid worker exceptions
  maxWorkers: '50%',
  
  // Increase timeout for slower tests
  testTimeout: 20000,
  
  roots: ['<rootDir>'],
  
  // Match test files with .test.ts or .spec.ts extensions
  testMatch: [
    '**/unit/**/*.test.ts',
    '**/integration/**/*.test.ts',
    '**/unit/**/*.spec.ts',
    '**/integration/**/*.spec.ts'
  ],
  
  // Ignore e2e and playwright directories (Playwright tests run separately)
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    '/build/',
    '/e2e/',
    '/playwright/',
    '\\.e2e\\.spec\\.ts$',
    'placeholder.test.ts'
  ],
  
  transform: {
    '^.+\\.ts$': ['ts-jest', {
      tsconfig: {
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        module: 'commonjs'
      }
    }]
  },
  
  collectCoverageFrom: [
    '../apps/**/*.ts',
    '../packages/**/*.ts',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/dist/**',
    '!**/e2e/**',
    '!**/playwright/**'
  ],
  
  coverageDirectory: './coverage',
  coverageReporters: ['text', 'lcov', 'html']
};
