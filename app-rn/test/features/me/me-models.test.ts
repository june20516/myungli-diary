import { chartFixture } from '../../support/account-data';

import type { components } from '@/core/api/gen/schema';
import { daeunIndexIn } from '@/features/me/model/daeun';
import { shinsalInPillar } from '@/features/me/model/shinsal-cells';

type Schemas = components['schemas'];

const shinsalAt = (
  kind: string,
  positions: Schemas['Position'][],
  position: Schemas['Position'] = positions[0] ?? 'day_branch',
) => ({ kind: kind as Schemas['ShinsalKind'], position, positions });

const pillars = {
  hour: { stem: 'hour_stem', branch: 'hour_branch' },
  day: { stem: 'day_stem', branch: 'day_branch' },
  month: { stem: 'month_stem', branch: 'month_branch' },
  year: { stem: 'year_stem', branch: 'year_branch' },
} as const;

const cellOf = (shinsal: Schemas['ShinsalAt'][], pillar: keyof typeof pillars = 'day') =>
  shinsalInPillar(shinsal, pillars[pillar]).map(({ shinsal: { kind }, place }) => [kind, place]);

describe('기둥 칸의 신살', () => {
  test('천간 자리, 기둥 전체, 지지 자리 순서이고 그 안은 계약의 순서입니다', () => {
    const shinsal = [
      shinsalAt('gwasuk', ['day_branch']),
      shinsalAt('sipak_daepae', ['day_stem', 'day_branch']),
      shinsalAt('hwagae', ['day_branch']),
      shinsalAt('goegang', ['day_stem', 'day_branch']),
      shinsalAt('woldeok', ['day_stem']),
      shinsalAt('amrok', ['month_branch']),
    ];
    expect(cellOf(shinsal)).toEqual([
      ['woldeok', 'stem'],
      ['goegang', 'pillar'],
      ['sipak_daepae', 'pillar'],
      ['hwagae', 'branch'],
      ['gwasuk', 'branch'],
    ]);
  });

  test('여러 기둥에 걸치면 칸마다 놓고, 대표 자리는 받은 그대로입니다', () => {
    const samgi = shinsalAt('samgi', ['year_stem', 'month_stem', 'day_stem'], 'year_stem');
    for (const pillar of ['day', 'month', 'year'] as const) {
      expect(shinsalInPillar([samgi], pillars[pillar])).toEqual([
        { shinsal: samgi, place: 'stem' },
      ]);
    }
    expect(cellOf([samgi], 'hour')).toEqual([]);
  });

  test('한 칸에 같은 신살이 두 번 오면 처음 것만, 다른 기둥은 따로 놓습니다', () => {
    const shinsal = [
      shinsalAt('woldeok', ['day_stem']),
      shinsalAt('woldeok', ['day_branch']),
      shinsalAt('woldeok', ['year_stem']),
    ];
    expect(cellOf(shinsal)).toEqual([['woldeok', 'stem']]);
    expect(cellOf(shinsal, 'year')).toEqual([['woldeok', 'stem']]);
  });

  test('자리가 비었거나 모르는 신살은 놓지 않습니다', () => {
    const shinsal = [
      shinsalAt('dohwa', []),
      shinsalAt('new_shinsal', ['day_branch']),
      shinsalAt('yeokma', ['day_branch']),
    ];
    expect(cellOf(shinsal)).toEqual([['yeokma', 'branch']]);
  });
});

test('대운은 시작 해부터 다음 대운 전까지이고, 첫 대운 전이면 없습니다', () => {
  const { daeun } = chartFixture();
  const [first, second] = daeun.periods;
  if (!first || !second) throw new Error('대운이 둘 이상이어야 합니다');
  expect(daeunIndexIn(daeun, first.startYear - 1)).toBeNull();
  expect(daeunIndexIn(daeun, first.startYear)).toBe(0);
  expect(daeunIndexIn(daeun, second.startYear - 1)).toBe(0);
  expect(daeunIndexIn(daeun, second.startYear)).toBe(1);
  expect(daeunIndexIn(daeun, 2999)).toBe(daeun.periods.length - 1);
});
