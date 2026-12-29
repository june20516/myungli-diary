const { transformIgnorePatterns } = require('jest-expo/jest-preset');

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['react-native-gesture-handler/jestSetup.js'],
  // 네이티브 대신 JS로 도는 reanimated와 worklets를 고릅니다.
  resolver: 'react-native-reanimated/jest/resolver',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  // 아이콘은 원본 .tsx를 파일마다 불러오므로(src/design/elements/icons.js) 변환 대상에 더합니다.
  transformIgnorePatterns: transformIgnorePatterns.map((pattern) =>
    pattern.replace('(?!(', '(?!(phosphor-react-native|'),
  ),
  testPathIgnorePatterns: ['/node_modules/', '/ios/', '/android/', '/.local/'],
  modulePathIgnorePatterns: ['<rootDir>/.local/'],
  // 흐름 시험은 앱 전체를 그립니다. 바쁜 기계에서는 기본 5초를 부하만으로 넘깁니다(#1860).
  testTimeout: 30_000,
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
