import { type AdFormat, adUnitId } from '@/core/platform/admob-units';

const units = (isTest: boolean) =>
  (['android', 'ios'] as const).flatMap((platform) =>
    (['banner', 'rewarded'] satisfies AdFormat[]).map((format) =>
      adUnitId(format, { platform, isTest }),
    ),
  );

test('개발 빌드는 Google 공식 테스트 단위만 씁니다', () => {
  expect(units(true)).toEqual([
    'ca-app-pub-3940256099942544/9214589741',
    'ca-app-pub-3940256099942544/5224354917',
    'ca-app-pub-3940256099942544/2435281174',
    'ca-app-pub-3940256099942544/1712485313',
  ]);
});

test('release는 실제 단위입니다(#686)', () => {
  expect(units(false)).toEqual([
    'ca-app-pub-5703509220233743/1453069424',
    'ca-app-pub-5703509220233743/5621087138',
    'ca-app-pub-5703509220233743/7635334395',
    'ca-app-pub-5703509220233743/8889414159',
  ]);
});
