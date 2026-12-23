import type { components } from '@/core/api/gen/schema';
import {
  attachGuide,
  canSwapGuide,
  detachGuide,
  guideDraftOf,
  guideInputOf,
  openGuide,
  swapGuide,
} from '@/features/diary/model/diary-guide';

type SlotText = components['schemas']['SlotText'];

const candidate = (
  messageKey: string,
  variant: SlotText['variant'],
  text = messageKey,
): SlotText => ({
  slot: 'daily.guide',
  ...{ messageKey, variant },
  reactable: false,
  text: { segments: [{ text }] },
});
const first = { messageKey: 'guide.harmony', variant: '1' };
const second = { messageKey: 'guide.harmony', variant: '2' };
const three = [
  candidate('guide.harmony', '1'),
  candidate('guide.harmony', '2'),
  candidate('guide.gongmang', '1'),
];

test('후보를 순서대로 돌고 끝에서 처음으로 돌아옵니다', () => {
  const opened = openGuide(three, null);
  const second = swapGuide(opened);
  const third = swapGuide(second);
  expect([opened, second, third, swapGuide(third)].map(({ index }) => index)).toEqual([0, 1, 2, 0]);
});

test('초안의 질문이 후보에 있으면 그 질문이고, 없으면 첫 후보입니다', () => {
  expect(openGuide(three, second).index).toBe(1);
  expect(openGuide(three, { messageKey: 'guide.gone', variant: '1' }).index).toBe(0);
});

test('빈 문장인 후보는 뺍니다(A47)', () => {
  expect(openGuide([candidate('guide.none', '1', ' '), ...three], null).candidates).toEqual(three);
});

test('후보가 하나거나 질문을 뗐으면 바꿀 수 없습니다', () => {
  expect(canSwapGuide(openGuide(three, null))).toBe(true);
  expect(canSwapGuide(openGuide(three.slice(0, 1), null))).toBe(false);
  expect(canSwapGuide(openGuide(three, 'detached'))).toBe(false);
});

test('떼면 고른 질문 대신 뗐다는 것만 보내고 남깁니다(D116)', () => {
  const guide = detachGuide(openGuide(three, second));
  expect(guideInputOf(guide)).toEqual({ withoutGuideQuestion: true });
  expect(guideDraftOf(guide)).toBe('detached');
});

test('다시 붙이면 그날 기본 질문이고, 바꾸는 순서도 처음부터입니다', () => {
  const guide = attachGuide(detachGuide(openGuide(three, second)));
  expect(guideInputOf(guide)).toEqual({ withoutGuideQuestion: false, guideQuestion: first });
  expect(guideDraftOf(swapGuide(guide))).toEqual(second);
});

test('후보를 받지 못했으면 질문을 보내지 않지만, 초안의 질문은 지킵니다', () => {
  const guide = openGuide([], second);
  expect(guideInputOf(guide)).toEqual({ withoutGuideQuestion: false });
  expect(guideDraftOf(guide)).toEqual(second);
});
