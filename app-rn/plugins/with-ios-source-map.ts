import { appendFileSync } from 'node:fs';
import { join } from 'node:path';

import { type ConfigPlugin, withDangerousMod } from 'expo/config-plugins';

/**
 * iOS release 빌드가 JS source map을 `.local/source-maps/ios.map`에 남기게 합니다. Android는 기본으로 남깁니다.
 * `tool/source-map.sh`가 보관합니다(A105).
 */
export const withIosSourceMap: ConfigPlugin = (config) =>
  withDangerousMod(config, [
    'ios',
    (mod) => {
      appendFileSync(
        join(mod.modRequest.platformProjectRoot, '.xcode.env'),
        [
          '',
          '# with-ios-source-map',
          'mkdir -p "$PROJECT_DIR/../.local/source-maps"',
          'export SOURCEMAP_FILE="$PROJECT_DIR/../.local/source-maps/ios.map"',
          '',
        ].join('\n'),
      );
      return mod;
    },
  ]);
