// 문장의 자리표시자와 조사. 브라우저 스크립트도 쓰므로 Node API를 쓰지 않습니다.
// 규칙은 design 시안 b1.html의 josa()와 같습니다.

const HANGUL_FIRST = 0xac00;
const HANGUL_LAST = 0xd7a3;
/** 종성 index. 0은 받침 없음, 8은 ㄹ. */
const JONG_RIEUL = 8;

interface JosaPair {
  /** 받침이 있을 때 형태. */
  readonly withFinal: string;
  /** 받침이 없을 때 형태. */
  readonly withoutFinal: string;
  /** ㄹ 받침을 받침 없음처럼 보는지. 으로/로만 그렇습니다(길로, 서울로). */
  readonly rieulIsVowel: boolean;
}

const pair = (withFinal: string, withoutFinal: string, rieulIsVowel = false): JosaPair => ({ withFinal, withoutFinal, rieulIsVowel });

const RO_PAIR = pair("으로", "로", true);
const EUL_PAIR = pair("을", "를");
const I_PAIR = pair("이", "가");
const EUN_PAIR = pair("은", "는");
const GWA_PAIR = pair("과", "와");

const JOSA_PAIRS: Readonly<Record<string, JosaPair>> = {
  으로: RO_PAIR,
  로: RO_PAIR,
  을: EUL_PAIR,
  를: EUL_PAIR,
  이: I_PAIR,
  가: I_PAIR,
  은: EUN_PAIR,
  는: EUN_PAIR,
  과: GWA_PAIR,
  와: GWA_PAIR,
};

function finalConsonant(word: string): number {
  const code = word.charCodeAt(word.length - 1);
  return code >= HANGUL_FIRST && code <= HANGUL_LAST ? (code - HANGUL_FIRST) % 28 : 0;
}

/** 단어 뒤에 조사를 붙입니다. 목록 밖 조사(도, 에 등)는 그대로 붙입니다. */
function attachJosa(word: string, josa: string): string {
  const josaPair = JOSA_PAIRS[josa];
  if (!josaPair) return word + josa;
  const jong = finalConsonant(word);
  const hasFinal = jong !== 0 && !(josaPair.rieulIsVowel && jong === JONG_RIEUL);
  return word + (hasFinal ? josaPair.withFinal : josaPair.withoutFinal);
}

/** 조사가 실제 문장에 나올 수 있는 형태(받침 있음, 없음). 목록 밖 조사는 그대로 하나. 문장 검토 도구가 채워진 문장을 원고 틀과 견줄 때 씁니다. */
export function josaForms(josa: string): readonly string[] {
  const josaPair = JOSA_PAIRS[josa];
  return josaPair ? [josaPair.withFinal, josaPair.withoutFinal] : [josa];
}

/** `{name}`과 `{name:조사}`를 바꿉니다. 값이 없는 자리표시자면 throw(문장 확인용). */
export function fillCopy(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)(?::([^}]+))?\}/g, (_, key: string, josa: string | undefined) => {
    const value = values[key];
    if (value === undefined) throw new Error(`자리표시자 ${key}의 값이 없음: ${template}`);
    return josa === undefined ? String(value) : attachJosa(String(value), josa);
  });
}

/** 원고의 빗금(/)으로 줄을 가릅니다. */
export function slashLines(text: string): string[] {
  return text.split("/");
}
