import { openTestDatabase } from '../../support/node-database';

import { createDeviceFlags } from '@/core/storage/device-flags';
import { createUpdateRecommendation } from '@/shell/entry/update-recommendation';

const setUp = (appVersion: string, platform: 'ios' | 'android' = 'ios') =>
  createUpdateRecommendation({
    flags: createDeviceFlags(openTestDatabase()),
    platform,
    appVersion,
  });

const recommending = (ios: string, android = ios) => ({
  minimumVersion: { ios: '1.0.0', android: '1.0.0' },
  recommendedVersion: { ios, android },
  legal: { terms: '', privacy: '' },
});

test('권장 버전보다 낮을 때만 권합니다', async () => {
  expect(await setUp('1.1.9').find(recommending('1.2.0'))).toBe('1.2.0');
  expect(await setUp('1.2.0').find(recommending('1.2.0'))).toBeNull();
  expect(await setUp('1.10.0').find(recommending('1.9.0'))).toBeNull();
});

test('플랫폼에 맞는 값을 봅니다', async () => {
  expect(await setUp('1.0.0', 'android').find(recommending('1.0.0', '2.0.0'))).toBe('2.0.0');
  expect(await setUp('1.0.0', 'ios').find(recommending('1.0.0', '2.0.0'))).toBeNull();
});

test('필드가 없거나 0.0.0이거나 해석할 수 없으면 권하지 않습니다', async () => {
  const { minimumVersion, legal } = recommending('');
  const recommendation = setUp('1.0.0');
  expect(await recommendation.find({ minimumVersion, legal })).toBeNull();
  expect(await recommendation.find(recommending('0.0.0'))).toBeNull();
  expect(await recommendation.find(recommending('곧'))).toBeNull();
});

test('"나중에"를 고른 버전까지는 묻지 않고, 더 높은 버전이 오면 다시 묻습니다', async () => {
  const recommendation = setUp('1.0.0');
  await recommendation.dismiss('1.2.0');
  expect(await recommendation.find(recommending('1.1.0'))).toBeNull();
  expect(await recommendation.find(recommending('1.2.0'))).toBeNull();
  expect(await recommendation.find(recommending('1.3.0'))).toBe('1.3.0');
});

test('한 실행에서 같은 버전은 한 번만 띄웁니다', () => {
  const recommendation = setUp('1.0.0');
  expect(recommendation.claim('1.2.0')).toBe(true);
  expect(recommendation.claim('1.2.0')).toBe(false);
  expect(recommendation.claim('1.3.0')).toBe(true);
});
