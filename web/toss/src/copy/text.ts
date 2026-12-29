// writing 원고(자리 → 경우 → 글)를 읽는 법. 앱과 e2e가 함께 씁니다.
type Manuscript = Readonly<Record<string, Readonly<Record<string, string>>>>;

/** 글이 하나인 자리는 `자리`, 여럿이면 `자리.경우`. */
export type KeyOf<T> = {
  [Slot in keyof T & string]: { [Case in keyof T[Slot] & string]: Case extends "text" ? Slot : `${Slot}.${Case}` }[keyof T[Slot] & string];
}[keyof T & string];

export type Values = Readonly<Record<string, string | number>>;

/** `{name}` 같은 자리를 values로 채워 주는 함수를 만듭니다. */
export function createText<T extends Manuscript>(manuscript: T): (key: KeyOf<T>, values?: Values) => string {
  const texts = new Map(Object.entries(manuscript).flatMap(([slot, cases]) =>
    Object.entries(cases).map(([name, text]) => [name === "text" ? slot : `${slot}.${name}`, text] as const)));
  return (key, values = {}) => {
    const text = texts.get(key);
    if (text === undefined) throw new Error(`문구 ${key}가 없음`);
    return text.replace(/\{(\w+)\}/g, (_, name: string) => {
      const value = values[name];
      if (value === undefined) throw new Error(`문구 ${key}의 {${name}}이 비었음`);
      return String(value);
    });
  };
}
