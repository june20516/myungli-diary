import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  type ArtifactEntry,
  registerScreenshots,
  ScreenshotError,
  shotOf,
} from '../../../tool/artifacts/register-screenshots';

const screens = new Map([
  ['welcome', []],
  ['launch', ['offline', 'offline-retry']],
]);
let root: string;
let sourceDir: string;
let artifactsDir: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'register-shots-'));
  sourceDir = join(root, 'src');
  artifactsDir = join(root, 'artifacts');
  mkdirSync(sourceDir);
});
afterEach(() => {
  rmSync(root, { recursive: true });
});

const shoot = (name: string, bytes = 10) => {
  writeFileSync(join(sourceDir, name), Buffer.alloc(bytes, name));
};
const register = (date: string, decisions: string[] = []) =>
  registerScreenshots({
    sourceDir,
    artifactsDir,
    date,
    milestone: 'RN',
    screens,
    decisions,
    knownDecisions: new Set(['D50']),
  });
const readIndex = () =>
  JSON.parse(readFileSync(join(artifactsDir, 'index.json'), 'utf8')) as ArtifactEntry[];

test('화면과 상태로 이름을 바꿔 복사하고 목록에 올립니다', () => {
  shoot('welcome__default-launch.png');
  expect(register('2026-12-23', ['D50'])).toEqual(['e2e.welcome.default.2026-12-23']);
  expect(existsSync(join(artifactsDir, '2026-12-23-welcome-default.png'))).toBe(true);
  expect(readIndex()).toMatchObject([
    { kind: 'screenshot', screens: ['welcome'], decisions: ['D50'], status: 'draft' },
  ]);
});

test('상태 이름이 겹치면 긴 쪽으로 읽습니다', () => {
  expect(shotOf('launch__offline-retry-first.png', screens).state).toBe('offline-retry');
  expect(shotOf('launch__offline-first.png', screens).state).toBe('offline');
});

test('여러 흐름이 같은 화면을 찍었으면 하나만 등록합니다', () => {
  shoot('welcome__default-login.png');
  shoot('welcome__default-launch.png');
  register('2026-12-23');
  expect(readIndex()).toHaveLength(1);
  const registered = readFileSync(join(artifactsDir, '2026-12-23-welcome-default.png'));
  expect(registered).toEqual(readFileSync(join(sourceDir, 'welcome__default-launch.png')));
});

test('다시 등록하면 앞의 것을 지우지 않고 superseded로 바꿉니다', () => {
  shoot('welcome__default-launch.png');
  shoot('launch__offline-launch.png');
  register('2026-12-22');
  rmSync(join(sourceDir, 'launch__offline-launch.png'));
  register('2026-12-23');
  register('2026-12-23');
  expect(readIndex().map(({ id, status }) => [id, status])).toEqual([
    ['e2e.launch.offline.2026-12-22', 'draft'],
    ['e2e.welcome.default.2026-12-22', 'superseded'],
    ['e2e.welcome.default.2026-12-23', 'draft'],
  ]);
  expect(existsSync(join(artifactsDir, '2026-12-22-welcome-default.png'))).toBe(true);
});

test('지난 날짜로 등록해도 새것은 그대로입니다', () => {
  shoot('welcome__default-launch.png');
  register('2026-12-23');
  register('2026-12-22');
  expect(readIndex().map(({ date, status }) => [date, status])).toEqual([
    ['2026-12-22', 'superseded'],
    ['2026-12-23', 'draft'],
  ]);
});

test.each([
  ['2MB를 넘는 그림', 'launch__default-a.png', 2 * 1024 * 1024 + 1],
  ['이름 형식', 'launch.png', 10],
  ['없는 화면', 'ghost__default-a.png', 10],
  ['없는 상태', 'launch__missing-a.png', 10],
])('%s이면 아무것도 등록하지 않습니다', (_, name, bytes) => {
  shoot('welcome__default-launch.png');
  shoot(name, bytes);
  expect(() => register('2026-12-23')).toThrow(ScreenshotError);
  expect(existsSync(artifactsDir)).toBe(false);
});

test('결정 로그에 없는 결정이면 오류입니다', () => {
  expect(() => register('2026-12-23', ['D999'])).toThrow(ScreenshotError);
});
