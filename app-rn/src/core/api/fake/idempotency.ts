import { FakeProblem, type JsonObject } from './fake-problem';

/**
 * 같은 `Idempotency-Key`로 같은 본문이 다시 오면 처음 응답을 돌려줍니다.
 * server는 24시간 재생하므로, 그 사이 만든 것을 지워도 같은 응답입니다.
 */
export function createIdempotency<Result>() {
  const answered = new Map<string, { input: string; result: Result }>();

  return (key: string | null, input: JsonObject, create: () => Result): Result => {
    if (key === null) return create();
    const text = JSON.stringify(input);
    const previous = answered.get(key);
    if (previous) {
      if (previous.input === text) return previous.result;
      throw new FakeProblem(
        422,
        'idempotency.mismatch',
        '같은 Idempotency-Key에 다른 본문이 왔습니다.',
      );
    }
    const result = create();
    answered.set(key, { input: text, result });
    return result;
  };
}
