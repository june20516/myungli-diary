const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');
const tseslint = require('typescript-eslint');

const { featureBoundaries, featureNames } = require('./tool/eslint/feature-boundaries');

module.exports = defineConfig([
  {
    ignores: [
      'src/**/gen/',
      '.local/',
      '.expo/',
      'ios/',
      'android/',
      'coverage/',
      'dist/',
      'expo-env.d.ts',
      'storybook/storybook.requires.ts',
    ],
  },
  expoConfig,
  {
    rules: {
      eqeqeq: 'error',
      'no-console': 'error',
      'no-param-reassign': 'error',
      'object-shorthand': 'error',
      'import/no-extraneous-dependencies': 'error',
      'import/order': [
        'error',
        { 'newlines-between': 'always', alphabetize: { order: 'asc', caseInsensitive: true } },
      ],
    },
  },
  {
    files: ['*.config.js'],
    languageOptions: { globals: { __dirname: 'readonly' } },
  },
  {
    // Maestro가 넣어 주는 값
    files: ['.maestro/**/*.js'],
    languageOptions: { globals: { TODAY: 'readonly', output: 'writable' } },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
    },
    rules: {
      // any는 strictTypeChecked의 no-explicit-any와 no-unsafe-*가 막습니다.
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      // 빌드 환경 값은 빈 글자를 '정하지 않음'으로 봅니다.
      '@typescript-eslint/prefer-nullish-coalescing': [
        'error',
        { ignorePrimitives: { string: true } },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { varsIgnorePattern: '^_', argsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['src/**/*.tsx'],
    ignores: ['src/dev/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'JSXOpeningElement[name.name=/^(ScrollView|KeyboardAwareScrollView|FlatList|SectionList)$/]:not(:has(JSXAttribute[name.name=/^shows(Vertical|Horizontal)ScrollIndicator$/]))',
          message: '원래 앱처럼 스크롤 막대를 끕니다(showsVerticalScrollIndicator={false}).',
        },
      ],
    },
  },
  {
    // Jest는 Node에서 돌아, 앱의 엔진(Hermes)에 없는 메서드를 놓칩니다. 기기에서 확인한 것만 적습니다.
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-properties': [
        'error',
        { property: 'toSorted', message: 'Hermes에 없습니다. 복사한 뒤 sort를 씁니다.' },
        { object: 'Array', property: 'fromAsync', message: 'Hermes에 없습니다.' },
        {
          object: 'Response',
          property: 'json',
          message: 'RN의 fetch에 없습니다. new Response(JSON.stringify(…))를 씁니다.',
        },
      ],
    },
  },
  ...featureBoundaries(featureNames(`${__dirname}/src/features`)),
  prettierConfig,
]);
