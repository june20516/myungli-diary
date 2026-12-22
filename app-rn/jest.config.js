/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  testPathIgnorePatterns: ['/node_modules/', '/ios/', '/android/', '/.local/'],
  modulePathIgnorePatterns: ['<rootDir>/.local/'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
