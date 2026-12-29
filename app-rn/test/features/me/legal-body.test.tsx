import { fireEvent, render, screen } from '@testing-library/react-native';

import { DesignHarness, setFontScale } from '../../support/design-harness';

import { OfflineError } from '@/core/api/app-error';
import { LegalBody } from '@/features/me/presentation/legal-body';

const links = { terms: 'https://a.kr/terms', privacy: 'https://a.kr/privacy' };
const onReload = jest.fn();
beforeEach(() => {
  setFontScale(1);
  onReload.mockClear();
});

const body = (state: Parameters<typeof LegalBody>[0]['links']) => (
  <DesignHarness language="ko">
    <LegalBody links={state} onReload={onReload} onOpenLicenses={jest.fn()} />
  </DesignHarness>
);
const terms = () => screen.getByTestId('legal.row.terms');

test('주소를 받는 동안 두 문서 줄은 꺼지고, 받으면 켜집니다', async () => {
  await render(body({ data: undefined, error: null, isFetching: true }));
  expect(terms()).toBeDisabled();
  expect(screen.getByTestId('legal.row.privacy')).toBeDisabled();
  await screen.rerender(body({ data: links, error: null, isFetching: false }));
  expect(terms()).toBeEnabled();
});

test('받지 못했으면 눌러 다시 받습니다', async () => {
  await render(body({ data: undefined, error: new OfflineError(), isFetching: false }));
  await fireEvent.press(terms());
  expect(onReload).toHaveBeenCalledTimes(1);
});
