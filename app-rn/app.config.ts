import 'tsx/cjs';

import type { ExpoConfig } from 'expo/config';

import type { AppExtra } from './config/app-extra';
import { loginReturnSchemes } from './config/auth-return';
import auth from './config/auth.json';
import { copyFirebaseConfig, readBuildEnv } from './config/build-env';
import { fontFiles } from './config/fonts';
import { nativeLocales, photoUsageDescriptions, readNativeStrings } from './config/native-strings';
import { withAndroidAppName } from './plugins/with-android-app-name';
import { withAndroidBackupRules } from './plugins/with-android-backup-rules';
import { withAndroidGradle } from './plugins/with-android-gradle';
import { withAndroidLaunchMode } from './plugins/with-android-launch-mode';
import { withAndroidNetworkSecurity } from './plugins/with-android-network-security';
import { withAndroidQueries } from './plugins/with-android-queries';
import { withAndroidSplashTheme } from './plugins/with-android-splash-theme';
import { withAppIcons } from './plugins/with-app-icons';
import { withAuthTabCallback } from './plugins/with-auth-tab-callback';
import { withIosInfoPlist } from './plugins/with-ios-info-plist';
import { withIosSourceMap } from './plugins/with-ios-source-map';
import { withIosSplashNames } from './plugins/with-ios-splash-names';
import { darkColors, lightColors } from './src/design/tokens/gen/tokens';

const APP_ID = 'app.myungli.diary';

/** OTA를 내려 주는 EAS 프로젝트(`@bran02/myungli-diary`). 공개 값입니다. */
const EAS_PROJECT_ID = 'a7f65098-126d-46e7-9bf9-b8a6d897f218';

/** 스토어 빌드 번호 N. 두 플랫폼이 함께 쓰고 app/README.md 빌드 대장을 이어 갑니다(A104). */
const BUILD_NUMBER = 22;

/** 홈 화면 아이콘의 숫자 배지 권한. `expo-notifications`가 제조사별로 넣지만 이 앱은 배지를 쓰지 않습니다. */
const LAUNCHER_BADGE_PERMISSIONS = [
  'android.permission.READ_APP_BADGE',
  'com.anddoes.launcher.permission.UPDATE_COUNT',
  'com.htc.launcher.permission.READ_SETTINGS',
  'com.htc.launcher.permission.UPDATE_SHORTCUT',
  'com.huawei.android.launcher.permission.CHANGE_BADGE',
  'com.huawei.android.launcher.permission.READ_SETTINGS',
  'com.huawei.android.launcher.permission.WRITE_SETTINGS',
  'com.majeur.launcher.permission.UPDATE_BADGE',
  'com.oppo.launcher.permission.READ_SETTINGS',
  'com.oppo.launcher.permission.WRITE_SETTINGS',
  'com.sec.android.provider.badge.permission.READ',
  'com.sec.android.provider.badge.permission.WRITE',
  'com.sonyericsson.home.permission.BROADCAST_BADGE',
  'com.sonymobile.home.permission.PROVIDER_INSERT_BADGE',
  'me.everything.badger.permission.BADGE_COUNT_READ',
  'me.everything.badger.permission.BADGE_COUNT_WRITE',
];

