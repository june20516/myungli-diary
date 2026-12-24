const { getDefaultConfig } = require('expo/metro-config');

/** 출시 번들에 섞이지 않게, 켠 때에만 Storybook의 코드를 읽습니다. */
const withStorybook = (config) => {
  // 사용 통계를 보내지 않고, 기기 밖에서 조종하는 server도 띄우지 않습니다.
  process.env.STORYBOOK_DISABLE_TELEMETRY = 'true';
  process.env.STORYBOOK_SERVER = 'false';
  return require('@storybook/react-native/withStorybook').withStorybook(config, {
    configPath: `${__dirname}/storybook`,
    docTools: false,
    liteMode: true,
  });
};

// 광고의 staging 갈래(`src/shell/device-ads.ts`)를 켤지. `config/build-env.ts`처럼 정하지 않으면 staging입니다.
const environment = require(`./config/env/${process.env.FIREBASE_ENV || 'staging'}.json`);
process.env.EXPO_PUBLIC_STAGING_ADS = environment.STAGING_ADS;

const config = getDefaultConfig(__dirname);

module.exports = process.env.STORYBOOK_ENABLED === 'true' ? withStorybook(config) : config;
