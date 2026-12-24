import appConfig from '../../app.config';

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
