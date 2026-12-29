import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { type ConfigPlugin, withDangerousMod } from 'expo/config-plugins';

/** 평문 http를 허용할 개발용 주소: 로컬 server(adb reverse)와 에뮬레이터가 Metro를 찾는 주소. */
export const DEBUG_HTTP_HOSTS = ['localhost', '127.0.0.1', '10.0.2.2'];

export const DEBUG_NETWORK_CONFIG = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <domain-config cleartextTrafficPermitted="true">
${DEBUG_HTTP_HOSTS.map((host) => `        <domain includeSubdomains="false">${host}</domain>`).join('\n')}
    </domain-config>
</network-security-config>
`;

const DEBUG_MANIFEST = `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">
    <application
        android:networkSecurityConfig="@xml/network_security_config"
        tools:ignore="UnusedAttribute" />
</manifest>
`;

/**
 * Expo 템플릿은 debug 빌드에서 모든 평문 http를 허용합니다. 개발용 주소로만 좁힙니다.
 * release(main)에는 아무 허용도 두지 않아 평문 http가 모두 막힙니다.
 */
export const withAndroidNetworkSecurity: ConfigPlugin = (config) =>
  withDangerousMod(config, [
    'android',
    async (mod) => {
      for (const variant of ['debug', 'debugOptimized']) {
        const source = join(mod.modRequest.platformProjectRoot, 'app/src', variant);
        await mkdir(join(source, 'res/xml'), { recursive: true });
        await writeFile(join(source, 'AndroidManifest.xml'), DEBUG_MANIFEST);
        await writeFile(join(source, 'res/xml/network_security_config.xml'), DEBUG_NETWORK_CONFIG);
      }
      return mod;
    },
  ]);
