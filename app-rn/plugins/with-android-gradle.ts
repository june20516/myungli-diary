import { type ConfigPlugin, withAppBuildGradle } from 'expo/config-plugins';

const TEMPLATE_KEYSTORE = "storeFile file('debug.keystore')";
const SHARED_KEYSTORE =
  'storeFile new File(System.getProperty("user.home"), ".android/debug.keystore")';
const WORK_RUNTIME = 'implementation("androidx.work:work-runtime:2.12.0")';

/** app/build.gradle을 고칩니다. 기대한 자리가 없으면 조용히 넘어가지 않고 실패합니다. */
export function patchAppBuildGradle(contents: string): string {
  if (contents.includes(WORK_RUNTIME)) return contents;
  if (!contents.includes(TEMPLATE_KEYSTORE)) {
    throw new Error('build.gradle에서 debug 서명 키 자리를 찾지 못했습니다(Expo 템플릿 변경).');
  }
  if (!contents.includes('\ndependencies {\n')) {
    throw new Error('build.gradle에서 dependencies 자리를 찾지 못했습니다(Expo 템플릿 변경).');
  }
  return contents
    .replace(TEMPLATE_KEYSTORE, SHARED_KEYSTORE)
    .replace('\ndependencies {\n', `\ndependencies {\n    ${WORK_RUNTIME}\n`);
}

/**
 * - debug 서명은 Flutter 앱과 같은 기본 키(K11)를 씁니다. 그래야 Flutter debug 위에 덮어 설치되고,
 *   로그인 제공자와 App Link에 등록한 지문이 맞습니다.
 * - work-runtime은 직접 의존합니다. 광고 SDK가 끌어오는 2.7.0은 R8을 켠 release에서 시작하자마자 죽습니다.
 */
export const withAndroidGradle: ConfigPlugin = (config) =>
  withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = patchAppBuildGradle(mod.modResults.contents);
    return mod;
  });
