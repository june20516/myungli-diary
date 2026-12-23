import type { components } from '../api/gen/schema';

import type { Messages } from './messages';
import type { GanjiText } from './saju-labels';

type Schemas = components['schemas'];
type Stem = Schemas['Stem'];
type Branch = Schemas['Branch'];

interface GanjiGlyph {
  readonly hanja: string;
  /** 지지는 본기의 오행입니다. */
  readonly element: Schemas['FiveElement'];
}

/** 천간의 한자와 오행(A65). 언어와 상관없는 고정 값입니다. */
export const stems: Readonly<Record<Stem, GanjiGlyph>> = {
  gap: { hanja: '甲', element: 'wood' },
  eul: { hanja: '乙', element: 'wood' },
  byeong: { hanja: '丙', element: 'fire' },
  jeong: { hanja: '丁', element: 'fire' },
  mu: { hanja: '戊', element: 'earth' },
  gi: { hanja: '己', element: 'earth' },
  gyeong: { hanja: '庚', element: 'metal' },
  sin: { hanja: '辛', element: 'metal' },
  im: { hanja: '壬', element: 'water' },
  gye: { hanja: '癸', element: 'water' },
};

/** 지지의 한자와 오행(A65). */
export const branches: Readonly<Record<Branch, GanjiGlyph>> = {
  ja: { hanja: '子', element: 'water' },
  chuk: { hanja: '丑', element: 'earth' },
  in: { hanja: '寅', element: 'wood' },
  myo: { hanja: '卯', element: 'wood' },
  jin: { hanja: '辰', element: 'earth' },
  sa: { hanja: '巳', element: 'fire' },
  o: { hanja: '午', element: 'fire' },
  mi: { hanja: '未', element: 'earth' },
  shin: { hanja: '申', element: 'metal' },
  yu: { hanja: '酉', element: 'metal' },
  sul: { hanja: '戌', element: 'earth' },
  hae: { hanja: '亥', element: 'water' },
};

/** 천간의 독음(A133). 사전의 값 이름(경금)과 다릅니다. */
export function stemReading(messages: Messages, stem: Stem): string {
  const readings: Record<Stem, string> = {
    gap: messages.stemReadingGap,
    eul: messages.stemReadingEul,
    byeong: messages.stemReadingByeong,
    jeong: messages.stemReadingJeong,
    mu: messages.stemReadingMu,
    gi: messages.stemReadingGi,
    gyeong: messages.stemReadingGyeong,
    sin: messages.stemReadingSin,
    im: messages.stemReadingIm,
    gye: messages.stemReadingGye,
  };
  return readings[stem];
}

/** 지지의 독음(A133). */
export function branchReading(messages: Messages, branch: Branch): string {
  const readings: Record<Branch, string> = {
    ja: messages.branchReadingJa,
    chuk: messages.branchReadingChuk,
    in: messages.branchReadingIn,
    myo: messages.branchReadingMyo,
    jin: messages.branchReadingJin,
    sa: messages.branchReadingSa,
    o: messages.branchReadingO,
    mi: messages.branchReadingMi,
    shin: messages.branchReadingShin,
    yu: messages.branchReadingYu,
    sul: messages.branchReadingSul,
    hae: messages.branchReadingHae,
  };
  return readings[branch];
}

/** 간지 두 글자의 독음(경신). 스크린리더가 간지를 읽는 글자입니다. */
export const pillarReading = (messages: Messages, stem: Stem, branch: Branch): string =>
  messages.ganjiReading({
    stem: stemReading(messages, stem),
    branch: branchReading(messages, branch),
  });

/**
 * 간지 두 글자(W72, A133). 화면에는 한자와 괄호 독음(`庚申(경신)`), 스크린리더에는 독음만 줍니다.
 */
export function ganjiTextOf(
  messages: Messages,
  { stem, branch }: Pick<Schemas['Pillar'], 'stem' | 'branch'>,
): GanjiText {
  const reading = pillarReading(messages, stem, branch);
  const hanja = `${stems[stem].hanja}${branches[branch].hanja}`;
  return { shown: `${hanja}${messages.ganjiReadingSuffix({ reading })}`, spoken: reading };
}
