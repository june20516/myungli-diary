// 부를 이름의 규칙. server의 호칭 규칙(internal/profile/honorific, ko)과 같습니다.

export const NAME_MAX = 10;

export type NameProblem = "name-empty" | "name-too-long" | "name-invalid-char";

/** 이모지, 이모지를 만드는 보조 문자, 제어 문자, 괄호. */
const FORBIDDEN = /[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Cc}{}[\]()]|\u200d|\ufe0f|\u20e3/u;
/** "가람 님"처럼 끝에 붙인 님. 화면이 이름 뒤에 붙이므로 뗍니다. */
const SUFFIX = /(?:\s*님)+$/u;

export function normalizeName(raw: string): string {
  return raw.normalize("NFC").trim().replace(SUFFIX, "");
}

/** normalizeName을 거친 이름을 봅니다. */
export function nameProblem(name: string): NameProblem | null {
  if (FORBIDDEN.test(name)) return "name-invalid-char";
  if (name === "") return "name-empty";
  // server와 같이 코드 포인트로 셉니다.
  return [...name].length > NAME_MAX ? "name-too-long" : null;
}
