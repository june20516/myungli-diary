/**
 * 서울 법정 시각과 경도 보정(core `docs/manseryeok-cases.md` 계산 기준 1, 2).
 *
 * 브라우저 tzdata와 상관없이 같은 값을 내려고 IANA tzdata `Asia/Seoul`의 1912년 이후 전환을 표로 둡니다.
 * 각 행은 [전환 순간(UTC), 그 뒤 오프셋(분)]이고, 1912-01-01 이전은 UTC+8:30입니다.
 */
const TRANSITION_ROWS: readonly (readonly [at: string, offsetMinutes: number])[] = [
  ["1911-12-31T15:30Z", 540],
  ["1948-05-31T15:00Z", 600],
  ["1948-09-12T14:00Z", 540],
  ["1949-04-02T15:00Z", 600],
  ["1949-09-10T14:00Z", 540],
  ["1950-03-31T15:00Z", 600],
  ["1950-09-09T14:00Z", 540],
  ["1951-05-05T15:00Z", 600],
  ["1951-09-08T14:00Z", 540],
  ["1954-03-20T15:00Z", 510],
  ["1955-05-04T15:30Z", 570],
  ["1955-09-08T14:30Z", 510],
  ["1956-05-19T15:30Z", 570],
  ["1956-09-29T14:30Z", 510],
  ["1957-05-04T15:30Z", 570],
  ["1957-09-21T14:30Z", 510],
  ["1958-05-03T15:30Z", 570],
  ["1958-09-20T14:30Z", 510],
  ["1959-05-02T15:30Z", 570],
  ["1959-09-19T14:30Z", 510],
  ["1960-04-30T15:30Z", 570],
  ["1960-09-17T14:30Z", 510],
  ["1961-08-09T15:30Z", 540],
  ["1987-05-09T17:00Z", 600],
  ["1987-10-10T17:00Z", 540],
  ["1988-05-07T17:00Z", 600],
  ["1988-10-08T17:00Z", 540],
];
const SEOUL_TRANSITIONS: readonly (readonly [utcMs: number, offsetMinutes: number])[] = TRANSITION_ROWS.map(
  ([at, offset]) => [Date.parse(at), offset] as const,
);

const OFFSET_BEFORE_1912 = 510;
const MINUTE_MS = 60_000;
/** 대표 경도 동경 127.5°의 보정 시각 오프셋(UTC+8:30). */
export const CORRECTED_OFFSET_MINUTES = 510;

const OFFSETS = [...new Set([OFFSET_BEFORE_1912, ...SEOUL_TRANSITIONS.map(([, offset]) => offset)])];
/** 전환 한 번에 벽시계가 움직이는 가장 큰 폭보다 넉넉한 값. */
const BEFORE_GAP_MS = 3 * 60 * MINUTE_MS;

export function seoulOffsetMinutes(utcMs: number): number {
  let offset = OFFSET_BEFORE_1912;
  for (const [at, next] of SEOUL_TRANSITIONS) {
    if (utcMs < at) break;
    offset = next;
  }
  return offset;
}

export type LocalTimeNotice = "NONEXISTENT_LOCAL_TIME" | "AMBIGUOUS_LOCAL_TIME";

export interface SeoulInstant {
  readonly utcMs: number;
  readonly notice: LocalTimeNotice | null;
}

/**
 * 서울 벽시계 시각을 절대 시각으로 바꿉니다.
 * 서머타임 시작에 건너뛴 시각은 전환 전 오프셋으로 읽어 뒤로 밀고, 끝에 두 번 있는 시각은 앞(서머타임 쪽)으로 읽습니다.
 */
export function seoulLocalToUtc(year: number, month: number, day: number, hour: number, minute: number): SeoulInstant {
  const wallMs = Date.UTC(year, month - 1, day, hour, minute);
  const candidates = OFFSETS.map((offset) => wallMs - offset * MINUTE_MS)
    .filter((utcMs) => seoulOffsetMinutes(utcMs) * MINUTE_MS === wallMs - utcMs)
    .sort((a, b) => a - b);
  const [first] = candidates;
  if (first !== undefined) {
    return { utcMs: first, notice: candidates.length > 1 ? "AMBIGUOUS_LOCAL_TIME" : null };
  }
  const offsetBefore = seoulOffsetMinutes(wallMs - BEFORE_GAP_MS - OFFSET_BEFORE_1912 * MINUTE_MS);
  return { utcMs: wallMs - offsetBefore * MINUTE_MS, notice: "NONEXISTENT_LOCAL_TIME" };
}

export interface WallTime {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
}

/** 일주와 시주를 정하는 보정 시각(UTC+8:30). */
export function correctedTime(utcMs: number): WallTime {
  const wall = new Date(utcMs + CORRECTED_OFFSET_MINUTES * MINUTE_MS);
  return {
    year: wall.getUTCFullYear(),
    month: wall.getUTCMonth() + 1,
    day: wall.getUTCDate(),
    hour: wall.getUTCHours(),
    minute: wall.getUTCMinutes(),
  };
}
