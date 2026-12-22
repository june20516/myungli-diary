/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/ios/', '/android/', '/.local/'],
  modulePathIgnorePatterns: ['<rootDir>/.local/'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
