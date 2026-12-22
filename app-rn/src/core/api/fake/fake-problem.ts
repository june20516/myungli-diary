import { type CalendarDate, parseCalendarDate } from '../../clock/calendar-date';

export type JsonObject = Readonly<Record<string, unknown>>;

/** 대역 서버가 계약의 오류 응답(problem)으로 답할 때 던집니다. */
export class FakeProblem extends Error {
  override readonly name = 'FakeProblem';

  constructor(
    readonly status: number,
    readonly code: string,
    readonly detail: string,
    /** 어긴 자리. 본문 안이면 JSON Pointer(`/date`), query면 그 이름(`from`)입니다. */
    readonly errors: readonly { readonly field: string; readonly code: string }[] = [],
  ) {
    super(`${String(status)} ${code}: ${detail}`);
  }
}

/** 400 `request.invalid`. `keyword`는 어긴 JSON Schema keyword입니다. */
export const invalid = (field: string, keyword: string, detail: string): FakeProblem =>
  new FakeProblem(400, 'request.invalid', detail, [{ field, code: keyword }]);

/** 요청 본문을 객체로 읽습니다. */
export function objectOf(body: unknown): JsonObject {
  if (!isObject(body)) {
    throw new FakeProblem(400, 'request.malformed', '본문은 JSON 객체여야 합니다.');
  }
  return body;
}

/** 본문의 필수 날짜 필드. */
export function requiredDate(input: JsonObject, name: string): CalendarDate {
  const value = input[name];
  if (value === undefined) throw invalid(`/${name}`, 'required', `${name}가 없습니다.`);
  if (typeof value !== 'string') {
    throw invalid(`/${name}`, 'type', `${name}는 문자열이어야 합니다.`);
  }
  return existingDate(`/${name}`, value);
}

/** query의 날짜 범위. 없는 쪽은 null입니다. */
export function dateRangeOf(query: URLSearchParams): {
  from: CalendarDate | null;
  to: CalendarDate | null;
} {
  const from = dateParameter(query, 'from');
  const to = dateParameter(query, 'to');
  // 거꾸로 된 범위는 계약에 전용 code가 없습니다.
  if (from !== null && to !== null && to < from) {
    throw invalid('to', 'minimum', 'to가 from보다 앞섭니다.');
  }
  return { from, to };
}

function dateParameter(query: URLSearchParams, name: string): CalendarDate | null {
  const value = query.get(name);
  return value === null ? null : existingDate(name, value);
}

function existingDate(field: string, value: string): CalendarDate {
  const date = parseCalendarDate(value);
  if (date === null) throw invalid(field, 'format', `있는 YYYY-MM-DD 날짜여야 합니다: ${value}`);
  return date;
}

export const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
