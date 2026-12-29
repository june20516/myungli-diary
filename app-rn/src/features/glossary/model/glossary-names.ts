import type { components } from '@/core/api/gen/schema';

type Glossary = components['schemas']['Glossary'];
type RenderedText = components['schemas']['RenderedText'];

/** 값 이름 사전. 이름, 뜻, 한자는 모두 여기서 찾고, 모르는 값은 null입니다. */
export class GlossaryNames {
  private readonly glossary: Pick<Glossary, 'values' | 'meanings' | 'hanja'>;

  constructor(glossary: Partial<Pick<Glossary, 'values' | 'meanings' | 'hanja'>>) {
    this.glossary = { values: {}, meanings: {}, hanja: {}, ...glossary };
  }

  /** `<범주>.<값>` 모양의 용어 id의 이름. 값에도 `.`이 들어갈 수 있어 첫 `.`에서 나눕니다. */
  nameOf(termId: string): string | null {
    const dot = termId.indexOf('.');
    if (dot <= 0) return null;
    return this.valueName(termId.slice(0, dot), termId.slice(dot + 1));
  }

  valueName(category: string, value: string): string | null {
    return ownValue(ownValue(this.glossary.values, category) ?? {}, value);
  }

  /** 용어의 뜻 문장. */
  meaningOf(termId: string): RenderedText | null {
    return ownValue(this.glossary.meanings, termId);
  }

  /** 용어의 한자 표기. */
  hanjaOf(termId: string): string | null {
    return ownValue(this.glossary.hanja, termId);
  }
}

/** `toString`처럼 객체가 물려받은 이름은 값으로 보지 않습니다. */
const ownValue = <Value>(record: Readonly<Record<string, Value>>, key: string): Value | null =>
  Object.hasOwn(record, key) ? (record[key] ?? null) : null;
