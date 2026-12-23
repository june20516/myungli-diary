import * as ts from 'typescript';

export const COVER_KINDS = ['exits', 'states', 'decisions'] as const;
export type CoverKind = (typeof COVER_KINDS)[number];

/** 흐름이 덮는 IA 경로(`launch>welcome`), 화면 상태(`launch:offline`), 결정(`D50`). */
export type Covers = Partial<Record<CoverKind, readonly string[]>>;

export interface CoverDeclaration extends Covers {
  /** 선언한 자리(`파일:줄`). */
  readonly origin: string;
}

/** 선언이 잘못됐거나 IA와 결정 로그에 없는 값을 가리킵니다. */
export class CoverageError extends Error {
  override readonly name = 'CoverageError';
}

/** Jest 흐름에서 `covers({ exits: ['launch>welcome'] })`를 읽습니다. 값은 문자열 리터럴만 됩니다. */
export function declarationsInTest(source: string, file: string): CoverDeclaration[] {
  const parsed = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declarations: CoverDeclaration[] = [];
  const visit = (node: ts.Node): void => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'covers'
    ) {
      const line = parsed.getLineAndCharacterOfPosition(node.getStart()).line + 1;
      const origin = `${file}:${String(line)}`;
      declarations.push({ origin, ...coversOf(literalOf(node.arguments[0], origin), origin) });
    }
    ts.forEachChild(node, visit);
  };
  visit(parsed);
  return declarations;
}

/** Maestro 흐름에서 `# covers: {"exits": ["launch>welcome"]}` 줄을 읽습니다. */
export const declarationsInFlow = (source: string, file: string): CoverDeclaration[] =>
  source.split('\n').flatMap((line, index) => {
    const json = /^#\s*covers:(.*)$/.exec(line)?.[1];
    if (json === undefined) return [];
    const origin = `${file}:${String(index + 1)}`;
    try {
      return [{ origin, ...coversOf(JSON.parse(json), origin) }];
    } catch (error) {
      if (error instanceof SyntaxError) throw new CoverageError(`${origin}: JSON이 아닙니다`);
      throw error;
    }
  });

function literalOf(node: ts.Node | undefined, origin: string): unknown {
  if (node && ts.isStringLiteral(node)) return node.text;
  if (node && ts.isArrayLiteralExpression(node)) {
    return node.elements.map((element) => literalOf(element, origin));
  }
  if (node && ts.isObjectLiteralExpression(node)) {
    return Object.fromEntries(
      node.properties.map((property) => {
        if (!ts.isPropertyAssignment(property)) throw notLiteral(origin);
        return [property.name.getText(), literalOf(property.initializer, origin)];
      }),
    );
  }
  throw notLiteral(origin);
}

const notLiteral = (origin: string) =>
  new CoverageError(`${origin}: 문자열 리터럴만 쓸 수 있습니다(변수, 보간 금지)`);

function coversOf(value: unknown, origin: string): Covers {
  const isCovers =
    typeof value === 'object' &&
    value !== null &&
    Object.entries(value).every(
      ([kind, items]) =>
        COVER_KINDS.some((known) => known === kind) &&
        Array.isArray(items) &&
        items.every((item) => typeof item === 'string'),
    );
  if (!isCovers) throw new CoverageError(`${origin}: ${COVER_KINDS.join(', ')} 목록만 받습니다`);
  return value;
}
