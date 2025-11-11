/**
 * Jest configuration for performance testing
 * Runs tests in tests/integration/performance.test.ts
 */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests/integration'],
  testMatch: ['**/performance.test.ts'],
  testTimeout: 60000, // 60 seconds for load tests
  runInBand: true, // Run serially to avoid resource contention
  verbose: true,
  collectCoverage: false,
  moduleNameMapper: {
    '^@appshield/(.*)$': '<rootDir>/packages/$1/src',
  },
};
