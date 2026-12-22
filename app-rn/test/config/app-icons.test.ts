import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { replaceAndroidIcons, replaceIosIcons } from '../../plugins/with-app-icons';

const ICONS = resolve(__dirname, '../../assets/app-icon');
const IOS_SET = join(ICONS, 'ios/AppIcon.appiconset');

/** PNG 머리(IHDR)에서 너비와 투명 채널이 있는지 읽습니다. */
function readPng(path: string) {
  const bytes = readFileSync(path);
  return { width: bytes.readUInt32BE(16), hasAlpha: [4, 6].includes(bytes[25] ?? 0) };
}

test('iOS 아이콘은 자리마다 크기가 맞고 투명하지 않습니다', () => {
  const { images } = JSON.parse(readFileSync(join(IOS_SET, 'Contents.json'), 'utf8')) as {
    images: { size: string; scale: string; filename: string }[];
  };

  for (const { size, scale, filename } of images) {
    const width = parseFloat(size) * parseFloat(scale);
    expect({ filename, ...readPng(join(IOS_SET, filename)) }).toEqual({
      filename,
      width,
      hasAlpha: false,
    });
  }
});

test.each([
  ['mdpi', 1],
  ['hdpi', 1.5],
  ['xhdpi', 2],
  ['xxhdpi', 3],
  ['xxxhdpi', 4],
])('Android %s 아이콘은 48dp 한 장과 108dp 두 층입니다', (density, scale) => {
  const read = (name: string) => readPng(join(ICONS, `android/mipmap-${density}/${name}.png`));

  expect(read('ic_launcher').width).toBe(48 * scale);
  expect(read('ic_launcher_background').width).toBe(108 * scale);
  expect(read('ic_launcher_foreground')).toEqual({ width: 108 * scale, hasAlpha: true });
});

describe('네이티브 프로젝트에 넣기', () => {
  let project: string;
  beforeEach(() => {
    project = mkdtempSync(join(tmpdir(), 'app-icons-'));
  });
  afterEach(() => {
    rmSync(project, { recursive: true });
  });

  const addTemplateFile = (folder: string, name: string) => {
    mkdirSync(join(project, folder), { recursive: true });
    writeFileSync(join(project, folder, name), '템플릿');
  };

  test('iOS 템플릿 아이콘을 바꿉니다', () => {
    addTemplateFile('AppIcon.appiconset', 'App-Icon-1024x1024@1x.png');

    replaceIosIcons(join(ICONS, 'ios'), project);

    expect(readdirSync(join(project, 'AppIcon.appiconset'))).toEqual(readdirSync(IOS_SET));
  });

  test('Android 템플릿 아이콘만 지우고 넣습니다', () => {
    addTemplateFile('mipmap-hdpi', 'ic_launcher.webp');
    addTemplateFile('mipmap-hdpi', 'ic_launcher_round.webp');
    addTemplateFile('drawable', 'other.png');

    replaceAndroidIcons(join(ICONS, 'android'), project);

    expect(readdirSync(join(project, 'mipmap-hdpi'))).toEqual([
      'ic_launcher.png',
      'ic_launcher_background.png',
      'ic_launcher_foreground.png',
    ]);
    expect(readdirSync(join(project, 'drawable'))).toEqual(['other.png']);
  });
});
