import { render, screen } from '@testing-library/react-native';

import { UnexpectedError } from '@/core/api/app-error';
import type { RewardedAdResult } from '@/core/api/fake/scenario';
import { createDevAds, DEV_BANNER_HEIGHT, noAds } from '@/dev/dev-ads';

const load = (result: RewardedAdResult) => createDevAds(result).rewarded.load('account');

test('배너는 요청한 폭의 빈 자리이고 바로 옵니다', async () => {
  const { Banner } = createDevAds('earned');
  const onLoad = jest.fn();
  await render(<Banner width={320} onLoad={onLoad} onFail={jest.fn()} />);
  expect(onLoad.mock.calls).toEqual([[DEV_BANNER_HEIGHT]]);
  expect(screen.getByTestId('dev-banner')).toHaveStyle({ width: 320, height: DEV_BANNER_HEIGHT });
});

test('광고가 없으면 배너는 실패를 알리고 보상형은 null입니다', async () => {
  const onFail = jest.fn();
  await render(<noAds.Banner width={320} onLoad={jest.fn()} onFail={onFail} />);
  expect(onFail.mock.calls).toEqual([[null]]);
  await expect(noAds.rewarded.load('account')).resolves.toBeNull();
  await expect(load('unavailable')).resolves.toBeNull();
});

test('보상형 광고는 시나리오가 정한 결과를 줍니다', async () => {
  const show = async (result: RewardedAdResult) => (await load(result))?.show();
  await expect(show('earned')).resolves.toMatchObject({ kind: 'earned' });
  await expect(show('dismissed')).resolves.toEqual({ kind: 'dismissed' });
  await expect(show('failed')).resolves.toEqual({
    kind: 'failed',
    error: expect.any(UnexpectedError) as unknown,
  });
});
