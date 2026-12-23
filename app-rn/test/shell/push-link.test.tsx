import { act, render } from '@testing-library/react-native';

import { FakePush } from '../support/fake-push';

import { LanguageProvider } from '@/core/l10n/messages-context';
import { nameMorningChannel } from '@/core/platform/push-channel';
import { PushLink } from '@/shell/push-link';

const mockOpen = jest.fn();
jest.mock('@/shell/entry-gate', () => ({ useOpenLocation: () => mockOpen }));
jest.mock('@/core/platform/push-channel', () => ({ nameMorningChannel: jest.fn() }));

const link = (push: FakePush, language: 'ko' | 'en' = 'ko') => (
  <LanguageProvider language={language}>
    <PushLink push={push} />
  </LanguageProvider>
);

beforeEach(() => {
  jest.clearAllMocks();
});

test('꺼진 앱을 연 알림과 실행 중에 누른 알림의 화면을 엽니다', async () => {
  const push = new FakePush();
  push.initialScreen = 'today';
  await render(link(push));
  expect(mockOpen.mock.calls).toEqual([['/today']]);
  await act(() => {
    push.tap('calendar');
  });
  expect(mockOpen).toHaveBeenLastCalledWith('/calendar');
});

test('알림 채널의 이름은 앱 언어를 따르고, 언어가 바뀔 때만 다시 짓습니다(W46)', async () => {
  const push = new FakePush();
  const screen = await render(link(push));
  await screen.rerender(link(push));
  await screen.rerender(link(push, 'en'));
  expect(jest.mocked(nameMorningChannel).mock.calls).toEqual([
    ['오늘 풀이 알림'],
    [expect.not.stringContaining('풀이')],
  ]);
});
