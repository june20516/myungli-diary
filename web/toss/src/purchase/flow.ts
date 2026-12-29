// 결제부터 리포트 만들기까지. 돈을 낸 뒤에는 어떤 실패도 "다시 결제"로 끝나지 않습니다.
import type { ContentApi, Rejected, ReportSummary } from "../api/port.ts";
import type { Person } from "../birth/types.ts";
import type { PurchaseFailure, PurchaseResult, TossPort } from "../toss/port.ts";
import { clearDraft, readDraft, saveDraft } from "./draft.ts";
import { grantOrder } from "./grant.ts";
import { restoreOrders } from "./restore.ts";
import { isSameBirth } from "./same-birth.ts";

export type StartResult =
  | { readonly kind: "report"; readonly report: ReportSummary }
  /** server가 이름이나 사주 정보를 받지 않음. 다시 입력함. 티켓이 있으면 그대로 남음 */
  | Rejected
  | { readonly kind: "canceled" }
  /** 결제는 됐음. 다시 열거나 다시 시도하면 이어짐 */
  | { readonly kind: "resume-later" }
  /** 결제 전. 토스 앱이 오래됨 */
  | { readonly kind: "update-app" }
  /** 티켓으로 만들려 했는데 쓸 티켓이 없음. 결제하지 않았음 */
  | { readonly kind: "no-ticket" }
  | { readonly kind: "failed"; readonly reason: PurchaseFailure };

export interface Deps {
  readonly toss: TossPort;
  readonly api: ContentApi;
}

export interface StartInput extends Person {
  /** null이면 이미 산 티켓으로만 만들고, 결제하지 않습니다. */
  readonly sku: string | null;
}

const RESUME_LATER: StartResult = { kind: "resume-later" };

/** 티켓으로 리포트를 만듭니다. 쓸 수 없는 티켓이면 null입니다. */
async function createWith({ toss, api }: Deps, ticketId: string, person: Person): Promise<StartResult | null> {
  await saveDraft(toss, { person, ticketId });
  try {
    const result = await api.createReport(ticketId, person);
    switch (result.kind) {
      case "ticket-unusable":
        // 남겨 두면 같은 사주로 살 때마다 이 티켓을 다시 부릅니다.
        await clearDraft(toss);
        return null;
      case "rejected":
        await clearDraft(toss);
        return result;
      case "made":
        await clearDraft(toss);
        return { kind: "report", report: result.report };
    }
  } catch {
    return RESUME_LATER;
  }
}

/** 만들기의 답을 잃은 티켓이 있으면 같은 티켓으로 다시 부릅니다. */
async function finishLostReport(deps: Deps, person: Person): Promise<StartResult | null> {
  const draft = await readDraft(deps.toss);
  if (draft?.ticketId === undefined || !isSameBirth(draft.person.birth, person.birth)) return null;
  return createWith(deps, draft.ticketId, person);
}

async function useTicket(deps: Deps, person: Person): Promise<StartResult | null> {
  const [ticket] = await deps.api.unusedTickets();
  return ticket === undefined ? null : createWith(deps, ticket.id, person);
}

/** 결제된 뒤, 또는 결제됐을 수 있을 때. 오류를 던지지 않습니다. */
async function finishPaid(deps: Deps, person: Person): Promise<StartResult> {
  return (await useTicket(deps, person).catch(() => null)) ?? RESUME_LATER;
}

/** 토스가 결제 결과를 분명히 말하지 않았을 때, 덜 끝난 주문을 보고 정합니다. */
async function settleUnclear(deps: Deps, person: Person, reason: "not-granted" | "unknown"): Promise<StartResult> {
  const restored = await restoreOrders(deps.toss, deps.api).catch(() => null);
  const result = await useTicket(deps, person).catch(() => null);
  if (result !== null) return result;
  const paid = reason === "not-granted" || (restored !== null && restored.granted + restored.failed > 0);
  return paid ? RESUME_LATER : { kind: "failed", reason };
}

async function afterPurchase(deps: Deps, person: Person, purchased: PurchaseResult): Promise<StartResult> {
  if (purchased.ok) return finishPaid(deps, person);
  const { reason } = purchased;
  switch (reason) {
    case "canceled":
      await clearDraft(deps.toss);
      return { kind: "canceled" };
    case "unsupported-environment":
      await clearDraft(deps.toss);
      return { kind: "failed", reason };
    case "pending":
    case "store-verification":
      return { kind: "failed", reason };
    case "not-granted":
    case "unknown":
      return settleUnclear(deps, person, reason);
  }
}

async function start(deps: Deps, { sku, ...person }: StartInput): Promise<StartResult> {
  const { toss, api } = deps;
  const restored = await restoreOrders(toss, api);
  const already = (await finishLostReport(deps, person)) ?? (await useTicket(deps, person));
  if (already !== null) return already;
  // 돈을 낸 주문이 남아 있으면 새로 결제하지 않습니다.
  if (restored.failed > 0) return RESUME_LATER;
  if (sku === null) return { kind: "no-ticket" };
  if (!toss.canPurchase()) return { kind: "update-app" };

  const rejected = await api.check(person);
  if (rejected !== null) return rejected;

  await saveDraft(toss, { person });
  const purchased = await toss.purchase(sku, (orderId) => grantOrder(api, orderId)).catch((): PurchaseResult => ({ ok: false, reason: "unknown" }));
  return afterPurchase(deps, person, purchased);
}

export type ResumeResult =
  | StartResult
  /** 티켓은 있지만 저장된 입력이 없음. 사주를 다시 받음 */
  | { readonly kind: "needs-birth" }
  /** 덜 끝난 주문도 티켓도 없음 */
  | { readonly kind: "nothing-paid" };

/** 결제 확인 화면의 "다시 확인하기". 새로 결제하지 않습니다. 연결이 끊기면 던집니다. */
export async function resumePurchase(deps: Deps): Promise<ResumeResult> {
  const restored = await restoreOrders(deps.toss, deps.api);
  const draft = await readDraft(deps.toss);
  if (draft !== null) {
    const result = (await finishLostReport(deps, draft.person)) ?? (await useTicket(deps, draft.person));
    if (result !== null) return result;
  } else if ((await deps.api.unusedTickets()).length > 0) {
    return { kind: "needs-birth" };
  }
  return restored.failed > 0 ? RESUME_LATER : { kind: "nothing-paid" };
}

const running = new WeakMap<TossPort, Promise<StartResult>>();

/**
 * 끝나기 전에 다시 부르면 같은 Promise를 돌려줘 두 번 결제하지 않습니다.
 * 결제 전에 연결이 끊기면 던집니다. 던졌으면 결제하지 않은 것입니다.
 */
export function startReport(deps: Deps, input: StartInput): Promise<StartResult> {
  const current = running.get(deps.toss);
  if (current !== undefined) return current;
  const next = start(deps, input).finally(() => { running.delete(deps.toss); });
  running.set(deps.toss, next);
  return next;
}
