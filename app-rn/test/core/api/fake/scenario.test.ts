import { fixtureFolders, readFixtureFile } from '../../../support/fixture-files';

import { parseScenarios, ScenarioFormatError } from '@/core/api/fake/scenario';

const BASE = { id: 'a', today: '2026-10-13', timezone: 'Asia/Seoul' };
const parseOne = (extra: object) => parseScenarios([{ ...BASE, ...extra }])[0];

test('생략한 값은 기본값입니다', () => {
  expect(parseOne({})).toEqual({
    ...BASE,
    offline: false,
    delayMs: 0,
    signedIn: false,
    locale: null,
    rewardedAd: 'earned',
    lineage: ['a'],
  });
});

test.each([
  [{ rewardedAd: 'dismissed' }, { rewardedAd: 'dismissed' }],
  [{ rewardedAd: 'unavailable' }, { rewardedAd: 'unavailable' }],
  [{ rewardedAd: 'failed' }, { rewardedAd: 'failed' }],
  [{ delayMs: 25 }, { delayMs: 25 }],
  [{ locale: 'en-US' }, { locale: 'en-US' }],
  [{ locale: 'ko' }, { locale: 'ko' }],
  [{ network: 'offline' }, { offline: true }],
])('%j를 읽습니다', (extra, expected) => {
  expect(parseOne(extra)).toMatchObject(expected);
});

test.each([
  { rewardedAd: 'maybe' },
  { delayMs: '100' },
  { delayMs: 1.5 },
  { delayMs: -1 },
  { delayMs: true },
  { locale: '' },
  { locale: 'en_US' },
  { locale: 'e-US' },
  { locale: 1 },
  { locale: 'en-USA' },
  { network: 'flaky' },
  { today: '2026-02-30' },
  { extends: 'zzz' },
  { extends: 'a' },
])('%j는 오류입니다', (extra) => {
  expect(() => parseOne(extra)).toThrow(ScenarioFormatError);
});

test('id가 겹치거나 extends가 순환하면 오류입니다', () => {
  expect(() => parseScenarios([BASE, BASE])).toThrow('겹칩니다');
  expect(() =>
    parseScenarios([
      { ...BASE, extends: 'b' },
      { ...BASE, id: 'b', extends: 'a' },
    ]),
  ).toThrow('순환');
});

describe('앱의 scenarios.json', () => {
  const scenarios = parseScenarios(readFixtureFile('scenarios.json'));
  const ids = scenarios.map(({ id }) => id);

  test('Flutter 앱의 시나리오가 모두 있고, 첫 시나리오는 처음 설치입니다', () => {
    expect(ids).toHaveLength(57);
    expect(scenarios.filter(({ signedIn }) => signedIn)).toHaveLength(38);
    expect(scenarios[0]).toMatchObject({ id: 'new-user', today: '2026-10-13', signedIn: false });
    expect(scenarios.find(({ id }) => id === 'overseas')?.locale).toBe('en-US');
  });

  test('폴더는 모두 시나리오의 것이고, 폴더가 없는 시나리오는 이어받습니다', () => {
    const folders = fixtureFolders();
    expect(folders.filter((folder) => !ids.includes(folder))).toEqual([]);
    const withoutFolder = scenarios.filter(({ id }) => !folders.includes(id));
    expect(withoutFolder.filter(({ lineage }) => lineage.length === 1)).toEqual([]);
  });
});
