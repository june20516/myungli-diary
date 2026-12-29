import { type ConfigPlugin, withAppBuildGradle } from 'expo/config-plugins';

const TEMPLATE_KEYSTORE = "storeFile file('debug.keystore')";
const SHARED_KEYSTORE =
  'storeFile new File(System.getProperty("user.home"), ".android/debug.keystore")';
const TEMPLATE_RELEASE_SIGNING = `// see https://reactnative.dev/docs/signed-apk-android.
            signingConfig signingConfigs.debug`;
const TEMPLATE_SIGNING_CONFIGS = '    signingConfigs {\n';
/** 키는 저장소 밖(D98 K1)에 있고, Gradle이 빌드할 때 읽습니다. */
const UPLOAD_SIGNING_CONFIG = `        upload {
            def localDir = System.getenv("MYUNGLI_LOCAL_DIR") ?: System.getProperty("user.home") + "/.config/myungli"
            def keyFile = new File(localDir, "app/shared/key.properties")
            if (!keyFile.exists()) throw new GradleException("업로드 키가 없어 출시 빌드를 만들지 않습니다(D98 K1): app/shared/key.properties")
            def key = new Properties()
            keyFile.withInputStream { key.load(it) }
            storeFile new File(keyFile.parentFile, key.getProperty("storeFile"))
            storePassword key.getProperty("storePassword")
            keyAlias key.getProperty("keyAlias")
            keyPassword key.getProperty("keyPassword")
        }
`;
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

/** release를 업로드 키로 서명하게 합니다(A94). */
export function signWithUploadKey(contents: string): string {
  if (contents.includes(UPLOAD_SIGNING_CONFIG)) return contents;
  for (const template of [TEMPLATE_SIGNING_CONFIGS, TEMPLATE_RELEASE_SIGNING]) {
    if (!contents.includes(template)) {
      throw new Error('build.gradle에서 release 서명 자리를 찾지 못했습니다(Expo 템플릿 변경).');
    }
  }
  return contents
    .replace(TEMPLATE_SIGNING_CONFIGS, TEMPLATE_SIGNING_CONFIGS + UPLOAD_SIGNING_CONFIG)
    .replace(TEMPLATE_RELEASE_SIGNING, 'signingConfig signingConfigs.upload');
}

/**
 * - debug 서명은 Flutter 앱과 같은 기본 키(K11)를 씁니다. 그래야 Flutter debug 위에 덮어 설치되고,
 *   로그인 제공자와 App Link에 등록한 지문이 맞습니다.
 * - work-runtime은 직접 의존합니다. 광고 SDK가 끌어오는 2.7.0은 R8을 켠 release에서 시작하자마자 죽습니다.
 * - 스토어에 낼 빌드(`isRelease`)만 업로드 키로 서명합니다. 기기에서 시험하는 release는 debug 키 그대로입니다.
 */
export const withAndroidGradle: ConfigPlugin<{ readonly isRelease: boolean }> = (
  config,
  { isRelease },
) =>
  withAppBuildGradle(config, (mod) => {
    const patched = patchAppBuildGradle(mod.modResults.contents);
    mod.modResults.contents = isRelease ? signWithUploadKey(patched) : patched;
    return mod;
  });
