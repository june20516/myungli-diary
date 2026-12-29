import type { components } from '@/core/api/gen/schema';
import { isBlankText } from '@/core/api/rendered-text';

type Schemas = components['schemas'];
type SlotText = Schemas['SlotText'];
type GuideChoice = Schemas['GuideChoice'];

/** 초안에 남기는 질문. 고른 질문(A115)이거나, 질문을 뗐으면 `detached`입니다(D116). */
export type GuideDraft = GuideChoice | 'detached' | null;

/** 새 일기의 오늘의 질문. */
export interface DiaryGuide {
  /** 그날의 후보. server의 순서이고, 받지 못했거나 질문이 없는 날은 비어 있습니다. */
  readonly candidates: readonly SlotText[];
  readonly index: number;
  readonly isDetached: boolean;
  /** 후보를 받지 못한 동안 지키는 초안의 질문. 보내지는 않고, 다음에 열 때 되살립니다. */
  readonly kept: GuideChoice | null;
}

/** 초안의 질문으로 시작합니다. 그 질문이 후보에 없으면 첫 후보입니다. */
export function openGuide(received: readonly SlotText[], draft: GuideDraft): DiaryGuide {
  const candidates = received.filter(({ text }) => !isBlankText(text));
  const chosen = draft === 'detached' ? null : draft;
  return {
    candidates,
    index: Math.max(
      0,
      candidates.findIndex((candidate) => isSameChoice(candidate, chosen)),
    ),
    isDetached: draft === 'detached',
    kept: candidates.length > 0 ? null : chosen,
  };
}

/** 다음 후보로 바꿉니다. 끝에서는 처음으로 돌아갑니다. */
export const swapGuide = (guide: DiaryGuide): DiaryGuide => ({
  ...guide,
  index: (guide.index + 1) % guide.candidates.length,
});

export const detachGuide = (guide: DiaryGuide): DiaryGuide => ({ ...guide, isDetached: true });

/** 그날 기본 질문(첫 후보)을 다시 붙입니다. 바꾸는 순서도 처음부터입니다. */
export const attachGuide = (guide: DiaryGuide): DiaryGuide => ({
  ...guide,
  isDetached: false,
  index: 0,
});

/** 후보가 둘 이상이고 질문이 붙어 있어 바꿀 수 있는지. */
export const canSwapGuide = ({ candidates, isDetached }: DiaryGuide): boolean =>
  !isDetached && candidates.length >= 2;

/** 초안에 남길 질문. */
export function guideDraftOf({ candidates, index, isDetached, kept }: DiaryGuide): GuideDraft {
  if (isDetached) return 'detached';
  const chosen = candidates[index];
  return chosen ? choiceOf(chosen) : kept;
}

/** 새 일기를 저장할 때 보내는 질문. 후보를 받지 못했으면 뺍니다. */
export function guideInputOf({
  candidates,
  index,
  isDetached,
}: DiaryGuide): Pick<Schemas['DiaryInput'], 'guideQuestion' | 'withoutGuideQuestion'> {
  if (isDetached) return { withoutGuideQuestion: true };
  const chosen = candidates[index];
  return { withoutGuideQuestion: false, ...(chosen && { guideQuestion: choiceOf(chosen) }) };
}

const choiceOf = ({ messageKey, variant }: SlotText): GuideChoice => ({ messageKey, variant });

const isSameChoice = (candidate: SlotText, choice: GuideChoice | null): boolean =>
  candidate.messageKey === choice?.messageKey && candidate.variant === choice.variant;
