import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { readContract } from '../../support/contract-files';

import { splashOpen } from '@/shell/splash/splash-open';

interface SplashContract {
  splash: {
    layerRect: number[];
    pagesRect: number[];
    boardRect: [number, number, number, number];
    hingeX: number;
    slideX: number;
  };
  files: Record<string, unknown>;
}

const { splash, files } = JSON.parse(
  readContract('docs/identity/design/logo/splash/splash-open.json'),
) as SplashContract;

const toList = ({
  left,
  top,
  width,
  height,
}: Record<'left' | 'top' | 'width' | 'height', number>) => [left, top, width, height];

test('자리 값이 design의 splash-open.json과 같습니다(V151)', () => {
  expect(toList(splashOpen.layer)).toEqual(splash.layerRect);
  expect(toList(splashOpen.pages)).toEqual(splash.pagesRect);
  expect(splashOpen.hingeX).toBe(splash.hingeX);
  expect(splashOpen.slideX).toBe(splash.slideX);
  // 원근 거리는 표지 판 폭의 네 배입니다.
  expect(splashOpen.perspective).toBeCloseTo(splash.boardRect[2] * 4, 2);
});

test('층 그림은 계약의 6장을 줄인 WebP입니다', () => {
  const names = Object.keys(files);
  expect(names).toHaveLength(6);
  for (const name of names) {
    const path = `../../../assets/brand/myungli/splash-open/${name.replace('.png', '.webp')}`;
    expect(readFileSync(resolve(__dirname, path)).toString('latin1', 8, 12)).toBe('WEBP');
  }
});
