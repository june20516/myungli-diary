import { describe, expect, test } from "vitest";
import { seoulLocalToUtc, seoulOffsetMinutes } from "../src/index.ts";

const utc = (iso: string): number => Date.parse(iso);

describe("서울 오프셋", () => {
  test.each([
    ["1911-12-31T15:29Z", 510],
    ["1911-12-31T15:30Z", 540],
    ["1954-03-20T14:59Z", 540],
    ["1954-03-20T15:00Z", 510],
    ["1955-05-04T15:30Z", 570],
    ["1961-08-09T15:29Z", 510],
    ["1961-08-09T15:30Z", 540],
    ["1987-05-09T17:00Z", 600],
    ["1987-10-10T16:59Z", 600],
    ["1987-10-10T17:00Z", 540],
    ["2026-12-01T00:00Z", 540],
  ])("%s → %i분", (at, offset) => {
    expect(seoulOffsetMinutes(utc(at))).toBe(offset);
  });
});

describe("벽시계 해석", () => {
  test("평소 시각", () => {
    expect(seoulLocalToUtc(1998, 5, 4, 20, 6)).toEqual({ utcMs: utc("1998-05-04T11:06Z"), notice: null });
  });

  test("서머타임 시작에 건너뛴 시각은 뒤로 밀림", () => {
    // 1987-05-10 02:00 → 03:00. 02:30은 UTC+9로 읽어 03:30(UTC+10)과 같은 순간
    expect(seoulLocalToUtc(1987, 5, 10, 2, 30)).toEqual({
      utcMs: utc("1987-05-09T17:30Z"),
      notice: "NONEXISTENT_LOCAL_TIME",
    });
  });

  test("서머타임 끝에 두 번 있는 시각은 앞(서머타임 쪽)", () => {
    expect(seoulLocalToUtc(1987, 10, 11, 2, 30)).toEqual({
      utcMs: utc("1987-10-10T16:30Z"),
      notice: "AMBIGUOUS_LOCAL_TIME",
    });
  });

  test("1955년 UTC+9:30 서머타임 시작의 빈 시각", () => {
    // 1955-05-05 00:00(UTC+8:30) → 01:00(UTC+9:30). 00:30은 UTC+8:30으로 읽음
    expect(seoulLocalToUtc(1955, 5, 5, 0, 30)).toEqual({
      utcMs: utc("1955-05-04T16:00Z"),
      notice: "NONEXISTENT_LOCAL_TIME",
    });
  });

  test("1954-03-21 UTC+9 → UTC+8:30 전환에 두 번 있는 시각", () => {
    // 1954-03-21 00:00(UTC+9) → 1954-03-20 23:30(UTC+8:30). 23:40은 두 번
    expect(seoulLocalToUtc(1954, 3, 20, 23, 40)).toEqual({
      utcMs: utc("1954-03-20T14:40Z"),
      notice: "AMBIGUOUS_LOCAL_TIME",
    });
  });
});

describe("오프셋 표와 tzdata", () => {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  });
  function tzdataOffsetMinutes(utcMs: number): number {
    const parts = Object.fromEntries(formatter.formatToParts(utcMs).map((part) => [part.type, Number(part.value)]));
    const wall = Date.UTC(parts.year ?? 0, (parts.month ?? 1) - 1, parts.day ?? 1, parts.hour ?? 0, parts.minute ?? 0);
    return Math.round((wall - Math.floor(utcMs / 60_000) * 60_000) / 60_000);
  }

  test("1912~2050년 6시간마다 같음", () => {
    const mismatches: string[] = [];
    for (let at = utc("1912-01-01T00:00Z"); at < utc("2051-01-01T00:00Z"); at += 6 * 3_600_000) {
      if (seoulOffsetMinutes(at) !== tzdataOffsetMinutes(at)) mismatches.push(new Date(at).toISOString());
    }
    expect(mismatches).toEqual([]);
  });
});
