import { startApp } from '../support/router-harness';

// Expo Router의 시험 도구는 reanimated를 움직이지 않는 가짜로 바꿉니다. 이 저장소의 설정(`jest.setup.ts`)을 씁니다.
jest.mock('expo-router/build/testing-library/mocks', () => ({}));

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

/** 라이브러리가 실행마다 한 번만 알리므로 이 파일의 첫 시험이어야 합니다. */
test('화면을 그리는 도중에 이동 상태를 읽어 경고가 나지 않습니다', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const app = await startApp('ready');
  await app.push('/settings');
  expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('was called during render'));
});
