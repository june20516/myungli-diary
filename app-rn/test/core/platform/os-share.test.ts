import { File, Paths } from 'expo-file-system';
import Share from 'react-native-share';

import { SdkFailure } from '@/core/platform/crash-reporter';
import { osShareSheet } from '@/core/platform/os-share';

jest.mock('react-native-share', () => ({ __esModule: true, default: { open: jest.fn() } }));
jest.mock('expo-file-system', () => {
  const move = jest.fn(() => Promise.resolve());
  return {
    Paths: { cache: 'file:///cache' },
    File: Object.assign(
      jest.fn((...parts: string[]) => ({ uri: parts.join('/'), move })),
      { move },
    ),
  };
});

const open = jest.mocked(Share.open);
const { move } = File as unknown as { move: jest.Mock };

beforeEach(() => {
  jest.clearAllMocks();
});

test('PNG를 앱의 파일 이름으로 옮겨 글과 함께 넘깁니다', async () => {
  await osShareSheet.sharePng('file:///tmp/a1b2.png', '문구');
  expect(File).toHaveBeenCalledWith('file:///tmp/a1b2.png');
  expect(File).toHaveBeenCalledWith(Paths.cache, 'myungli.png');
  expect(move).toHaveBeenCalledWith(expect.objectContaining({ uri: 'file:///cache/myungli.png' }), {
    overwrite: true,
  });
  expect(open).toHaveBeenCalledWith({
    url: 'file:///cache/myungli.png',
    message: '문구',
    type: 'image/png',
    // 그냥 닫은 것은 실패가 아닙니다.
    failOnCancel: false,
  });
});

test('SDK의 실패는 설명 없이 우리 code로 던집니다', async () => {
  open.mockRejectedValueOnce(new Error('기기 경로가 든 설명'));
  await expect(osShareSheet.sharePng('a', 'b')).rejects.toEqual(new SdkFailure('share.open'));
});
