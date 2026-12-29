import {
  appErrorFrom,
  type FieldProblem,
  OfflineError,
  ProblemError,
  UnexpectedError,
} from '@/core/api/app-error';
import { fieldProblemAt, honorificMaxLength, PROFILE_POINTERS } from '@/core/api/field-problems';

const respond = (status: number, body: string, contentType = 'application/problem+json') =>
  appErrorFrom(new Response(body, { status, headers: { 'Content-Type': contentType } }));

describe('appErrorFrom', () => {
  test('problem 본문을 읽습니다', async () => {
    const body = {
      type: 'https://api.myungli-diary.app/problems/request.inconsistent',
      title: 'Inconsistent request',
      status: 422,
      code: 'request.inconsistent',
      traceId: 't1',
      errors: [{ field: '/birth/time/value', code: 'required_by_status' }, { field: 1 }, 'x'],
    };

    const error = await respond(422, JSON.stringify(body));

    expect(error).toBeInstanceOf(ProblemError);
    expect(error).toMatchObject({
      code: 'request.inconsistent',
      status: 422,
      traceId: 't1',
      fieldErrors: [{ pointer: '/birth/time/value', code: 'required_by_status' }],
    });
  });

  test('traceId와 errors가 없어도 읽고, status는 HTTP의 것을 따릅니다', async () => {
    expect(await respond(503, '{"status":400,"code":"x"}')).toMatchObject({
      name: 'ProblemError',
      status: 503,
      traceId: '',
      fieldErrors: [],
    });
  });

  test.each(['application/problem+json; charset=utf-8', 'Application/Problem+JSON'])(
    'Content-Type의 매개변수와 대소문자를 가리지 않습니다: %s',
    async (contentType) => {
      expect(await respond(400, '{"status":400,"code":"x"}', contentType)).toBeInstanceOf(
        ProblemError,
      );
    },
  );

  test.each([
    ['JSON이 아님', 'not json', 'application/problem+json'],
    ['객체가 아님', '[1]', 'application/problem+json'],
    ['code가 없음', '{"status":400}', 'application/problem+json'],
    ['HTML', '<html>Bad Gateway</html>', 'text/html'],
    ['일반 JSON', '{"status":400,"code":"x"}', 'application/json'],
    ['json-seq', '{"status":400,"code":"x"}', 'application/problem+json-seq'],
  ])('problem 형식이 아니면 UnexpectedError입니다: %s', async (_, body, contentType) => {
    const error = await respond(400, body, contentType);

    expect(error).toBeInstanceOf(UnexpectedError);
    expect(error).toMatchObject({ status: 400 });
  });
});

describe('fieldProblemAt', () => {
  const errorWith = (...fieldErrors: FieldProblem[]) =>
    new ProblemError({ code: 'request.inconsistent', status: 422, fieldErrors, traceId: 't' });

  test('같은 위치나 그 아래의 오류가 칸에 붙습니다', () => {
    const below = { pointer: '/birth/time/value', code: 'required_by_status' };
    const exact = { pointer: '/birth/time', code: 'x' };

    expect(fieldProblemAt(errorWith(below), PROFILE_POINTERS.birthTime)).toBe(below);
    expect(fieldProblemAt(errorWith(exact), PROFILE_POINTERS.birthTime)).toBe(exact);
    expect(fieldProblemAt(errorWith(below), PROFILE_POINTERS.birthDate)).toBeUndefined();
  });

  test('이름의 앞부분만 같은 위치와 다른 종류의 오류는 붙지 않습니다', () => {
    const timezone = { pointer: '/birth/timezone', code: 'y' };

    expect(fieldProblemAt(errorWith(timezone), PROFILE_POINTERS.birthTime)).toBeUndefined();
    expect(fieldProblemAt(new OfflineError(), '/honorific')).toBeUndefined();
  });
});

test.each([
  ['ko', 10],
  ['ja', 10],
  ['en', 20],
  ['fr', 20],
])('호칭의 글자 수 상한: %s → %i', (language, expected) => {
  expect(honorificMaxLength(language)).toBe(expected);
});
