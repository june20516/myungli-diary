import { AndroidConfig, type ConfigPlugin, withAndroidManifest } from 'expo/config-plugins';

import { APPLE_RETURN_PATH } from '../config/auth-return';

const named = (name: string) => ({ $: { 'android:name': name } });

/** Android의 Apple 웹 로그인이 App Link로 돌아올 자리(A80). 앱의 화면(MainActivity)에는 두지 않습니다. */
export const withAuthTabCallback: ConfigPlugin<{ appLinkHost: string }> = (
  config,
  { appLinkHost },
) =>
  withAndroidManifest(config, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    const name = 'app.myungli.authtab.AuthTabCallbackActivity';
    application.activity = [
      ...(application.activity ?? []).filter(({ $ }) => $['android:name'] !== name),
      {
        $: {
          'android:name': name,
          'android:exported': 'true',
          'android:theme': '@android:style/Theme.Translucent.NoTitleBar',
        },
        'intent-filter': [
          {
            $: { 'android:autoVerify': 'true' },
            action: [named('android.intent.action.VIEW')],
            category: [
              named('android.intent.category.DEFAULT'),
              named('android.intent.category.BROWSABLE'),
            ],
            data: [
              {
                $: {
                  'android:scheme': 'https',
                  'android:host': appLinkHost,
                  'android:path': APPLE_RETURN_PATH,
                },
              },
            ],
          },
        ],
      },
    ];
    return mod;
  });
