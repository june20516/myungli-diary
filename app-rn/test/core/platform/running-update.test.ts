import {
  buildWithUpdate,
  runningUpdateId,
  versionWithUpdate,
} from '@/core/platform/running-update';

const mockUpdates = { isEmbeddedLaunch: true, updateId: null as string | null };
jest.mock('expo-updates', () => ({
  __esModule: true,
  get isEmbeddedLaunch() {
    return mockUpdates.isEmbeddedLaunch;
  },
  get updateId() {
    return mockUpdates.updateId;
  },
}));

const UPDATE_ID = '01a2bf53-8ddc-78f6-8194-6577f44ff594';

test.each([
  ['스토어 빌드의 번들', { isEmbeddedLaunch: true, updateId: UPDATE_ID }, null],
  ['OTA', { isEmbeddedLaunch: false, updateId: UPDATE_ID }, UPDATE_ID],
  ['OTA를 끈 개발 빌드', { isEmbeddedLaunch: false, updateId: null }, null],
])('%s로 돌 때의 업데이트 id', (_, updates, expected) => {
  Object.assign(mockUpdates, updates);

  expect(runningUpdateId()).toBe(expected);
});

test('OTA로 돌 때만 빌드 번호 뒤에 붙입니다', () => {
  expect(buildWithUpdate('20', null)).toBe('20');
  expect(buildWithUpdate('20', UPDATE_ID)).toBe('20, OTA 01a2bf53');
});

test('OTA로 돌 때만 버전 뒤에 붙입니다', () => {
  expect(versionWithUpdate('2.0.0', null)).toBe('2.0.0');
  expect(versionWithUpdate('2.0.0', UPDATE_ID)).toBe('2.0.0 (01a2bf53)');
});
