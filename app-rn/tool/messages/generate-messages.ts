import { type Choice, type MessagePart, parseMessage } from './parse-message';

export const MESSAGES_HEADER = '// 생성 코드: npm run gen:messages. 손으로 고치지 않습니다.';

/** ARB 파일 내용. 메시지 키의 값은 문구이고, `@키`의 값은 설명과 매개변수입니다. */
export type Arb = Record<string, unknown>;

interface MessageMeta {
  description?: string;
  placeholders?: Record<string, { type: string }>;
}

interface Message {
  key: string;
  description: string | undefined;
  /** 매개변수 이름 → TypeScript 타입 */
  parameters: Map<string, string>;
}

const LANGUAGES_WITH_ONE = new Set(['en']);

/** 메시지 키는 `@`로 시작하지 않습니다. `@키`는 설명이고 `@@…`는 파일 속성입니다. */
const messageKeys = (arb: Arb) => Object.keys(arb).filter((key) => !key.startsWith('@'));

function readMessages(template: Arb): Message[] {
  return messageKeys(template).map((key) => {
    const { description, placeholders = {} } = (template[`@${key}`] ?? {}) as MessageMeta;
    return {
      key,
      description,
      parameters: new Map(
        Object.entries(placeholders).map(([name, { type }]) => [
          name,
          parameterType(key, name, type),
        ]),
      ),
    };
  });
}

function parameterType(key: string, name: string, arbType: string): string {
  // writing은 조사를 고르는 인자 이름을 `<원래 이름>Josa`로 짓습니다(D84).
  if (name.endsWith('Josa')) return 'JosaClass';
  if (arbType === 'String') return 'string';
  if (arbType === 'int') return 'number';
  throw new Error(`${key}: 매개변수 ${name}의 타입 ${arbType}을 모릅니다`);
}

/** 문구 목록의 타입. 매개변수와 설명은 기준 언어(ko)에만 있습니다. */
export function generateMessagesType(template: Arb): string {
  const fields = readMessages(template).map(({ key, description, parameters }) => {
    const comment =
      description === undefined ? '' : `/** ${description.replaceAll('\n', ' ')} */\n`;
    const types = [...parameters].map(([name, type]) => `${name}: ${type}`).join('; ');
    return `${comment}readonly ${key}: ${types === '' ? 'string' : `(values: { ${types} }) => string`};`;
  });
  const usesJosa = fields.some((field) => field.includes('JosaClass'));
  return [
    MESSAGES_HEADER,
    usesJosa ? "import type { JosaClass } from '../josa-class';\n" : '',
    '/** 화면 문구. 매개변수가 있으면 함수입니다. */',
    'export interface Messages {',
    ...fields,
    '}',
  ].join('\n');
}

/** 한 언어의 문구. 번역이 없는 키는 기준 언어 문구를 씁니다. */
export function generateLanguageSource(language: string, arb: Arb, template: Arb): string {
  const fields = readMessages(template).map(({ key, parameters }) => {
    const text = arb[key] ?? template[key];
    if (typeof text !== 'string') throw new Error(`${language} ${key}: 문구가 문자열이 아닙니다`);
    return `${key}: ${messageSource(text, { language, key, parameters })},`;
  });
  return [
    MESSAGES_HEADER,
    "import type { Messages } from './messages-type';",
    '',
    `export const ${language}: Messages = {`,
    ...fields,
    '};',
  ].join('\n');
}

interface MessageContext extends Pick<Message, 'key' | 'parameters'> {
  language: string;
}

function messageSource(text: string, context: MessageContext): string {
  // 매개변수가 없어도 문법을 확인합니다.
  const parts = parseMessage(text);
  const used = [...new Set(namesIn(parts))];
  const unknown = used.filter((name) => !context.parameters.has(name));
  if (unknown.length > 0) {
    throw new Error(
      `${context.language} ${context.key}: 선언하지 않은 매개변수 ${unknown.join(', ')}`,
    );
  }
  if (context.parameters.size === 0) return JSON.stringify(text);
  // 이 언어가 쓰지 않는 매개변수는 받기만 합니다.
  const values = used.length === 0 ? '' : `{ ${used.join(', ')} }`;
  return `(${values}) => ${templateSource(parts, context)}`;
}

function namesIn(parts: readonly MessagePart[]): string[] {
  return parts.flatMap((part) => {
    if (typeof part === 'string') return [];
    if (part.kind === 'placeholder') return [part.name];
    return [part.name, ...Object.values(part.options).flatMap(namesIn)];
  });
}

function templateSource(parts: readonly MessagePart[], context: MessageContext): string {
  const body = parts.map((part) => {
    if (typeof part === 'string') return part.replace(/[\\`]|\$(?=\{)/g, '\\$&');
    if (part.kind === 'placeholder') {
      const isNumber = context.parameters.get(part.name) === 'number';
      return `\${${isNumber ? `String(${part.name})` : part.name}}`;
    }
    return `\${${choiceSource(part, context)}}`;
  });
  return `\`${body.join('')}\``;
}

/** `count === 1 ? … : …`처럼 갈래를 차례로 고르고, 맞는 것이 없으면 other입니다. */
function choiceSource(choice: Choice, context: MessageContext): string {
  const { other = [], ...named } = choice.options;
  return Object.entries(named).reduceRight(
    (otherwise, [selector, parts]) =>
      `${conditionSource(choice, selector, context)} ? ${templateSource(parts, context)} : ${otherwise}`,
    templateSource(other, context),
  );
}

function conditionSource(
  { kind, name }: Choice,
  selector: string,
  context: MessageContext,
): string {
  if (kind === 'select') return `${name} === ${JSON.stringify(selector)}`;
  // 영어의 one은 정수 1입니다. 한국어와 일본어의 복수형 갈래는 other뿐입니다(CLDR).
  if (selector === 'one' && LANGUAGES_WITH_ONE.has(context.language)) return `${name} === 1`;
  throw new Error(`${context.language} ${context.key}: 복수형 갈래 ${selector}를 모릅니다`);
}
