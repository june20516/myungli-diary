import { AndroidConfig, type ConfigPlugin, withStringsXml } from 'expo/config-plugins';

/** 지원하지 않는 언어에서 보이는 앱 이름. Expo는 여기에 iOS 프로젝트 이름(`name`)을 넣습니다. */
export const withAndroidAppName: ConfigPlugin<{ appName: string }> = (config, { appName }) =>
  withStringsXml(config, (mod) => {
    mod.modResults = AndroidConfig.Strings.setStringItem(
      [{ $: { name: 'app_name' }, _: appName }],
      mod.modResults,
    );
    return mod;
  });
