import type { ExplainContent, TermOrigin } from './depth-content';

import type { components } from '@/core/api/gen/schema';
import { isBlankText } from '@/core/api/rendered-text';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';
import { dailySlotText } from '@/features/today/model/daily-slots';

type RenderedText = components['schemas']['RenderedText'];
type ExplainTerm = Pick<Extract<ExplainContent, { kind: 'term' }>, 'termId' | 'origin'>;

/** 용어 풀이 시트에 보일 값. */
export interface TermExplanation {
  readonly title: string;
  readonly hanja: string | null;
  readonly meaning: RenderedText | null;
  readonly todayReason: RenderedText | null;
}

/** 사전과 연 문장의 응답에서 용어의 풀이를 찾습니다. 사전에 이름이 없는 용어면 null입니다. */
export function termExplanationOf(
  { termId, origin }: ExplainTerm,
  names: GlossaryNames,
): TermExplanation | null {
  const title = names.nameOf(termId);
  if (title === null) return null;
  return {
    title,
    hanja: names.hanjaOf(termId),
    meaning: nonBlank(names.meaningOf(termId)),
    todayReason: origin ? todayReasonOf(origin) : null,
  };
}

/** 뜻도 오늘 그런 이유도 없는 풀이인지. 근거가 있으면 시트 대신 근거를 열고(A130), 없으면 안내를 둡니다(V123). */
export const isEmptyExplanation = ({ meaning, todayReason }: TermExplanation): boolean =>
  meaning === null && todayReason === null;

const todayReasonOf = ({ slotId, subject }: TermOrigin): RenderedText | null =>
  subject.kind === 'daily' ? nonBlank(dailySlotText(subject.opened, slotId)?.todayReason) : null;

/** 빈 문장은 없는 것으로 봅니다(A139). */
const nonBlank = (text: RenderedText | null | undefined): RenderedText | null =>
  text && !isBlankText(text) ? text : null;
