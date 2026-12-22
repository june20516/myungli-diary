import { type ConfigPlugin, withAndroidManifest } from 'expo/config-plugins';

/** 로그인에 쓸 앱이 설치됐는지 확인할 package입니다(API 30 이상 패키지 가시성). */
const PACKAGES = ['com.kakao.talk', 'jp.naver.line.android'];

/** 스토어와 웹 링크를 여는 앱이 있는지 확인할 scheme입니다. */
const VIEW_SCHEMES = ['market', 'https'];

export const withAndroidQueries: ConfigPlugin = (config) =>
  withAndroidManifest(config, (mod) => {
    mod.modResults.manifest.queries = [
      {
        package: PACKAGES.map((name) => ({ $: { 'android:name': name } })),
        intent: VIEW_SCHEMES.map((scheme) => ({
          action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
          data: [{ $: { 'android:scheme': scheme } }],
        })),
      },
    ];
    return mod;
  });
