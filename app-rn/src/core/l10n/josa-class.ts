/**
 * 조사를 고르는 받침 종류(D84).
 * final은 받침 있음(ㄹ 아님), rieul은 ㄹ 받침, none은 받침 없음, other는 판정할 수 없음(병기형을 씀)입니다.
 */
export type JosaClass = 'final' | 'rieul' | 'none' | 'other';

/**
 * 화면에 보이는 문자열의 마지막 글자로 받침 종류를 판정합니다.
 * 숫자, 날짜, 시각은 서식을 적용한 뒤의 문자열을 넘깁니다. 예: `eventDue({ title, titleJosa: josaClass(title) })`
 *
 * 규칙과 읽기 표의 원본은 `docs/identity/writing/rules/josa.yaml`이고, 시험이 그 파일과 맞춥니다.
 */
export function josaClass(shown: string): JosaClass {
  const text = shown.normalize('NFC');
  const last = /.$/su.exec(text)?.[0];
  if (last === undefined) return 'other';
  return hangulJosaClass(last) ?? hangulJosaClass(readingOf(text, last)) ?? 'other';
}

// 한글 음절 = 0xAC00 + (초성 * 21 + 중성) * 28 + 종성. 종성 0은 받침 없음, 8은 ㄹ 받침입니다.
const HANGUL_FIRST = 0xac00;
const JONGSEONG_COUNT = 28;
const JONGSEONG_RIEUL = 8;

/** 마지막 한글 음절의 받침 종류. 한글 음절로 끝나지 않으면 undefined입니다. */
function hangulJosaClass(text: string): JosaClass | undefined {
  const last = text.at(-1);
  if (last === undefined || !/^[가-힣]$/.test(last)) return undefined;
  const jongseong = (last.charCodeAt(0) - HANGUL_FIRST) % JONGSEONG_COUNT;
  if (jongseong === 0) return 'none';
  return jongseong === JONGSEONG_RIEUL ? 'rieul' : 'final';
}

/** 마지막 글자의 한글 읽기. 읽을 수 없으면 빈 문자열입니다. */
function readingOf(text: string, last: string): string {
  const number = /[0-9]+$/.exec(text)?.[0];
  if (number !== undefined) return numberReading(number);
  // ASCII만 대문자로 바꿉니다. toUpperCase()는 ı, ſ 같은 글자도 I, S로 바꿉니다.
  const letter = /^[a-z]$/.test(last) ? last.toUpperCase() : last;
  return LETTER_READINGS[letter] ?? '';
}

/** 끝에 0이 이어지면 자릿수(만까지)를, 아니거나 전부 0이면 끝자리 숫자를 읽습니다. */
function numberReading(number: string): string {
  const zeros = /0*$/.exec(number)?.[0].length ?? 0;
  if (zeros === 0 || zeros === number.length) return DIGIT_READINGS[Number(number.at(-1))] ?? '';
  return TRAILING_ZERO_READINGS[Math.min(zeros, TRAILING_ZERO_READINGS.length) - 1] ?? '';
}

export const DIGIT_READINGS = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];

export const TRAILING_ZERO_READINGS = ['십', '백', '천', '만'];

/** 영문 대문자와 천간지지. */
export const LETTER_READINGS: Readonly<Record<string, string>> = {
  ...{ A: '에이', B: '비', C: '씨', D: '디', E: '이', F: '에프', G: '지', H: '에이치', I: '아이' },
  ...{ J: '제이', K: '케이', L: '엘', M: '엠', N: '엔', O: '오', P: '피', Q: '큐', R: '알' },
  ...{ S: '에스', T: '티', U: '유', V: '브이', W: '더블유', X: '엑스', Y: '와이', Z: '제트' },
  ...{ 甲: '갑', 乙: '을', 丙: '병', 丁: '정', 戊: '무' },
  ...{ 己: '기', 庚: '경', 辛: '신', 壬: '임', 癸: '계' },
  ...{ 子: '자', 丑: '축', 寅: '인', 卯: '묘', 辰: '진', 巳: '사' },
  ...{ 午: '오', 未: '미', 申: '신', 酉: '유', 戌: '술', 亥: '해' },
};
