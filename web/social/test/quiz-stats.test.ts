import { afterEach, describe, expect, test, vi } from "vitest";
import {
  countText,
  fetchQuizStats,
  formatCount,
  parseQuizStats,
  participationPath,
  recordParticipation,
  resetCountedForTest,
  shareText,
  statsPath,
  type QuizStats,
} from "../src/scripts/quiz-stats.ts";
import { loadNewYearHobby } from "../src/tests/new-year-hobby/load.ts";
import { loadNewYearResolution } from "../src/tests/new-year-resolution/load.ts";

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;

class MemoryStorage implements Storage {
  readonly map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

/** 쓰기도 읽기도 막힌 저장소(사생활 모드 등). */
class BlockedStorage extends MemoryStorage {
  override getItem(): string | null {
    throw new Error("blocked");
  }
  override setItem(): void {
    throw new Error("blocked");
  }
}

const COPY = { share: "이 결과는 참여자의 {n}%", rare: "이 결과는 참여자의 1% 미만" };

function stats(total: number, counts: Record<string, number>, displayThreshold = 1000): QuizStats {
  return { total, displayThreshold, results: new Map(Object.entries(counts)) };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

afterEach(() => {
  resetCountedForTest();
  vi.useRealTimers();
});

describe("응답 읽기", () => {
  test("openapi QuizStats 모양을 읽음", () => {
    const parsed = parseQuizStats({ total: 3, displayThreshold: 1000, results: [{ id: "hiking", count: 2 }, { id: "camping", count: 1 }] });
    expect(parsed?.total).toBe(3);
    expect(parsed?.displayThreshold).toBe(1000);
    expect([...(parsed?.results ?? [])]).toEqual([["hiking", 2], ["camping", 1]]);
  });

  test.each([null, "x", {}, { total: -1, displayThreshold: 0, results: [] }, { total: 1.5, displayThreshold: 0, results: [] }, { total: 1, displayThreshold: "0", results: [] }, { total: 1, displayThreshold: 0, results: [{ id: 1, count: 1 }] }, { total: 1, displayThreshold: 0, results: [{ id: "a", count: -1 }] }])(
    "모양이 다르면 null: %j",
    (value) => {
      expect(parseQuizStats(value)).toBeNull();
    },
  );
});

describe("표시 규칙(메모 3절)", () => {
  test("누적이 표시 기준 미만이면 두 숫자 모두 없음", () => {
    const below = stats(999, { a: 500, b: 499 });
    expect(countText(below, "지금까지 {n}명")).toBeNull();
    expect(shareText(below, "a", COPY)).toBeNull();
  });

  test("누적이 표시 기준과 같으면 보임", () => {
    expect(countText(stats(1000, { a: 1000 }), "지금까지 {n}명")).toBe("지금까지 1,000명");
  });

  test("기준이 0이어도 참여가 0명이면 보이지 않음", () => {
    expect(countText(stats(0, { a: 0 }, 0), "지금까지 {n}명")).toBeNull();
  });

  test("천 단위 쉼표", () => {
    expect(formatCount(999)).toBe("999");
    expect(formatCount(123456)).toBe("123,456");
    expect(formatCount(1234567)).toBe("1,234,567");
  });

  test.each([
    [125, 1000, "이 결과는 참여자의 13%"],
    [124, 1000, "이 결과는 참여자의 12%"],
    [10, 1000, "이 결과는 참여자의 1%"],
    [14, 1000, "이 결과는 참여자의 1%"],
    [996, 1000, "이 결과는 참여자의 99%"],
    [1000, 1000, "이 결과는 참여자의 100%"],
  ])("비율은 정수 %%로 반올림: %i / %i", (count, total, expected) => {
    expect(shareText(stats(total, { a: count }), "a", COPY)).toBe(expected);
  });

  test.each([0, 1, 6, 9])("1%% 미만(반올림하면 1이 되어도)은 1%% 미만 문구: %i / 1000", (count) => {
    expect(shareText(stats(1000, { a: count }), "a", COPY)).toBe(COPY.rare);
  });

  test("응답에 없는 결과면 스티커 없음", () => {
    expect(shareText(stats(1000, { a: 1000 }), "b", COPY)).toBeNull();
  });

  test("writing 원고(#1563) 틀로 두 테스트 문구를 채움", () => {
    for (const ui of [loadNewYearHobby().ui, loadNewYearResolution().ui]) {
      const shown = stats(123456, { a: 12345, b: 100 });
      expect(countText(shown, ui.statCount)).toBe("지금까지 123,456명이 참여했어요");
      expect(shareText(shown, "a", { share: ui.statShare, rare: ui.statShareRare })).toBe("이 결과는 참여자의 10%");
      expect(shareText(shown, "b", { share: ui.statShare, rare: ui.statShareRare })).toBe("이 결과는 참여자의 1% 미만");
    }
  });
});

describe("숫자 받기", () => {
  test("같은 출처 경로를 GET으로 부름", async () => {
    const fetcher = vi.fn<Fetcher>(async () => jsonResponse({ total: 1000, displayThreshold: 1000, results: [{ id: "a", count: 1000 }] }));
    const result = await fetchQuizStats("new-year-hobby", fetcher);
    expect(result?.total).toBe(1000);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0]?.[0]).toBe("/v1/quizzes/new-year-hobby/stats");
    expect(fetcher.mock.calls[0]?.[1]?.method).toBeUndefined();
  });

  test("오류 응답, 네트워크 실패, 깨진 본문이면 null", async () => {
    expect(await fetchQuizStats("q", async () => jsonResponse({ type: "x" }, 503))).toBeNull();
    expect(await fetchQuizStats("q", async () => Promise.reject(new TypeError("offline")))).toBeNull();
    expect(await fetchQuizStats("q", async () => new Response("{", { status: 200 }))).toBeNull();
  });

  test("2초 안에 오지 않으면 null", async () => {
    vi.useFakeTimers();
    const fetcher = (_input: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
      });
    const pending = fetchQuizStats("q", fetcher);
    await vi.advanceTimersByTimeAsync(2000);
    expect(await pending).toBeNull();
  });
});

