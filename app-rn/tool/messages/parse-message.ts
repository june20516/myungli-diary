/** 풀어낸 문구의 조각. 문자열은 글자 그대로입니다. */
export type MessagePart = string | Placeholder | Choice;

export interface Placeholder {
  kind: 'placeholder';
  name: string;
}

export interface Choice {
  kind: 'plural' | 'select';
  name: string;
  options: Record<string, MessagePart[]>;
}

/**
 * ARB 문구를 풉니다. `{이름}`, `{이름, plural, …}`, `{이름, select, …}`만 받고 다른 ICU 문법이면 실패합니다.
 * 작은따옴표는 이스케이프가 아니라 글자입니다(Flutter gen-l10n의 기본값과 같음, AQ7-R4).
 */
export function parseMessage(source: string): MessagePart[] {
  const reader = new Reader(source);
  const parts = reader.readParts();
  if (!reader.isAtEnd) throw reader.error('짝이 없는 }가 있습니다');
  return parts;
}

class Reader {
  private position = 0;

  constructor(private readonly source: string) {}

  get isAtEnd(): boolean {
    return this.position === this.source.length;
  }

  error(reason: string): Error {
    return new Error(`문구를 풀 수 없습니다(${reason}): ${this.source}`);
  }

  /** 문구의 끝이나, 감싼 갈래를 닫는 `}` 앞까지 읽습니다. */
  readParts(): MessagePart[] {
    const parts: MessagePart[] = [];
    while (!this.isAtEnd && !this.isNext('}')) {
      parts.push(this.isNext('{') ? this.readArgument() : this.take(/[^{}]+/y, '글자'));
    }
    return parts;
  }

  private readArgument(): Placeholder | Choice {
    this.take(/\{\s*/y, '{');
    const name = this.take(/\w+/y, '매개변수 이름');
    if (this.isNext('}')) {
      this.take(/\}/y, '}');
      return { kind: 'placeholder', name };
    }
    const kind = this.take(/\s*,\s*(plural|select)\s*,\s*/y, 'plural이나 select').includes('plural')
      ? 'plural'
      : 'select';
    const options = this.readOptions();
    this.take(/\}/y, '}');
    if (!options.other) throw this.error('other 갈래가 없습니다');
    return { kind, name, options };
  }

  private readOptions(): Record<string, MessagePart[]> {
    const options: Record<string, MessagePart[]> = {};
    while (!this.isAtEnd && !this.isNext('}')) {
      const selector = this.take(/\w+/y, '갈래 이름');
      this.take(/\s*\{/y, '{');
      options[selector] = this.readParts();
      this.take(/\}\s*/y, '}');
    }
    return options;
  }

  private isNext(character: string): boolean {
    return this.source[this.position] === character;
  }

  /** 지금 자리에서 `pattern`(sticky)에 맞는 글자를 읽고 넘어갑니다. */
  private take(pattern: RegExp, expected: string): string {
    pattern.lastIndex = this.position;
    const text = pattern.exec(this.source)?.[0];
    if (text === undefined)
      throw this.error(`${String(this.position)}번째에 ${expected}가 와야 합니다`);
    this.position += text.length;
    return text;
  }
}
