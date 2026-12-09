// 문장 검토 도구 요청 저장소(#1622): artifact DB가 있으면 DB, 없으면 이 브라우저.
import { describe, expect, it } from "vitest";
import type { ReviewItem } from "../src/review/export.ts";
import { chooseStore, dbStore, localStore, REVIEW_COLLECTION, toStoredItem, type ReviewDb } from "../src/review/store.ts";

const ITEM: ReviewItem = {
  testId: "new-year-resolution-v2",
  key: "results[body-crew].name",
  state: "result-mine-birth",
  resultId: "body-crew",
  original: "10km 완주",
  kind: "edit",
  text: "첫 10km 완주",
  memo: "",
};

function memoryStorage(initial: Record<string, string> = {}): Pick<Storage, "getItem" | "setItem"> & { readonly values: Record<string, string> } {
  const values = { ...initial };
  return { values, getItem: (key) => values[key] ?? null, setItem: (key, value) => void (values[key] = value) };
}

/** artifact DB 흉내: 컬렉션 하나, where ==만. */
function memoryDb(): ReviewDb & { readonly docs: Map<string, Record<string, unknown>>; readonly paths: string[] } {
  const docs = new Map<string, Record<string, unknown>>();
  const paths: string[] = [];
  let next = 0;
  const query = (filters: readonly [string, unknown][]) => ({
    where: (field: string, _op: string, value: unknown) => query([...filters, [field, value]]),
    get: () =>
      Promise.resolve({
        docs: [...docs.entries()]
          .filter(([, body]) => filters.every(([field, value]) => body[field] === value))
          .map(([id, body]) => ({ id, data: () => body })),
      }),
  });
  return {
    docs,
    paths,
    collection(path) {
      paths.push(path);
      return {
        ...query([]),
        doc(id = `d${(next += 1)}`) {
          return {
            id,
            set: (data) => Promise.resolve(void docs.set(id, data)),
            delete: () => Promise.resolve(void docs.delete(id)),
          };
        },
      };
    },
  };
}

describe("toStoredItem", () => {
  it("예전 localStorage 항목(id, 시각, 상태 없음)은 채워 읽음", () => {
    expect(toStoredItem(ITEM, "local-0")).toEqual({ ...ITEM, id: "local-0", createdAt: "", status: "open" });
  });

  it("모양이 다르면 null", () => {
    expect(toStoredItem(null, "x")).toBeNull();
    expect(toStoredItem({ ...ITEM, kind: "other" }, "x")).toBeNull();
    expect(toStoredItem({ ...ITEM, resultId: 3 }, "x")).toBeNull();
  });

  it("처리 상태는 open, done만, 다르면 open", () => {
    expect(toStoredItem({ ...ITEM, status: "done" }, "x")?.status).toBe("done");
    expect(toStoredItem({ ...ITEM, status: "later" }, "x")?.status).toBe("open");
  });
});

describe("localStore", () => {
  it("넣고 읽고 빼기, 예전 키 그대로", async () => {
    const storage = memoryStorage({ "myungli-review:new-year-resolution-v2": JSON.stringify([ITEM]) });
    const store = localStore("new-year-resolution-v2", storage);
    expect(store.where).toBe("local");
    const added = await store.add({ ...ITEM, key: "ui.title" });
    expect(added.status).toBe("open");
    expect(added.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    const listed = await store.list();
    expect(listed.map((item) => item.key)).toEqual([ITEM.key, "ui.title"]);
    await store.remove(listed[0]?.id ?? "");
    expect((await store.list()).map((item) => item.key)).toEqual(["ui.title"]);
  });

  it("깨진 저장값은 빈 목록", async () => {
    expect(await localStore("t", memoryStorage({ "myungli-review:t": "{" })).list()).toEqual([]);
  });
});

describe("dbStore", () => {
  it("요청 하나가 문서 하나, 이 테스트만 작성 순서대로 읽음", async () => {
    const db = memoryDb();
    const store = dbStore("new-year-resolution-v2", db);
    expect(store.where).toBe("db");
    const first = await store.add(ITEM);
    await store.add({ ...ITEM, testId: "new-year-hobby-v2" });
    const second = await store.add({ ...ITEM, key: "ui.title" });
    expect(db.paths.every((path) => path === REVIEW_COLLECTION)).toBe(true);
    expect(db.docs.get(first.id)).toEqual({ ...ITEM, createdAt: first.createdAt, status: "open" });
    expect((await store.list()).map((item) => item.id)).toEqual([first.id, second.id]);
    await store.remove(first.id);
    expect((await store.list()).map((item) => item.id)).toEqual([second.id]);
  });
});

describe("chooseStore", () => {
  it("artifact 런타임이 없으면 이 브라우저", async () => {
    expect((await chooseStore("t", {}, memoryStorage())).where).toBe("local");
  });

  it("db가 null이거나 실패하면 이 브라우저", async () => {
    expect((await chooseStore("t", { claude: { use: () => Promise.resolve(null) } }, memoryStorage())).where).toBe("local");
    expect((await chooseStore("t", { claude: { use: () => Promise.reject(new Error("x")) } }, memoryStorage())).where).toBe("local");
  });

  it("db가 있으면 DB", async () => {
    expect((await chooseStore("t", { claude: { use: (name: string) => Promise.resolve(name === "db" ? memoryDb() : null) } }, memoryStorage())).where).toBe("db");
  });

  it("db 답이 없으면 기다린 뒤 이 브라우저", async () => {
    const never = { claude: { use: () => new Promise(() => undefined) } };
    expect((await chooseStore("t", never, memoryStorage(), 20)).where).toBe("local");
  });
});
