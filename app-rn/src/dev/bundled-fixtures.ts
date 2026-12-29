/// <reference types="expo/types/metro-require" />
import type { ReadFixture } from '@/core/api/fake/fixtures';

// Metro가 폴더의 JSON을 모두 번들에 넣습니다. 이 파일은 개발 번들에서만 불러옵니다(`src/app/_layout.tsx`).
const files = require.context('../../fixtures', true, /\.json$/);
const paths = new Set(files.keys());

/** 앱에 실린 `fixtures/`의 파일을 읽습니다. */
export const readBundledFixture: ReadFixture = (path) =>
  paths.has(`./${path}`) ? files(`./${path}`) : undefined;
