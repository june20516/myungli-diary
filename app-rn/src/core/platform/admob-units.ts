export type AdFormat = 'banner' | 'rewarded';
type AdPlatform = 'ios' | 'android';
type AdUnits = Readonly<Record<AdPlatform, Readonly<Record<AdFormat, string>>>>;

/** Google 공식 테스트 단위. 실제 단위로 개발하다 광고를 누르면 계정이 정지될 수 있습니다. */
const testUnits: AdUnits = {
  android: {
    banner: 'ca-app-pub-3940256099942544/9214589741',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
  },
  ios: {
    banner: 'ca-app-pub-3940256099942544/2435281174',
    rewarded: 'ca-app-pub-3940256099942544/1712485313',
  },
};

const realUnits: AdUnits = {
  android: {
    banner: 'ca-app-pub-5703509220233743/1453069424',
    rewarded: 'ca-app-pub-5703509220233743/5621087138',
  },
  ios: {
    banner: 'ca-app-pub-5703509220233743/7635334395',
    rewarded: 'ca-app-pub-5703509220233743/8889414159',
  },
};

/** 광고 단위 id(#686, A99). 개발 빌드면 테스트 단위입니다. */
export const adUnitId = (
  format: AdFormat,
  { platform, isTest }: { platform: AdPlatform; isTest: boolean },
): string => (isTest ? testUnits : realUnits)[platform][format];
