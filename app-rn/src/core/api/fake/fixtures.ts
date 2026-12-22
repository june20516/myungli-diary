import { isObject } from './fake-problem';

/** `fixtures/` 아래 파일(`member/getMe.json`)의 내용. 없으면 undefined입니다. */
export type ReadFixture = (path: string) => unknown;

/** 대역 서버의 응답. */
export interface FakeResponse {
  readonly status: number;
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: unknown;
}

export interface FixtureFile {
  readonly path: string;
  /** 부를 때마다 차례로 답할 응답. 하나 이상입니다. */
  readonly responses: readonly [FakeResponse, ...FakeResponse[]];
}

/** `lineage`의 시나리오마다 `names`를 차례로 보고, 처음 찾은 파일을 돌려줍니다. */
export function findFixture(
  read: ReadFixture,
  lineage: readonly string[],
  names: readonly string[],
): FixtureFile | undefined {
  for (const scenarioId of lineage) {
    for (const name of names) {
      const path = `${scenarioId}/${name}.json`;
      const content = read(path);
      if (content !== undefined) return { path, responses: parseFixture(content, path) };
    }
  }
  return undefined;
}

function parseFixture(content: unknown, path: string): FixtureFile['responses'] {
  if (!isObject(content) || !('sequence' in content)) return [parseResponse(content, path)];
  const { sequence, ...others } = content;
  if (!Array.isArray(sequence) || Object.keys(others).length > 0) {
    throw new Error(`${path}: sequence는 배열이고 다른 키와 함께 쓸 수 없습니다.`);
  }
  const [first, ...rest] = sequence.map((item: unknown) => parseResponse(item, path));
  if (!first) throw new Error(`${path}: sequence가 비었습니다.`);
  return [first, ...rest];
}

function parseResponse(content: unknown, path: string): FakeResponse {
  if (!isObject(content) || !Number.isInteger(content.status)) {
    throw new Error(`${path}: 정수 status가 필요합니다.`);
  }
  // 나머지 모양은 `npm run check:fixtures`가 계약과 맞춰 봅니다.
  return content as unknown as FakeResponse;
}
