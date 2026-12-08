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
    saveTabRecord("new-year-hobby", { resultId: "hiking", answers: ANSWERS }, storage);
    expect(readTabRecord("new-year-hobby", ANY, storage)).toEqual({ resultId: "hiking", answers: ANSWERS });
    expect(Object.keys(JSON.parse(storage.dump()[0] ?? "{}") as object).sort()).toEqual(["answers", "resultId"]);
  });

  test("답이 지금 문항과 맞지 않으면 없음으로", () => {
    const storage = new MemoryStorage();
    saveTabRecord("new-year-hobby", { resultId: "hiking", answers: ANSWERS }, storage);
    expect(readTabRecord("new-year-hobby", (answers) => answers.length === 14, storage)).toBeNull();
  });

  test("테스트마다 따로 둠", () => {
    const storage = new MemoryStorage();
    saveTabRecord("new-year-resolution", { resultId: "body-proof", answers: ANSWERS }, storage);
    expect(readTabRecord("new-year-hobby", ANY, storage)).toBeNull();
    expect(readTabRecord("new-year-resolution", ANY, storage)).toEqual({ resultId: "body-proof", answers: ANSWERS });
    saveTabRecord("new-year-hobby", { resultId: "hiking", answers: ANSWERS }, storage);
    expect(readTabRecord("new-year-resolution", ANY, storage)?.resultId).toBe("body-proof");
  });

  test("망가진 기록과 막힌 저장소는 없음으로", () => {
    const storage = new MemoryStorage();
    storage.setItem("myungli-social:new-year-hobby", "{");
    expect(readTabRecord("new-year-hobby", ANY, storage)).toBeNull();
    storage.setItem("myungli-social:new-year-hobby", JSON.stringify({ resultId: "a", answers: ["x"] }));
    expect(readTabRecord("new-year-hobby", ANY, storage)).toBeNull();
    const blocked = new MemoryStorage();
    blocked.getItem = () => {
      throw new Error("blocked");
    };
    expect(readTabRecord("new-year-hobby", ANY, blocked)).toBeNull();
    expect(readTabRecord("new-year-hobby", ANY, undefined)).toBeNull();
  });
});

describe("resolveResultState", () => {
  const session: Session = { testId: "new-year-hobby", answers: ANSWERS, chart: null, resultId: "hiking" };
  const HIKING = { testId: "new-year-hobby", resultId: "hiking" };
  const CODING = { testId: "new-year-hobby", resultId: "coding" };

  test("메모리의 결과와 같으면 내 결과(공유 표시가 있어도)", () => {
    const mine = { kind: "mine", answers: ANSWERS, chart: null, refreshed: false };
    expect(resolveResultState(session, null, HIKING, false)).toEqual(mine);
    expect(resolveResultState(session, null, HIKING, true)).toEqual(mine);
  });

  test("메모리가 비고 탭 기록이 같으면 새로 고침(사주 칸은 입력 권유)", () => {
    expect(resolveResultState(null, { resultId: "hiking", answers: ANSWERS }, HIKING, true)).toEqual({ kind: "mine", answers: ANSWERS, chart: null, refreshed: true });
  });

  test("내 결과가 아니고 공유 표시가 없으면 기본(내 결과에서 넘어감, 탭을 닫았다 엶, 검색)", () => {
    expect(resolveResultState(session, { resultId: "hiking", answers: ANSWERS }, CODING, false)).toEqual({ kind: "base" });
    expect(resolveResultState(null, null, HIKING, false)).toEqual({ kind: "base" });
  });

  test("다른 테스트가 남긴 메모리 세션은 결과 id가 같아도 쓰지 않음(사주 값이 붙지 않게)", () => {
    const otherTest = { testId: "new-year-resolution", resultId: "hiking" };
    expect(resolveResultState(session, null, otherTest, false)).toEqual({ kind: "base" });
    expect(resolveResultState(session, null, otherTest, true)).toEqual({ kind: "shared" });
    expect(resolveResultState(session, { resultId: "hiking", answers: ANSWERS }, otherTest, false)).toEqual({ kind: "mine", answers: ANSWERS, chart: null, refreshed: true });
  });

  test("내 결과가 아니고 공유 표시가 있으면 친구가 보냄", () => {
    expect(resolveResultState(null, null, HIKING, true)).toEqual({ kind: "shared" });
    expect(resolveResultState(null, { resultId: "coding", answers: ANSWERS }, HIKING, true)).toEqual({ kind: "shared" });
  });
});
