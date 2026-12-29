import { deviceInfoOf } from '@/core/platform/device-info';

test('정상 값은 그대로입니다', () => {
  const info = { appVersion: '1.0.0+5', os: 'Android 15', deviceModel: 'Google Pixel 8' };

  expect(deviceInfoOf(info)).toEqual(info);
});

test('앱 버전은 허용 글자만 남기고, OS와 기종은 제어 문자를 뺍니다', () => {
  expect(
    deviceInfoOf({ appVersion: '1.0.0 (5)', os: 'iOS\n18.1', deviceModel: 'iPhone15,2\t' }),
  ).toEqual({ appVersion: '1.0.05', os: 'iOS 18.1', deviceModel: 'iPhone15,2' });
});

test('비면 unknown, 길면 상한까지 자릅니다', () => {
  const info = deviceInfoOf({ appVersion: '', os: 'x'.repeat(100), deviceModel: 'y'.repeat(200) });

  expect(info.appVersion).toBe('unknown');
  expect(info.os).toHaveLength(64);
  expect(info.deviceModel).toHaveLength(128);
});
