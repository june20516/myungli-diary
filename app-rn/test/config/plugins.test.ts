import { DATA_EXTRACTION_RULES } from '../../plugins/with-android-backup-rules';
import { patchAppBuildGradle } from '../../plugins/with-android-gradle';
import { DEBUG_NETWORK_CONFIG } from '../../plugins/with-android-network-security';
import { matchFlutterInfoPlist } from '../../plugins/with-ios-info-plist';

const TEMPLATE = `android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
        }
    }
}

dependencies {
    implementation("com.facebook.react:react-android")
}
`;

describe('patchAppBuildGradle', () => {
  test('공용 debug 키와 work-runtime을 넣습니다', () => {
    const patched = patchAppBuildGradle(TEMPLATE);

    expect(patched).toContain('".android/debug.keystore"');
    expect(patched).not.toContain("file('debug.keystore')");
    expect(patched).toContain('androidx.work:work-runtime:2.12.0');
  });

  test('두 번 고쳐도 같습니다', () => {
    const once = patchAppBuildGradle(TEMPLATE);
    expect(patchAppBuildGradle(once)).toBe(once);
  });

  test('Expo 템플릿이 바뀌어 자리를 못 찾으면 실패합니다', () => {
    expect(() => patchAppBuildGradle('dependencies {}')).toThrow('debug 서명 키');
    expect(() => patchAppBuildGradle(TEMPLATE.replace('dependencies', 'deps'))).toThrow(
      'dependencies',
    );
  });
});

test('백업 규칙은 클라우드와 기기 간 이전에서 모든 영역을 뺍니다', () => {
  for (const domain of ['root', 'file', 'database', 'sharedpref', 'external']) {
    expect(DATA_EXTRACTION_RULES.split(`<exclude domain="${domain}" />`)).toHaveLength(3);
  }
});

test('debug 평문 http는 개발용 주소에만 허용합니다', () => {
  const hosts = [...DEBUG_NETWORK_CONFIG.matchAll(/<domain [^>]*>([^<]+)<\/domain>/g)];

  expect(hosts.map((match) => match[1])).toEqual(['localhost', '127.0.0.1', '10.0.2.2']);
  expect(DEBUG_NETWORK_CONFIG).not.toContain('base-config');
});

describe('matchFlutterInfoPlist', () => {
  const displayName = 'Myungli Diary';
  const expoDefaults = {
    CFBundleURLTypes: [
      { CFBundleURLSchemes: ['app.myungli.diary'] },
      { CFBundleURLSchemes: ['exp+myungli-diary'] },
    ],
    NSUserActivityTypes: ['index_route'],
    NSAppTransportSecurity: { NSAllowsLocalNetworking: true },
  };

  test('release에는 외부 링크 scheme과 Handoff가 없습니다', () => {
    const plist = matchFlutterInfoPlist(expoDefaults, { isRelease: true, displayName });

    expect(plist).not.toHaveProperty('CFBundleURLTypes');
    expect(plist).not.toHaveProperty('NSUserActivityTypes');
    expect(plist.CFBundleName).toBe('명리일기');
    expect(plist.CFBundleDisplayName).toBe(displayName);
  });

  test('개발 빌드에는 개발 서버를 여는 링크만 남깁니다', () => {
    const plist = matchFlutterInfoPlist(expoDefaults, { isRelease: false, displayName });

    expect(plist.CFBundleURLTypes).toEqual([{ CFBundleURLSchemes: ['exp+myungli-diary'] }]);
  });

  test('로컬 평문 http는 release에서 뺍니다', () => {
    const settings = (isRelease: boolean) =>
      matchFlutterInfoPlist(expoDefaults, { isRelease, displayName }).NSAppTransportSecurity;

    expect(settings(false)).toEqual({ NSAllowsLocalNetworking: true });
    expect(settings(true)).toBeUndefined();
  });
});
