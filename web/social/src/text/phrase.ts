// 줄바꿈 구 묶음(design web/quiz/v2.md 6절, AQ6-DS2): 띄어쓰기에서만 꺾되, 붙어야 할 짝(수와 단위, 의존 명사, '대해' 같은 말,
// 보조 용언, 기호와 이모지)은 한 덩어리로 둡니다. 기준 구현은 design `tools/quiz_slots.py`의 `phrase_groups`이고 같은 예로 시험합니다.
// 화면에는 덩어리 안 띄어쓰기를 줄바꿈 없는 공백(U+00A0)으로 바꿔 넣습니다. 브라우저에서도 쓰므로 Node API를 쓰지 않습니다.

export const NO_BREAK_SPACE = " ";

/** 숫자 어절("100만", "2027", "1,000원"은 아님). */
const NUMBER = /^[0-9][0-9,.]*(?:만|천|억|조)?$/u;
/** 수 관형사. 이 어절 자체는 앞 어절에 붙지 않습니다("친구 두 명"은 "친구" / "두 명"). */
const NUMERAL_WORDS = new Set("한 두 세 네 다섯 여섯 일곱 여덟 아홉 열 스무 몇 첫".split(" "));
const TAIL = `[.,!?~…"']*`;
/** 의존 명사: 앞 어절이 관형형(끝 글자 받침 ㄹ, ㄴ)일 때만 붙습니다. */
const DEPENDENT_NOUN = new RegExp(`^(?:것|거|줄|적|때|만큼|뿐|듯|채)(?:이|가|을|를|은|는|도|에|만|예요|이에요|야|다|처럼|부터)?${TAIL}$`, "u");
/** "수"는 받침 ㄹ 뒤만(오행 "수", "수다"와 구별). */
const DEPENDENT_SU = new RegExp(`^수(?:가|도|는|를|밖에)?${TAIL}$`, "u");
/** '대해' 같은 말: 앞 어절에 늘 붙습니다. */
const POSTPOSITION_LIKE = new RegExp(`^(?:대해|대한|위해|위한|통해)(?:서|도|선)?${TAIL}$`, "u");
/** 보조 용언: 앞 어절이 연결 어미 -아/-어(받침 없는 끝 글자, 모음 ㅏ ㅓ ㅕ ㅘ ㅝ ㅐ)일 때만 붙습니다. */
const AUXILIARY = new RegExp(`^(?:줘|봐|(?:주|보|두|놓)(?:세요|요|기|자|까요|고|서|면|는|던|ㄹ)|줄|볼|둘)${TAIL}$`, "u");
/** 글자(한글, 자모, 숫자, 영문)가 없는 어절(이모지, 기호)은 앞 어절에 붙습니다. */
const WORDLESS = /^[^0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]+$/u;

const HANGUL_BASE = 0xac00;
/** 중성 번호 ㅏ ㅓ ㅕ ㅘ ㅝ ㅐ. */
const CONNECTIVE_VOWELS = new Set([0, 4, 6, 9, 14, 1]);
/** 종성 번호. */
const RIEUL = 8;
const NIEUN = 4;

/** 어절 끝 문장 부호를 뗀 마지막 한글 글자의 중성, 종성 번호. 한글이 아니면 null. */
function lastSyllable(word: string): { readonly vowel: number; readonly final: number } | null {
  const core = word.replace(/[.,!?~…"']+$/u, "");
  const last = core.at(-1);
  if (last === undefined || last < "가" || last > "힣") return null;
  const code = last.charCodeAt(0) - HANGUL_BASE;
  return { vowel: Math.floor(code / 28) % 21, final: code % 28 };
}

/** word가 바로 앞 어절에 붙는지. */
export function bindsToPrevious(previous: string, word: string): boolean {
  if (NUMERAL_WORDS.has(word)) return false;
  if (WORDLESS.test(word) || POSTPOSITION_LIKE.test(word)) return true;
  const last = lastSyllable(previous);
  if (last === null) return false;
  if (DEPENDENT_SU.test(word)) return last.final === RIEUL;
  if (DEPENDENT_NOUN.test(word)) return last.final === RIEUL || last.final === NIEUN;
  if (AUXILIARY.test(word)) return last.final === 0 && CONNECTIVE_VOWELS.has(last.vowel);
  return false;
}

/** 이 어절 뒤 어절이 이 어절에 붙는지(수). */
const bindsNext = (word: string): boolean => NUMBER.test(word) || NUMERAL_WORDS.has(word);

/** 띄어쓰기로 나눈 어절을 줄바꿈 덩어리로 묶습니다(덩어리 안은 보통 띄어쓰기로 이음). */
export function phraseGroups(text: string): string[] {
  const groups: string[] = [];
  let previous = "";
  for (const word of text.split(/\s+/u).filter(Boolean)) {
    const last = groups.length - 1;
    if (last >= 0 && (bindsNext(previous) || bindsToPrevious(previous, word))) groups[last] = `${groups[last]} ${word}`;
    else groups.push(word);
    previous = word;
  }
  return groups;
}

/**
 * 덩어리 안 띄어쓰기를 U+00A0으로 바꿉니다. 덩어리 사이 띄어쓰기와 줄바꿈 글자는 그대로이고, 이미 묶은 글에 다시 써도 같습니다.
 * 어절은 공백 글자(U+00A0 포함) 묶음으로 나누므로 이미 묶인 어절도 하나씩 봅니다.
 */
export function bindPhrases(text: string): string {
  const parts = text.split(/(\s+)/u);
  let previous: string | null = null;
  let result = "";
  for (const [index, part] of parts.entries()) {
    if (index % 2 === 1) continue;
    if (part === "") {
      result += parts[index + 1] ?? "";
      continue;
    }
    const space = parts[index - 1];
    if (previous !== null && space !== undefined && !/[\n\r]/u.test(space) && (bindsNext(previous) || bindsToPrevious(previous, part))) {
      result = `${result.slice(0, result.length - space.length)}${NO_BREAK_SPACE}`;
    }
    result += part + (parts[index + 1] ?? "");
    previous = part;
  }
  return result;
}

/** U+00A0을 보통 띄어쓰기로 되돌립니다(공유 글, 원고와 견주기). */
export const unbindPhrases = (text: string): string => text.replaceAll(NO_BREAK_SPACE, " ");

/** 원고 객체의 글마다 구 묶음을 적용한 사본(배열과 객체 모양 그대로). skipKeys 칸(파일 경로 등)은 그대로 둡니다. */
export function bindCopy<T>(value: T, skipKeys: ReadonlySet<string> = new Set()): T {
  if (typeof value === "string") return bindPhrases(value) as T;
  if (Array.isArray(value)) return value.map((item: unknown) => bindCopy(item, skipKeys)) as T;
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, skipKeys.has(key) ? item : bindCopy(item, skipKeys)])) as T;
  }
  return value;
}
