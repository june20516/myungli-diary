// 문장의 자리표시자와 조사. 브라우저 스크립트도 쓰므로 Node API를 쓰지 않습니다.
// 규칙은 design 시안 b1.html의 josa()와 같습니다.

const HANGUL_FIRST = 0xac00;
const HANGUL_LAST = 0xd7a3;
/** 종성 index. 0은 받침 없음, 8은 ㄹ. */
const JONG_RIEUL = 8;

/** 받침이 있을 때 형태, 없을 때 형태. */
type JosaPair = readonly [withFinal: string, withoutFinal: string];

/** 으로/로는 ㄹ 받침도 "로"를 써서 다른 짝과 규칙이 다릅니다. */
const RO_PAIR: JosaPair = ["으로", "로"];

const JOSA_PAIRS: Readonly<Record<string, JosaPair>> = {
  으로: RO_PAIR,
  로: RO_PAIR,
  을: ["을", "를"],
  를: ["을", "를"],
  이: ["이", "가"],
  가: ["이", "가"],
  은: ["은", "는"],
  는: ["은", "는"],
  과: ["과", "와"],
  와: ["과", "와"],
};

function finalConsonant(word: string): number {
  const code = word.charCodeAt(word.length - 1);
  return code >= HANGUL_FIRST && code <= HANGUL_LAST ? (code - HANGUL_FIRST) % 28 : 0;
}

/** 단어 뒤에 조사를 붙입니다. 목록 밖 조사(도, 에 등)는 그대로 붙입니다. */
function attachJosa(word: string, josa: string): string {
  const pair = JOSA_PAIRS[josa];
  if (!pair) return word + josa;
  const jong = finalConsonant(word);
  const [withFinal, withoutFinal] = pair;
  const hasFinal = pair === RO_PAIR ? jong !== 0 && jong !== JONG_RIEUL : jong !== 0;
  return word + (hasFinal ? withFinal : withoutFinal);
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
