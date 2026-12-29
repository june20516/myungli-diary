/** 문장부호와, 바로 뒤에 붙은 닫는 따옴표와 괄호까지. 숫자 사이의 `.`은 소수점이라 문장 끝이 아닙니다. */
const SENTENCE_END = /(?:(?<!\d)\.|\.(?!\d)|[!?。！？])[”’"'」』）)\]〕】》〉]*/;

/** 글의 첫 문장. 문장부호가 없으면 글 전체입니다. */
export function firstSentence(text: string): string {
  const trimmed = text.trim();
  const end = SENTENCE_END.exec(trimmed);
  return end ? trimmed.slice(0, end.index + end[0].length) : trimmed;
}
