import { nativeLocales, readNativeStrings } from '../../config/native-strings';

test('앱 이름은 writing W17 값입니다', () => {
  expect(readNativeStrings('ko').appName).toBe('명리일기');
  expect(readNativeStrings('en').appName).toBe('Myungli Diary');
  expect(readNativeStrings('ja').appName).toBe('命理日記');
});

test('세 언어마다 두 플랫폼의 이름과 iOS 권한 문구가 있습니다', () => {
  const locales = nativeLocales();
  const strings = readNativeStrings('ja');

  expect(Object.keys(locales)).toEqual(['en', 'ko', 'ja']);
  expect(locales.ja).toEqual({
    ios: {
      CFBundleDisplayName: strings.appName,
      NSUserTrackingUsageDescription: strings.trackingPermission,
      NSPhotoLibraryUsageDescription: strings.photoLibraryPermission,
      NSPhotoLibraryAddUsageDescription: strings.photoLibraryAddPermission,
    },
    android: { app_name: strings.appName },
  });
});
