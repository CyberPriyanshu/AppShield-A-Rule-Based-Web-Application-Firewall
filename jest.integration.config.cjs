module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/tests/integration/**/*.test.ts'],
  collectCoverage: true,
  coverageDirectory: 'coverage/integration',
  verbose: true,
};