import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { ApiError } from "../api/error.ts";
import type { Person } from "../birth/types.ts";
import { birthText } from "../copy/format.ts";
import { t } from "../copy/ko.ts";
import { Banner, SupportMail } from "../parts/basics.tsx";
import { imageUrl } from "../stickers/images.ts";
import { startReport, type StartResult } from "../purchase/flow.ts";
import { useApp } from "../state/app-state.tsx";
import { readingDays, todayInKorea } from "../state/reading-days.ts";
import { useLeave } from "../state/use-leave.ts";
import { useReveal } from "../state/use-reveal.ts";
import type { BirthLocationState } from "./birth.tsx";
import type { OrderState } from "./order.tsx";

/** 결제 확인에서 결제되지 않은 것이 확인돼 돌아올 때 넘기는 값. */
export interface ConfirmLocationState {
  readonly notPaid?: boolean;
}

/** 결제 버튼을 누른 뒤나 결제 확인에서 돌아왔을 때 알게 된 것 */
type Notice = "not-paid" | "unsupported" | "offline" | "update" | null;
/** 지금 결제할 수 없는 까닭 */
type Blocked = "update" | "price.failed" | "unsupported" | null;

/** 여럿이면 먼저 풀어야 하는 것 하나 */
function blockedBy({ needsUpdate, priceFailed, unsupported }: { readonly needsUpdate: boolean; readonly priceFailed: boolean; readonly unsupported: boolean }): Blocked {
  if (needsUpdate) return "update";
  if (priceFailed) return "price.failed";
  return unsupported ? "unsupported" : null;
}

function Who({ person: { name, birth, placeLabel }, onEdit }: { readonly person: Person; readonly onEdit: () => void }) {
  return (
    <div className="sheetcard">
      <div className="top"><p className="subtitle">{name}</p><button type="button" className="text-btn" onClick={onEdit}>{t("toss-confirm.who.edit.cta")}</button></div>
      <p>{birthText(birth)}</p>
      <p>{t(`toss-confirm.who.gender.value.${birth.gender}`)}</p>
      <p>{placeLabel ?? t("toss-confirm.who.place.value")}</p>
    </div>
  );
}

const HOLDS = [["glance", "cup"], ["topics", "certificate"], ["months", "clover"], ["days", "gift"]] as const;

/** 담긴 것 넷 */
function Holds() {
  return <ul className="holds">{HOLDS.map(([item, prop]) => <li key={item}><img src={imageUrl(prop)} alt="" /><span className="name">{t(`toss-confirm.inside.item.label.${item}`)}</span></li>)}</ul>;
}

/** 풀이하는 기간과, 오늘 사면 며칠을 보는지 */
function ReadingPeriod() {
  const { kind, days } = readingDays(todayInKorea());
  return (
    <div className="sheetcard stack">
      <h2 className="subtitle">{t("toss-confirm.period.head")}</h2>
      <p>{t(`toss-confirm.period.left.body.${kind}`, { n: days })}</p>
    </div>
  );
}

export function ConfirmScreen() {
  const { deps, person, purchases, reloadPurchases, product, reloadProduct } = useApp();
  const navigate = useNavigate();
  const leave = useLeave();
  const { notPaid } = (useLocation().state as ConfirmLocationState | null) ?? {};
  const [notice, setNotice] = useState<Notice>(notPaid === true ? "not-paid" : null);
  const [paying, setPaying] = useState(false);
  const dock = useReveal(notice !== null);
  useEffect(() => { void reloadPurchases(); void reloadProduct(); }, [reloadPurchases, reloadProduct]);
  if (person === null) return <Navigate to="/" replace />;

  const hasTicket = purchases.status === "ready" && purchases.value.hasTicket;
  const price = product.status === "ready" ? product.value.displayAmount : null;
  const blocked = hasTicket ? null : blockedBy({ needsUpdate: notice === "update" || !deps.toss.canPurchase(), priceFailed: product.status === "failed", unsupported: notice === "unsupported" });
  const canPay = !hasTicket && blocked === null && price !== null;
  const reason = blocked ?? notice;
  const toOrder = (state: OrderState) => { leave(`/order/${state}`); };

  const finish = (result: StartResult) => {
    switch (result.kind) {
      case "report": leave(`/making/${result.report.number}`); return;
      case "rejected": void navigate("/birth", { state: { rejected: result.code } satisfies BirthLocationState }); return;
      case "canceled": return;
      case "resume-later": toOrder("not-granted"); return;
      case "update-app": setNotice("update"); return;
      case "no-ticket": void reloadPurchases(); return;
      case "failed": break;
    }
    if (result.reason === "unsupported-environment") setNotice("unsupported");
    else if (result.reason !== "canceled") toOrder(result.reason);
  };
  const pay = async () => {
    if (paying) return;
    setPaying(true);
    setNotice(null);
    try {
      const sku = hasTicket || product.status !== "ready" ? null : product.value.sku;
      finish(await startReport(deps, { ...person, sku }));
    } catch (error) {
      // 던졌으면 결제하지 않은 것입니다(purchase/flow.ts).
      setNotice(error instanceof ApiError ? "not-paid" : "offline");
    } finally {
      setPaying(false);
    }
  };

  return (
    <>
      <main>
        <header className="ask">
          <h1 className="display">{t("toss-confirm.title.head", { name: person.name })}</h1>
          {!hasTicket && product.status !== "failed" && (
            <p className="price-big"><span className="name">{t("toss-confirm.price.label")}</span> <span className="big">{price ?? t("toss-confirm.price.loading.note")}</span></p>
          )}
        </header>
        <Who person={person} onEdit={() => { void navigate("/birth"); }} />
        <Holds />
        <ReadingPeriod />
        <div className="sheetcard stack">
          <h2 className="subtitle">{t("toss-confirm.keep.head")}</h2>
          <p>{t("toss-confirm.keep.body")}</p>
        </div>
        <div className="sheetcard stack">
          <p>{t("toss-confirm.refund.body")}</p>
          <p>{t(`toss-confirm.refund.where.body.${deps.toss.platform()}`)}</p>
          <p>{t("toss-confirm.minor.body")}</p>
          <p>{t("toss-confirm.contact.note")}<br /><SupportMail /></p>
        </div>
        {hasTicket && <Banner className="calm"><p>{t("toss-confirm.ticket.note")}</p></Banner>}
      </main>
      {/* 이유는 누른 버튼과 같은 띠에 둡니다. 본문 끝에 두면 버튼을 누른 사람에게 보이지 않습니다(design 명세 "구매 전 확인"). */}
      <div ref={dock} className="dock yield">
        {reason !== null && <p className="error above" role="status">{t(`toss-confirm.${reason}.note`)}</p>}
        {canPay && <p className="note above">{t("toss-confirm.pay.note")}</p>}
        {blocked === "update" && <button type="button" className="btn fill" onClick={() => { void deps.toss.openAppUpdate(); }}>{t("toss-confirm.update.cta")}</button>}
        {blocked === "price.failed" && <button type="button" className="btn fill" onClick={() => { void reloadProduct(); }}>{t("toss-confirm.price.retry.cta")}</button>}
        {(blocked === null || blocked === "unsupported") && (
          <button type="button" className={paying ? "btn fill breathe" : "btn fill"} disabled={!canPay && !hasTicket} aria-busy={paying} onClick={() => { void pay(); }}>
            {hasTicket ? t("toss-confirm.ticket.cta") : t("toss-confirm.pay.cta", { price: canPay ? price : "" }).trim()}
          </button>
        )}
      </div>
    </>
  );
}