export default (): ExpoConfig => {
  const env = readBuildEnv(process.env);
  // 지원하지 않는 언어에서는 앱 화면처럼 영어를 보입니다.
  const defaultStrings = readNativeStrings('en');
  return {
    // iOS 프로젝트 이름이 됩니다. 로그인 확인 창이 CFBundleName을 보여 줍니다.
    name: '명리일기',
    slug: 'myungli-diary',
    owner: 'bran02',
    platforms: ['ios', 'android'],
    version: '2.0.0',
    // OTA는 같은 앱 버전에만 갑니다. 네이티브 코드가 바뀌면 버전을 올립니다(계획 0-6).
    runtimeVersion: { policy: 'appVersion' },
    // 스토어나 테스트 트랙에 낼 빌드만 OTA를 받습니다. 채널 이름은 환경 이름과 같습니다.
    updates: env.isRelease
      ? {
          url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
          requestHeaders: { 'expo-channel-name': env.firebaseEnv },
        }
      : { enabled: false },
    locales: nativeLocales(),
    orientation: 'default',
    userInterfaceStyle: 'automatic',
    // 앱이 받는 외부 링크가 없어 scheme을 두지 않습니다(#1254).
    ios: {
      bundleIdentifier: APP_ID,
      buildNumber: String(BUILD_NUMBER),
      // Flutter 앱과 같은 팀이어야 Keychain의 로그인 정보를 이어받습니다.
      appleTeamId: '7JGP3D7B3Z',
      deploymentTarget: '16.4',
      supportsTablet: false,
      usesAppleSignIn: true,
      googleServicesFile: copyFirebaseConfig(
        env.firebaseEnv,
        'GoogleService-Info.plist',
        process.env,
        __dirname,
      ),
      config: { usesNonExemptEncryption: false },
      infoPlist: {
        CFBundleLocalizations: ['en', 'ko', 'ja'],
        ...photoUsageDescriptions(defaultStrings),
      },
    },
    android: {
      package: APP_ID,
      versionCode: BUILD_NUMBER,
      allowBackup: false,
      // Expo 템플릿이 넣지만 이 앱은 쓰지 않습니다.
      blockedPermissions: [
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
        'android.permission.SYSTEM_ALERT_WINDOW',
        // expo-application의 설치 출처 조회. 쓰지 않습니다.
        'com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE',
        ...LAUNCHER_BADGE_PERMISSIONS,
      ],
      googleServicesFile: copyFirebaseConfig(
        env.firebaseEnv,
        'google-services.json',
        process.env,
        __dirname,
      ),
    },
    plugins: [
      // 나중에 적은 plugin이 먼저 돕니다. 다른 plugin이 넣은 값까지 정리하도록 맨 앞에 둡니다.
      [
        withIosInfoPlist,
        {
          isRelease: env.isRelease,
          displayName: defaultStrings.appName,
          loginSchemes: loginReturnSchemes(APP_ID),
        },
      ],
      withAndroidLaunchMode,
      'expo-router',
      'expo-status-bar',
      // 3버튼 내비게이션 뒤에 OS가 까는 반투명 바탕을 끕니다. 화면 바탕이 바 뒤까지 이어집니다(AQ7-DS2).
      ['expo-navigation-bar', { enforceContrast: false }],
      [
        'expo-dev-client',
        {
          // 개발 서버를 여는 scheme은 개발 빌드에만 둡니다. 출시 빌드는 외부 링크를 받지 않습니다(#1254).
          addGeneratedScheme: !env.isRelease,
          // 화면을 찍거나 조작하는 시험을 가리지 않게 합니다.
          skipOnboarding: true,
          showMenuAtLaunch: false,
          toolsButton: false,
        },
      ],
      // `expo-splash-screen`이 테마를 새로 쓰므로 그 뒤에 돌게 앞에 둡니다.
      withAndroidSplashTheme,
      withIosSplashNames,
      // 앱이 그리는 첫 화면과 같은 바탕과 책입니다(V150).
      [
        'expo-splash-screen',
        {
          image: '../docs/identity/design/logo/icon-android-foreground.png',
          imageWidth: 288,
          backgroundColor: lightColors.bgBase,
          dark: { backgroundColor: darkColors.bgBase },
        },
      ],
      ['expo-tracking-transparency', { userTrackingPermission: defaultStrings.trackingPermission }],
      'expo-localization',
      'expo-sqlite',
      // 백업 제외 규칙은 with-android-backup-rules가 앱 데이터 전체에 겁니다.
      ['expo-secure-store', { configureAndroidBackup: false, faceIDPermission: false }],
      ['expo-font', { fonts: fontFiles() }],
      '@react-native-firebase/app',
      '@react-native-firebase/app-check',
      '@react-native-firebase/crashlytics',
      [
        'react-native-google-mobile-ads',
        {
          androidAppId: 'ca-app-pub-5703509220233743~1675843971',
          iosAppId: 'ca-app-pub-5703509220233743~7355546068',
          skAdNetworkItems: ['cstr6suwn9.skadnetwork'],
        },
      ],
      [
        'expo-build-properties',
        {
          // RNFirebase 27은 iOS에서 SPM만 쓰고 dynamic framework가 필요합니다.
          ios: { useFrameworks: 'dynamic' },
          android: {
            minSdkVersion: 24,
            // 32비트 x86은 뺍니다(app A208).
            buildArchs: ['armeabi-v7a', 'arm64-v8a', 'x86_64'],
            // 카카오 SDK는 Maven Central에 없습니다.
            extraMavenRepos: ['https://devrepo.kakao.com/nexus/content/groups/public/'],
          },
        },
      ],
      // 로그인 복귀. LINE과 Google은 로컬 모듈이 스스로 받습니다.
      [
        '@react-native-kakao/core',
        {
          nativeAppKey: auth.KAKAO_NATIVE_APP_KEY,
          android: { authCodeHandlerActivity: true },
          ios: { handleKakaoOpenUrl: true },
        },
      ],
      [withAuthTabCallback, { appLinkHost: env.appLinkHost }],
      withAndroidBackupRules,
      withAndroidNetworkSecurity,
      [withAndroidGradle, { isRelease: env.isRelease }],
      withAndroidQueries,
      withIosSourceMap,
      [withAndroidAppName, { appName: defaultStrings.appName }],
      withAppIcons,
    ] as NonNullable<ExpoConfig['plugins']>,
    extra: {
      eas: { projectId: EAS_PROJECT_ID },
      apiBaseUrl: env.apiBaseUrl,
      appLinkHost: env.appLinkHost,
      adFreeProductIds: env.adFreeProductIds,
      appleRedirectUri: env.appleRedirectUri,
      ...(env.appCheckDebugToken && { appCheckDebugToken: env.appCheckDebugToken }),
      ...(env.devSession && { devSession: env.devSession }),
      // 보고 경로를 시험하는 빌드에만 켭니다(A105).
      isStaging: env.firebaseEnv === 'staging',
      crashlyticsSelfTest: process.env.CRASHLYTICS_SELF_TEST === 'true',
    } satisfies AppExtra,
  };
};
