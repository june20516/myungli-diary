/**
 * design 로고 원본(결정 V7, V99)에서 앱 아이콘 PNG(결정 A102)와 스플래시 열림 애니메이션의 층 그림(V151)을 만듭니다.
 * 실행: npm run gen:app-icons. ImageMagick(`magick`)이 필요합니다.
 *
 * 60px 이상은 큰 원형, 그보다 작으면 작은 원형입니다. App Store가 투명을 거부하므로 iOS 아이콘은 모두 불투명합니다.
 * iOS 자리는 `Contents.json`이 정합니다. Android 8 이상은 전경과 배경 두 층(108dp), 그 아래는 한 장(48dp)입니다.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import { APP_ROOT } from './common/generated-files';

const LOGO_DIR = resolve(APP_ROOT, '../docs/identity/design/logo');
const IOS_ICON_SET = resolve(APP_ROOT, 'assets/app-icon/ios/AppIcon.appiconset');
const ANDROID_RESOURCES = resolve(APP_ROOT, 'assets/app-icon/android');

const SPLASH_LAYERS = resolve(APP_ROOT, 'assets/brand/myungli/splash-open');
/** 층 그림이 가장 크게 보이는 때(커짐 1.5배, 화면 밀도 3)의 화소 수를 정합니다. */
const SPLASH_LAYER_SCALE = 1.5 * 3;

const LARGE_ICON_MIN_PX = 60;
const LEGACY_ICON_DP = 48;
const ADAPTIVE_LAYER_DP = 108;
const ANDROID_DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

interface IconSlot {
  size: string;
  scale: string;
  filename: string;
}

interface SplashOpenContract {
  splash: { layerRect: [number, number, number, number] };
  exportPx: [number, number];
  files: Record<string, unknown>;
}

function writeIosIcons(): void {
  const contents = readFileSync(resolve(IOS_ICON_SET, 'Contents.json'), 'utf8');
  for (const { size, scale, filename } of (JSON.parse(contents) as { images: IconSlot[] }).images) {
    const px = Math.round(parseFloat(size) * parseFloat(scale));
    render(launcherIcon(px), px, resolve(IOS_ICON_SET, filename));
  }
}

function writeAndroidIcons(): void {
  for (const [density, scale] of Object.entries(ANDROID_DENSITIES)) {
    const output = (name: string) => resolve(ANDROID_RESOURCES, `mipmap-${density}`, `${name}.png`);
    const legacyPx = LEGACY_ICON_DP * scale;
    const layerPx = ADAPTIVE_LAYER_DP * scale;
    render(launcherIcon(legacyPx), legacyPx, output('ic_launcher'));
    render('icon-android-foreground.png', layerPx, output('ic_launcher_foreground'), {
      keepAlpha: true,
    });
    render('icon-android-background.png', layerPx, output('ic_launcher_background'));
  }
}

/** 원본은 6장에 약 2.5MB라, 화면에 쓰는 크기의 투명 WebP로 줄입니다. */
function writeSplashLayers(): void {
  const { splash, exportPx, files } = JSON.parse(
    readFileSync(resolve(LOGO_DIR, 'splash/splash-open.json'), 'utf8'),
  ) as SplashOpenContract;
  const width = Math.ceil(splash.layerRect[2] * SPLASH_LAYER_SCALE);
  const height = Math.round((width * exportPx[1]) / exportPx[0]);
  mkdirSync(SPLASH_LAYERS, { recursive: true });
  for (const name of Object.keys(files)) {
    execFileSync('magick', [
      resolve(LOGO_DIR, 'splash', name),
      ...['-filter', 'Lanczos', '-resize', `${String(width)}x${String(height)}!`],
      ...['-quality', '90', '-define', 'webp:alpha-quality=100', '-define', 'webp:method=6'],
      ...['-strip', resolve(SPLASH_LAYERS, name.replace('.png', '.webp'))],
    ]);
  }
}

const launcherIcon = (px: number) =>
  px >= LARGE_ICON_MIN_PX ? 'icon-large.png' : 'icon-small.png';

function render(logo: string, px: number, output: string, { keepAlpha = false } = {}): void {
  mkdirSync(dirname(output), { recursive: true });
  execFileSync('magick', [
    resolve(LOGO_DIR, logo),
    ...['-filter', 'Lanczos', '-resize', `${String(px)}x${String(px)}`],
    ...(keepAlpha ? [] : ['-background', 'white', '-alpha', 'remove', '-alpha', 'off']),
    // 시각 정보를 빼서 같은 원본이면 같은 파일이 나옵니다.
    ...['-strip', '-define', 'png:exclude-chunks=date,time', output],
  ]);
}

writeIosIcons();
writeAndroidIcons();
writeSplashLayers();
