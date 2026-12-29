// 화면들이 함께 쓰는 값: 연결부, 산 것, 상품 가격, 입력하던 사주.
import { createContext, use, useCallback, useMemo, useState, type ReactNode } from "react";
import type { ReportSummary } from "../api/port.ts";
import { EMPTY_ENTRY, type BirthEntry } from "../birth/entry.ts";
import type { Person } from "../birth/types.ts";
import type { Deps } from "../purchase/flow.ts";
import { restoreOrders } from "../purchase/restore.ts";
import type { StoryMode } from "../story/mode.ts";
import type { Product } from "../toss/port.ts";

export type Loaded<T> = { readonly status: "loading" } | { readonly status: "failed" } | { readonly status: "ready"; readonly value: T };

export interface Purchases {
  readonly hasTicket: boolean;
  readonly reports: readonly ReportSummary[];
}

export interface AppState {
  readonly deps: Deps;
  readonly storyMode: StoryMode;
  readonly purchases: Loaded<Purchases>;
  /** 덜 끝난 주문을 마치고 티켓과 목록을 다시 받습니다. */
  readonly reloadPurchases: () => Promise<void>;
  readonly product: Loaded<Product>;
  readonly reloadProduct: () => Promise<void>;
  readonly entry: BirthEntry;
  readonly setEntry: (entry: BirthEntry) => void;
  /** 입력 화면을 지난 사주. 새로 연 앱에는 없습니다. */
  readonly person: Person | null;
  readonly setPerson: (person: Person | null) => void;
}

const Context = createContext<AppState | null>(null);

export function useApp(): AppState {
  const state = use(Context);
  if (state === null) throw new Error("AppStateProvider 밖에서 부름");
  return state;
}

/** 다시 받는 동안과 실패했을 때, 이미 받은 값이 있으면 그대로 둡니다. */
function useLoaded<T>(load: () => Promise<T>): readonly [Loaded<T>, () => Promise<void>] {
  const [loaded, setLoaded] = useState<Loaded<T>>({ status: "loading" });
  const reload = useCallback(async () => {
    setLoaded((before) => (before.status === "ready" ? before : { status: "loading" }));
    try {
      const value = await load();
      setLoaded({ status: "ready", value });
    } catch {
      setLoaded((before) => (before.status === "ready" ? before : { status: "failed" }));
    }
  }, [load]);
  return [loaded, reload];
}

export function AppStateProvider({ deps, productSku, storyMode, children }: { readonly deps: Deps; readonly productSku: string; readonly storyMode: StoryMode; readonly children: ReactNode }) {
  const { toss, api } = deps;
  const [entry, setEntry] = useState(EMPTY_ENTRY);
  const [person, setPerson] = useState<Person | null>(null);

  const [purchases, reloadPurchases] = useLoaded(useCallback(async (): Promise<Purchases> => {
    await restoreOrders(toss, api);
    const [tickets, reports] = await Promise.all([api.unusedTickets(), api.reports()]);
    return { hasTicket: tickets.length > 0, reports };
  }, [toss, api]));

  const [product, reloadProduct] = useLoaded(useCallback(async (): Promise<Product> => {
    // 콘솔에 다른 상품이 생겨도 이 콘텐츠의 상품만 팝니다.
    const found = (await toss.products()).find(({ sku }) => sku === productSku);
    if (found === undefined) throw new Error("신년 리포트 상품이 없음");
    return found;
  }, [toss, productSku]));

  const state = useMemo(
    () => ({ deps, storyMode, purchases, reloadPurchases, product, reloadProduct, entry, setEntry, person, setPerson }),
    [deps, storyMode, purchases, reloadPurchases, product, reloadProduct, entry, person],
  );
  return <Context value={state}>{children}</Context>;
}
