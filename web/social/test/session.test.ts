import { describe, expect, test } from "vitest";
import { resolveResultState } from "../src/scripts/result-state.ts";
import { readTabRecord, saveTabRecord, type Session } from "../src/scripts/session.ts";

class MemoryStorage implements Storage {
  private readonly map = new Map<string, string>();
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
  dump(): string[] {
    return [...this.map.values()];
  }
}

const ANSWERS = [0, 1, 2, 0, 1, 2, 0, 1, 0, 1, 0, 1, 2];
const ANY = (): boolean => true;

describe("탭 기록", () => {
  test("결과 id와 답만 남김", () => {
    const storage = new MemoryStorage();
    saveTabRecord({ resultId: "hiking", answers: ANSWERS }, storage);
    expect(readTabRecord(ANY, storage)).toEqual({ resultId: "hiking", answers: ANSWERS });
    expect(Object.keys(JSON.parse(storage.dump()[0] ?? "{}") as object).sort()).toEqual(["answers", "resultId"]);
  });

  test("답이 지금 문항과 맞지 않으면 없음으로", () => {
    const storage = new MemoryStorage();
    saveTabRecord({ resultId: "hiking", answers: ANSWERS }, storage);
    expect(readTabRecord((answers) => answers.length === 14, storage)).toBeNull();
  });

  test("망가진 기록과 막힌 저장소는 없음으로", () => {
    const storage = new MemoryStorage();
    storage.setItem("myungli-social:new-year-hobby", "{");
    expect(readTabRecord(ANY, storage)).toBeNull();
    storage.setItem("myungli-social:new-year-hobby", JSON.stringify({ resultId: "a", answers: ["x"] }));
    expect(readTabRecord(ANY, storage)).toBeNull();
    const blocked = new MemoryStorage();
    blocked.getItem = () => {
      throw new Error("blocked");
    };
    expect(readTabRecord(ANY, blocked)).toBeNull();
    expect(readTabRecord(ANY, undefined)).toBeNull();
  });
});

describe("resolveResultState", () => {
  const session: Session = { answers: ANSWERS, chart: null, resultId: "hiking" };

  test("메모리의 결과와 같으면 내 결과", () => {
    expect(resolveResultState(session, null, "hiking")).toEqual({ kind: "mine", answers: ANSWERS, chart: null, refreshed: false });
  });

  test("메모리가 비고 탭 기록이 같으면 새로 고침(사주 칸은 입력 권유)", () => {
    expect(resolveResultState(null, { resultId: "hiking", answers: ANSWERS }, "hiking")).toEqual({ kind: "mine", answers: ANSWERS, chart: null, refreshed: true });
  });

  test("다른 결과 페이지나 기록 없음은 공유로 열어 봄", () => {
    expect(resolveResultState(session, { resultId: "hiking", answers: ANSWERS }, "coding")).toEqual({ kind: "visitor" });
    expect(resolveResultState(null, null, "hiking")).toEqual({ kind: "visitor" });
    expect(resolveResultState(null, { resultId: "coding", answers: ANSWERS }, "hiking")).toEqual({ kind: "visitor" });
  });
});
