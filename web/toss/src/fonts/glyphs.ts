const SYMBOLS = "~‘’“”…×";

const range = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, index) => first + index);

/** 앱에 담는 글자: ASCII, 자주 쓰는 한글 2,350자(KS X 1001), 부호 몇 개. */
export function appGlyphs(): string {
  const ascii = String.fromCodePoint(...range(0x20, 0x7e));
  const hangul = new TextDecoder("euc-kr").decode(Uint8Array.from(range(0xb0, 0xc8).flatMap((row) => range(0xa1, 0xfe).flatMap((cell) => [row, cell]))));
  return ascii + SYMBOLS + hangul;
}
