// 문장의 자리표시자. 브라우저 스크립트도 쓰므로 Node API를 쓰지 않습니다.

/** 자리표시자 `{name}`을 바꿉니다. 없는 자리표시자면 throw(문장 확인용). */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = values[key];
    if (value === undefined) throw new Error(`자리표시자 ${key}의 값이 없음: ${template}`);
    return String(value);
  });
}
