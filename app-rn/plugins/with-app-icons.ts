import { cpSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import {
  AndroidConfig,
  type ConfigPlugin,
  IOSConfig,
  withAndroidManifest,
  withDangerousMod,
} from 'expo/config-plugins';

/** `npm run gen:app-icons`가 만든 아이콘. */
const ICON_DIR = 'assets/app-icon';

/**
 * 앱 아이콘을 네이티브 프로젝트에 넣습니다(결정 A102).
 * Expo의 `icon` 설정은 iOS 아이콘을 한 장으로 만들어, 작은 자리에 쓰는 그림(design V7)을 넣을 수 없습니다.
 */
export const withAppIcons: ConfigPlugin = (config) =>
  withoutRoundIcon(withAndroidIcons(withIosIcons(config)));

const withIosIcons: ConfigPlugin = (config) =>
  withDangerousMod(config, [
    'ios',
    (mod) => {
      const { projectRoot } = mod.modRequest;
      replaceIosIcons(
        join(projectRoot, ICON_DIR, 'ios'),
        join(IOSConfig.Paths.getSourceRoot(projectRoot), 'Images.xcassets'),
      );
      return mod;
    },
  ]);

const withAndroidIcons: ConfigPlugin = (config) =>
  withDangerousMod(config, [
    'android',
    (mod) => {
      const { projectRoot, platformProjectRoot } = mod.modRequest;
      replaceAndroidIcons(
        join(projectRoot, ICON_DIR, 'android'),
        join(platformProjectRoot, 'app/src/main/res'),
      );
      return mod;
    },
  ]);

/** 원래 앱처럼 둥근 아이콘을 따로 두지 않습니다. */
const withoutRoundIcon: ConfigPlugin = (config) =>
  withAndroidManifest(config, (mod) => {
    delete AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults).$['android:roundIcon'];
    return mod;
  });

export function replaceIosIcons(source: string, assetCatalog: string): void {
  rmSync(join(assetCatalog, 'AppIcon.appiconset'), { recursive: true, force: true });
  cpSync(source, assetCatalog, { recursive: true });
}

/** 이름이 같고 확장자만 다른 템플릿 그림이 남으면 빌드가 실패하므로 먼저 지웁니다. */
export function replaceAndroidIcons(source: string, resources: string): void {
  for (const folder of readdirSync(resources).filter((name) => name.startsWith('mipmap-'))) {
    for (const file of readdirSync(join(resources, folder))) {
      if (file.startsWith('ic_launcher')) rmSync(join(resources, folder, file));
    }
  }
  cpSync(source, resources, { recursive: true });
}
