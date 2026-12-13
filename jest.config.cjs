/** @type {import('jest').Config} */
module.exports = {
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: {
        target: 'ES2022',
        module: 'CommonJS',
        moduleResolution: 'Node',
        strict: true,
        esModuleInterop: true,
        skipLibCheck: true,
        types: ['node', 'jest']
      }
    }]
  },
  testEnvironment: 'node',
  roots: ['<rootDir>/tests/api'],
  testMatch: ['**/*.test.ts'],
  setupFiles: ['<rootDir>/tests/api/setup-env.ts'],
  clearMocks: true,
  restoreMocks: true,
  silent: true,
  collectCoverageFrom: ['backend/src/**/*.ts', '!backend/src/server.ts', '!backend/src/config/**'],
  coverageDirectory: 'coverage/api',
  coverageReporters: ['text', 'lcov', 'html'],
  testTimeout: 15000
};