describe("참여 쓰기(메모 3절)", () => {
  function recorder() {
    return vi.fn<Fetcher>(async () => new Response(null, { status: 204 }));
  }

  test("본문은 결과 id 하나, 주소는 테스트 id만", () => {
    const fetcher = recorder();
    expect(recordParticipation("new-year-resolution", "body-proof", new MemoryStorage(), fetcher)).toBe(true);
    const [path, init] = fetcher.mock.calls[0] ?? [];
    expect(path).toBe("/v1/quizzes/new-year-resolution/participations");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ resultId: "body-proof" });
  });

  test("같은 탭에서 테스트마다 한 번만(결과가 바뀌어도), 다른 테스트는 따로", () => {
    const storage = new MemoryStorage();
    const fetcher = recorder();
    expect(recordParticipation("new-year-hobby", "hiking", storage, fetcher)).toBe(true);
    resetCountedForTest(); // 새 문서(새로 고침)라도 탭 표시로 막힘
    expect(recordParticipation("new-year-hobby", "camping", storage, fetcher)).toBe(false);
    expect(recordParticipation("new-year-resolution", "body-proof", storage, fetcher)).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect([...storage.map.entries()]).toEqual([
      ["myungli-social:new-year-hobby:counted", "1"],
      ["myungli-social:new-year-resolution:counted", "1"],
    ]);
  });

  test("보내기가 실패해도 다시 보내지 않고 오류를 던지지 않음", async () => {
    const storage = new MemoryStorage();
    const fetcher = vi.fn(async () => Promise.reject(new TypeError("offline")));
    expect(recordParticipation("q", "a", storage, fetcher)).toBe(true);
    await Promise.resolve();
    expect(recordParticipation("q", "a", storage, fetcher)).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  test("저장소가 막혀도 같은 문서 안에서는 한 번", () => {
    const fetcher = recorder();
    const storage = new BlockedStorage();
    expect(recordParticipation("q", "a", storage, fetcher)).toBe(true);
    expect(recordParticipation("q", "a", storage, fetcher)).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  test("경로의 테스트 id는 주소 조각으로 감쌈", () => {
    expect(statsPath("a/b")).toBe("/v1/quizzes/a%2Fb/stats");
    expect(participationPath("a/b")).toBe("/v1/quizzes/a%2Fb/participations");
  });
});
