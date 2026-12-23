import type { ExportedConfig } from 'expo/config-plugins';

import { loginReturnSchemes } from '../../config/auth-return';
import auth from '../../config/auth.json';
import { DATA_EXTRACTION_RULES } from '../../plugins/with-android-backup-rules';
import { patchAppBuildGradle } from '../../plugins/with-android-gradle';
import { DEBUG_NETWORK_CONFIG } from '../../plugins/with-android-network-security';
import { withAuthTabCallback } from '../../plugins/with-auth-tab-callback';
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

test('Apple 웹 로그인은 App Link로 앱에 돌아오고, 앱의 화면은 링크를 받지 않습니다(A80)', async () => {
  const config = withAuthTabCallback({ name: 'app', slug: 'app' }, { appLinkHost: 'link.test' });
  const main = { $: { 'android:name': '.MainActivity' } };
  const manifest = {
    manifest: {
      $: {},
      application: [{ $: { 'android:name': '.MainApplication' }, activity: [main] }],
    },
  };
  const mod = (config as ExportedConfig).mods?.android?.manifest;
  const { modResults } = (await mod?.({
    ...config,
    modRequest: {} as never,
    modRawConfig: config,
    modResults: manifest,
  } as never)) as { modResults: typeof manifest };
  const [kept, callback] = modResults.manifest.application[0]?.activity ?? [];
  expect(kept).toBe(main);
  expect(callback).toMatchObject({
    $: { 'android:exported': 'true' },
    'intent-filter': [
      {
        $: { 'android:autoVerify': 'true' },
        data: [
          {
            $: {
              'android:scheme': 'https',
              'android:host': 'link.test',
              'android:path': '/auth/apple',
            },
          },
        ],
      },
    ],
  });
});

describe('matchFlutterInfoPlist', () => {
  const displayName = 'Myungli Diary';
  const options = { displayName, loginSchemes: loginReturnSchemes('app.myungli.diary') };
  const loginLinks = options.loginSchemes.map((scheme) => ({ CFBundleURLSchemes: [scheme] }));
  const expoDefaults = {
    CFBundleURLTypes: [
      { CFBundleURLSchemes: ['app.myungli.diary'] },
      { CFBundleURLSchemes: ['exp+myungli-diary'] },
    ],
    NSUserActivityTypes: ['index_route'],
    NSAppTransportSecurity: { NSAllowsLocalNetworking: true },
  };

  test('로그인 복귀 scheme은 카카오, LINE, Google 셋입니다(A81)', () => {
    expect(options.loginSchemes).toEqual([
      `kakao${auth.KAKAO_NATIVE_APP_KEY}`,
      'line3rdp.app.myungli.diary',
      expect.stringMatching(/^com\.googleusercontent\.apps\.\d+-[a-z0-9]+$/),
    ]);
  });

  test('release가 받는 링크는 로그인 복귀뿐이고 Handoff가 없습니다', () => {
    const plist = matchFlutterInfoPlist(expoDefaults, { ...options, isRelease: true });

    expect(plist.CFBundleURLTypes).toEqual(loginLinks);
    expect(plist.LSApplicationQueriesSchemes).toEqual([
      'kakaokompassauth',
      'kakaolink',
      'lineauth2',
    ]);
    expect(plist).not.toHaveProperty('NSUserActivityTypes');
    expect(plist.CFBundleName).toBe('명리일기');
    expect(plist.CFBundleDisplayName).toBe(displayName);
  });

  test('개발 빌드에는 개발 서버를 여는 링크도 둡니다', () => {
    const plist = matchFlutterInfoPlist(expoDefaults, { ...options, isRelease: false });

    expect(plist.CFBundleURLTypes).toEqual([
      ...loginLinks,
      { CFBundleURLSchemes: ['exp+myungli-diary'] },
    ]);
  });

  test('로컬 평문 http는 release에서 뺍니다', () => {
    const settings = (isRelease: boolean) =>
      matchFlutterInfoPlist(expoDefaults, { ...options, isRelease }).NSAppTransportSecurity;

    expect(settings(false)).toEqual({ NSAllowsLocalNetworking: true });
    expect(settings(true)).toBeUndefined();
  });
});
