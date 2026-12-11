// 문장 검토 도구의 요청 저장소(#1622, D153 ⑥ 보충). artifact로 게시한 도구는 artifact DB(`claude.use("db")`)에,
// staging과 로컬은 지금처럼 이 브라우저 localStorage에 둡니다. 요청 하나가 문서 하나입니다. 생년월일은 저장하지 않습니다.
import { REQUEST_KINDS, type ReviewItem } from "./export.ts";

/** DB 컬렉션 경로. writing과 지휘가 `db_query`로 이 경로를 읽습니다(web/docs/review-artifact.md). */
export const REVIEW_COLLECTION = "review-requests";

export const REVIEW_STATUSES = ["open", "done"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export interface StoredReviewItem extends ReviewItem {
  readonly id: string;
  /** 작성 시각(ISO 8601, UTC). localStorage에 예전 모양으로 남은 항목은 빈 글자. */
  readonly createdAt: string;
  /** 처리 상태. writing이 반영하면 `done`으로 바꿉니다. */
  readonly status: ReviewStatus;
}

export type StoreWhere = "db" | "local";

export interface ReviewStore {
  readonly where: StoreWhere;
  /** 이 테스트의 요청 전부(처리됨 포함), 작성 순서대로. */
  list(): Promise<StoredReviewItem[]>;
  add(item: ReviewItem): Promise<StoredReviewItem>;
  remove(id: string): Promise<void>;
}

/** 저장 위치의 표 이름. 작업 도구라 writing 원고가 아닙니다. */
export const STORE_WHERE_LABEL: Readonly<Record<StoreWhere, string>> = { db: "artifact DB(Claude가 읽음)", local: "이 브라우저" };

const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);

/** 저장된 값 하나를 검사해 항목으로 돌려줍니다. 모양이 다르면 null. 예전 localStorage 항목(id, 시각, 상태 없음)은 채워 읽습니다. */
export function toStoredItem(value: unknown, fallbackId: string): StoredReviewItem | null {
  if (!isRecord(value)) return null;
  const textFields = ["testId", "key", "state", "original", "text", "memo"] as const;
  if (!textFields.every((field) => typeof value[field] === "string")) return null;
  if (!(value.resultId === null || typeof value.resultId === "string")) return null;
  const kind = REQUEST_KINDS.find((candidate) => candidate === value.kind);
  if (kind === undefined) return null;
  const status = REVIEW_STATUSES.find((candidate) => candidate === value.status) ?? "open";
  return {
    testId: value.testId as string,
    key: value.key as string,
    state: value.state as string,
    resultId: value.resultId as string | null,
    original: value.original as string,
    kind,
    text: value.text as string,
    memo: value.memo as string,
    id: typeof value.id === "string" && value.id !== "" ? value.id : fallbackId,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : "",
    status,
  };
}

const byCreatedAt = (a: StoredReviewItem, b: StoredReviewItem): number => a.createdAt.localeCompare(b.createdAt);

const newId = (): string => `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** 이 브라우저에만 남는 저장소(staging, 로컬). 키는 예전 그대로라 이미 모은 요청이 이어집니다. */
export function localStore(testId: string, storage: Pick<Storage, "getItem" | "setItem">): ReviewStore {
  const key = `myungli-review:${testId}`;
  const read = (): StoredReviewItem[] => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(storage.getItem(key) ?? "[]");
    } catch {
      return [];
    }
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((value, index) => toStoredItem(value, `local-${index}`) ?? []);
  };
  const write = (items: readonly StoredReviewItem[]): void => storage.setItem(key, JSON.stringify(items));
  return {
    where: "local",
    list: () => Promise.resolve(read()),
    add(item) {
      const stored: StoredReviewItem = { ...item, id: newId(), createdAt: new Date().toISOString(), status: "open" };
      write([...read(), stored]);
      return Promise.resolve(stored);
    },
    remove(id) {
      write(read().filter((item) => item.id !== id));
      return Promise.resolve();
    },
  };
}

/** artifact DB 중 이 도구가 쓰는 부분(describe_capabilities db의 타입에서 골라 옮김). */
export interface ReviewDb {
  collection(path: string): ReviewCollection;
}
interface ReviewCollection extends ReviewQuery {
  doc(id?: string): { readonly id: string; set(data: Record<string, unknown>): Promise<void>; delete(): Promise<void> };
}
interface ReviewQuery {
  where(field: string, op: string, value: unknown): ReviewQuery;
  get(): Promise<{ readonly docs: readonly { readonly id: string; data(): Record<string, unknown> | undefined }[] }>;
}

/** artifact DB 저장소. 같은 artifact를 여는 사람과 Claude가 같은 요청을 봅니다. */
export function dbStore(testId: string, db: ReviewDb): ReviewStore {
  const collection = db.collection(REVIEW_COLLECTION);
  return {
    where: "db",
    async list() {
      const snapshot = await collection.where("testId", "==", testId).get();
      return snapshot.docs.flatMap((doc) => toStoredItem({ ...doc.data(), id: doc.id }, doc.id) ?? []).sort(byCreatedAt);
    },
    async add(item) {
      const ref = collection.doc();
      const body = { ...item, createdAt: new Date().toISOString(), status: "open" as const };
      await ref.set(body);
      return { ...body, id: ref.id };
    },
    async remove(id) {
      await collection.doc(id).delete();
    },
  };
}

/** artifact 런타임이 주는 `claude.use`. staging과 로컬 페이지에는 없습니다. */
interface ClaudeRuntime {
  use(name: string): Promise<unknown>;
}

const claudeRuntime = (scope: object): ClaudeRuntime | null => {
  const candidate: unknown = (scope as { claude?: unknown }).claude;
  return isRecord(candidate) && typeof candidate.use === "function" ? (candidate as unknown as ClaudeRuntime) : null;
};

/** DB가 응답하지 않으면 이만큼 기다린 뒤 이 브라우저 저장소로 둡니다(런타임은 null을 60초 넘게 끌 수 있음). */
export const DB_WAIT_MS = 15_000;

/**
 * 저장소를 고릅니다. artifact 런타임이 db를 주면 DB, 없거나 null이거나 기다려도 답이 없으면 localStorage.
 * `scope`는 `globalThis`(테스트에서는 흉내 낸 값).
 */
export async function chooseStore(testId: string, scope: object, storage: Pick<Storage, "getItem" | "setItem">, waitMs = DB_WAIT_MS): Promise<ReviewStore> {
  const runtime = claudeRuntime(scope);
  if (runtime === null) return localStore(testId, storage);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), waitMs);
  });
  try {
    const db = await Promise.race([runtime.use("db").catch(() => null), timeout]);
    return isRecord(db) && typeof db.collection === "function" ? dbStore(testId, db as unknown as ReviewDb) : localStore(testId, storage);
  } finally {
    clearTimeout(timer);
  }
}
