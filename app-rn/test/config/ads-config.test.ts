import appConfig from '../../app.config';
import type * as buildEnv from '../../config/build-env';

// Firebase 설정 파일은 저장소 밖에 있어(D98) CI에는 없습니다. 이 시험은 광고 설정만 봅니다.
jest.mock('../../config/build-env', () => ({
  ...jest.requireActual<typeof buildEnv>('../../config/build-env'),
  copyFirebaseConfig: () => './firebase-config',
}));

/** 없으면 SDK가 앱 시작 때 종료합니다. 빌드 모드와 상관없이 실제 값입니다(#686, A99). */
test('AdMob 앱 ID와 Google SKAdNetwork가 네이티브 설정에 들어갑니다', () => {
  expect(appConfig().plugins).toContainEqual([
    'react-native-google-mobile-ads',
    {
      androidAppId: 'ca-app-pub-5703509220233743~1675843971',
      iosAppId: 'ca-app-pub-5703509220233743~7355546068',
      skAdNetworkItems: ['cstr6suwn9.skadnetwork'],
    },
  ]);
});
