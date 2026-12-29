/** DTCG 2025.10 토큰 JSON을 읽어 참조를 풉니다. 형식은 `docs/identity/design/tokens/README.md`입니다. */

/** 토큰 입력이 규약을 어겼을 때 던집니다. */
export class TokenError extends Error {
  override name = 'TokenError';
}

/** design이 `$extensions`에 쓰는 역도메인 키. */
const DESIGN_EXTENSION_KEY = 'io.github.june20516.myungli-diary';

type JsonObject = Record<string, unknown>;

/** 토큰 파일 하나의 내용. */
export type TokenFile = JsonObject;

/** 참조가 모두 풀린 토큰 하나. */
export interface ResolvedToken {
  /** 점으로 이은 전체 경로. 예: `color.bg.base` */
  name: string;
  /** `$type`. 예: `color`, `dimension`, `typography` */
  type: string;
  /** 참조를 푼 `$value`. */
  value: unknown;
  description?: string;
  /** design 확장 값. 없으면 빈 객체. */
  extensions: JsonObject;
}

export type ResolvedTheme = ReadonlyMap<string, ResolvedToken>;

export function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 테마 하나를 이루는 토큰 파일들(primitive, 색 모드, 글자 언어)을 합쳐 참조를 풉니다.
 * 파일끼리 이름이 겹치거나, 참조 대상이 없거나, 참조가 순환하면 `TokenError`입니다.
 */
export function resolveTheme(files: readonly TokenFile[]): ResolvedTheme {
  const raw = new Map<string, JsonObject>();
  for (const file of files) collect(file, '', raw);

  const resolved = new Map<string, ResolvedToken>();
  const resolveToken = (name: string, stack: readonly string[]): ResolvedToken => {
    if (stack.includes(name)) throw new TokenError(`순환 참조: ${[...stack, name].join(' -> ')}`);
    const done = resolved.get(name);
    if (done) return done;

    const node = raw.get(name);
    if (!node) throw new TokenError(`참조 대상 '${name}'이 없습니다 (${stack.at(-1) ?? ''}).`);
    if (typeof node.$type !== 'string') throw new TokenError(`'${name}'에 $type이 없습니다.`);

    const token: ResolvedToken = {
      name,
      type: node.$type,
      value: resolveValue(node.$value, (target) => resolveToken(target, [...stack, name]).value),
      ...(typeof node.$description === 'string' && { description: node.$description }),
      extensions: designExtensions(node.$extensions),
    };
    resolved.set(name, token);
    return token;
  };

  // 참조를 먼저 풀면 순서가 바뀌므로, 파일에 적힌 순서로 다시 담습니다.
  return new Map([...raw.keys()].map((name) => [name, resolveToken(name, [])]));
}

function collect(group: JsonObject, prefix: string, out: Map<string, JsonObject>): void {
  for (const [key, node] of Object.entries(group)) {
    if (key.startsWith('$')) continue;
    const name = `${prefix}${key}`;
    if (!isObject(node)) throw new TokenError(`'${name}'이 객체가 아닙니다.`);
    if (!('$value' in node)) {
      collect(node, `${name}.`, out);
    } else if (out.has(name)) {
      throw new TokenError(`토큰 '${name}'이 여러 파일에 정의돼 있습니다.`);
    } else {
      out.set(name, node);
    }
  }
}

function resolveValue(value: unknown, valueOf: (name: string) => unknown): unknown {
  if (typeof value === 'string') {
    const target = /^\{([^{}]+)\}$/.exec(value)?.[1];
    return target === undefined ? value : valueOf(target);
  }
  if (Array.isArray(value)) return value.map((item) => resolveValue(item, valueOf));
  if (isObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, resolveValue(item, valueOf)]),
    );
  }
  return value;
}

function designExtensions(extensions: unknown): JsonObject {
  const own = isObject(extensions) ? extensions[DESIGN_EXTENSION_KEY] : undefined;
  return isObject(own) ? own : {};
}

/** 색 토큰 값. 기준값은 hex이고, 알파는 따로 옵니다. */
export interface DtcgColor {
  /** 소문자 `#rrggbb`. */
  hex: string;
  /** 0~1. 투명도가 없으면 1. */
  alpha: number;
}

export function parseColor(value: unknown): DtcgColor {
  if (!isObject(value)) throw new TokenError(`색 값이 객체가 아닙니다: ${JSON.stringify(value)}`);
  const { hex, alpha = 1 } = value;
  if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) {
    throw new TokenError(`색의 hex가 #rrggbb 형식이 아닙니다: ${JSON.stringify(hex)}`);
  }
  if (typeof alpha !== 'number' || alpha < 0 || alpha > 1) {
    throw new TokenError(`alpha는 0~1이어야 합니다: ${JSON.stringify(alpha)}`);
  }
  return { hex: hex.toLowerCase(), alpha };
}

/** `{"value": 16, "unit": "px"}` → 16 */
export const parseDimension = (value: unknown): number => parseUnitValue(value, 'px');

/** `{"value": 320, "unit": "ms"}` → 320 */
export const parseDurationMs = (value: unknown): number => parseUnitValue(value, 'ms');

function parseUnitValue(value: unknown, unit: string): number {
  if (!isObject(value) || value.unit !== unit || typeof value.value !== 'number') {
    throw new TokenError(`'${unit}' 단위 값이 아닙니다: ${JSON.stringify(value)}`);
  }
  return value.value;
}
