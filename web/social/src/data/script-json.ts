// 페이지에 싣는 브라우저 데이터(두 테스트 공용).

/** <script type="application/json">에 싣는 JSON. 문장에 `</script>`나 `<!--`가 있어도 깨지지 않게 `<`를 바꿉니다. */
export function scriptJson(value: unknown): string {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
