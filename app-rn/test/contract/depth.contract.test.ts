import { glossaryFixture } from '../support/account-data';
import { readContract } from '../support/contract-files';

import { openEnumValues } from '@/core/api/gen/schema';
import { explainSheet } from '@/design/components/depth/explain-sheet-body';
import { weighingNote } from '@/design/components/depth/weighing-note';
import { radii, space } from '@/design/tokens/gen/tokens';
import { hasWeighingNote, weighingShinsal } from '@/features/glossary/model/weighing-shinsal';

type Parts = Record<string, Record<string, unknown>>;

function partsOf(file: string, id: string): Parts {
  const { components } = JSON.parse(
    readContract(`docs/identity/design/components/${file}.json`),
  ) as { components: { id: string; parts: Parts }[] };
  const spec = components.find((component) => component.id === id);
  if (!spec) throw new Error(`${id} 명세가 없습니다`);
  return spec.parts;
}
/** `{space.12}`처럼 적은 토큰의 값. */
const spaceOf = (token: unknown) =>
  space[String(token).replace(/^\{space\.(\d+)\}$/, 's$1') as keyof typeof space];

test('explain-sheet: 제목과 본문, 붙이는 것, 모아보기 링크의 간격', () => {
  const { title, stageStrip, diaryLink } = partsOf('frame', 'explain-sheet');
  expect(title?.type).toBe('{type.subtitle}');
  expect(explainSheet.titleGap).toBe(spaceOf(title?.marginBottom));
  expect(explainSheet.bodyGap).toBe(spaceOf(stageStrip?.marginTop));
  expect(explainSheet.diaryLinkGap).toBe(spaceOf(diaryLink?.marginTop));
});

test('term-token 풀이 시트: 제목과 한자의 글자, 이유와 빈 안내의 간격', () => {
  const { title, hanja, todayReason, emptyNote } = partsOf('sentence', 'term-token')
    .explainSheet as Parts;
  expect(title?.type).toBe('{type.title}');
  expect(hanja).toMatchObject({
    type: '{type.caption.md}',
    fontFamily: '{font.family.hanja}',
    fg: '{color.text.secondary}',
  });
  expect(explainSheet.bodyGap).toBe(spaceOf(todayReason?.marginTop));
  expect(emptyNote).toMatchObject({
    type: '{type.body.ui}',
    fg: '{color.text.secondary}',
    slot: 'ui.explain.term-empty',
    interactive: false,
  });
  expect(explainSheet.emptyNoteGap).toBe(spaceOf(emptyNote?.marginTop));
});

describe('explain-sheet weighingNote', () => {
  const note = partsOf('frame', 'explain-sheet').weighingNote ?? {};

  test('상자와 아이콘', () => {
    expect(note).toMatchObject({
      slot: 'ui.shinsal.weighing',
      interactive: false,
      box: { bg: '{color.fill.soft}', radius: '{radius.md}' },
      icon: { name: weighingNote.icon.name, weight: weighingNote.icon.weight },
      text: { type: '{type.caption.lg}', fg: '{color.text.secondary}' },
    });
    expect(weighingNote.marginTop).toBe(spaceOf(note.marginTop));
    expect(weighingNote.padding).toBe(spaceOf((note.box as { padding: string }).padding));
    expect(weighingNote.icon.gap).toBe(spaceOf((note.icon as { gap: string }).gap));
    expect(weighingNote.radius).toBe(radii.md);
  });

  // 계약은 한국어 이름으로 적습니다. `notTargets`는 줄인 이름이라 사전 이름의 앞부분으로 찾습니다.
  const names = Object.entries(glossaryFixture().values.shinsal ?? {});
  const kindsOf = (list: unknown) =>
    (list as string[]).map((name) => names.find(([, full]) => full.startsWith(name))?.[0]).sort();

  test('두는 신살과 두지 않는 신살이 계약의 신살 전부를 나눕니다', () => {
    const targets = kindsOf(note.targets);
    const others = kindsOf(note.notTargets);
    expect(targets).toEqual([...weighingShinsal].sort());
    expect([...targets, ...others].sort()).toEqual([...openEnumValues.ShinsalKind].sort());
    for (const kind of targets) {
      expect(hasWeighingNote(`shinsal.${String(kind)}`)).toBe(true);
      expect(hasWeighingNote(`tag.${String(kind)}`)).toBe(true);
      expect(hasWeighingNote(`twelve_stage.${String(kind)}`)).toBe(false);
    }
    for (const kind of others) {
      expect(hasWeighingNote(`shinsal.${String(kind)}`)).toBe(false);
      expect(hasWeighingNote(`tag.${String(kind)}`)).toBe(false);
    }
    expect(hasWeighingNote('gongmang')).toBe(false);
  });
});
