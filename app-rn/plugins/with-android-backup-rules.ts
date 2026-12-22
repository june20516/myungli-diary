import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import {
  AndroidConfig,
  type ConfigPlugin,
  withAndroidManifest,
  withDangerousMod,
} from 'expo/config-plugins';

const DOMAINS = ['root', 'file', 'database', 'sharedpref', 'external'];
const excludes = DOMAINS.map((domain) => `        <exclude domain="${domain}" />`).join('\n');

export const DATA_EXTRACTION_RULES = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
    <cloud-backup>
${excludes}
    </cloud-backup>
    <device-transfer>
${excludes}
    </device-transfer>
</data-extraction-rules>
`;

/**
 * 클라우드 백업과 기기 간 이전에서 앱 데이터를 모두 뺍니다(Android 12 이상).
 * 로컬 DB에는 일기 초안과 출생 정보가 있고, 보안 저장소 값은 새 기기의 Keystore로 풀 수 없습니다.
 * Android 11 이하는 app.config.ts의 `allowBackup: false`가 막습니다.
 */
export const withAndroidBackupRules: ConfigPlugin = (config) => {
  const withRules = withDangerousMod(config, [
    'android',
    async (mod) => {
      const xml = join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      await mkdir(xml, { recursive: true });
      await writeFile(join(xml, 'data_extraction_rules.xml'), DATA_EXTRACTION_RULES);
      return mod;
    },
  ]);
  return withAndroidManifest(withRules, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    application.$['android:fullBackupContent'] = 'false';
    application.$['android:dataExtractionRules'] = '@xml/data_extraction_rules';
    return mod;
  });
};
