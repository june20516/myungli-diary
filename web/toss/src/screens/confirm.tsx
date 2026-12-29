import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { ApiError } from "../api/error.ts";
import type { Person } from "../birth/types.ts";
import { dateText, timeText } from "../copy/format.ts";
import { t } from "../copy/ko.ts";
import { Banner, SupportMail } from "../parts/basics.tsx";
import { PLAIN_YEAR, Wheel } from "../report/wheel.tsx";
import { startReport, type StartResult } from "../purchase/flow.ts";
import { useApp } from "../state/app-state.tsx";
import { useLeave } from "../state/use-leave.ts";
import type { BirthLocationState } from "./birth.tsx";
import type { OrderState } from "./order.tsx";

/** 결제 확인에서 결제되지 않은 것이 확인돼 돌아올 때 넘기는 값. */
export interface ConfirmLocationState {
  readonly notPaid?: boolean;
}

type Notice = "not-paid" | "unsupported" | "offline" | "update-app" | null;

function Who({ person: { name, birth, placeLabel }, onEdit }: { readonly person: Person; readonly onEdit: () => void }) {
  const time = birth.time.status === "known" ? timeText(birth.time.value) : t("toss-birth.time.unknown.label");
  return (
    <div className="sheetcard first">
      <div className="top"><p className="subtitle">{name}</p><button type="button" className="text-btn" onClick={onEdit}>{t("toss-confirm.who.edit.cta")}</button></div>
      <p>{dateText(birth.calendar, birth.date, birth.isLeapMonth)}, {time}</p>
      <p>{t(`toss-birth.gender.${birth.gender}.label`)}</p>
      <p>{placeLabel ?? t("toss-confirm.who.place.value")}</p>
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
  useEffect(() => { void reloadPurchases(); void reloadProduct(); }, [reloadPurchases, reloadProduct]);
  if (person === null) return <Navigate to="/" replace />;

  const hasTicket = purchases.status === "ready" && purchases.value.hasTicket;
  const needsUpdate = notice === "update-app" || !deps.toss.canPurchase();
  const price = product.status === "ready" ? product.value.displayAmount : null;
  const canPay = hasTicket || (price !== null && !needsUpdate && notice !== "unsupported");
  const toOrder = (state: OrderState) => { leave(`/order/${state}`); };

  const finish = (result: StartResult) => {
    switch (result.kind) {
      case "report": leave(`/making/${result.report.number}`); return;
      case "rejected": void navigate("/birth", { state: { rejected: result.code } satisfies BirthLocationState }); return;
      case "canceled": return;
      case "resume-later": toOrder("not-granted"); return;
      case "update-app": setNotice("update-app"); return;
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
        <header className="cover">
          <h1 className="display">{t("toss-confirm.title.head", { name: person.name })}</h1>
          <div className="small-wheel"><Wheel levels={PLAIN_YEAR} /></div>
        </header>
        <Who person={person} onEdit={() => { void navigate("/birth"); }} />
        <div className="sheetcard stack">
          <h2 className="subtitle">{t("toss-confirm.keep.head")}</h2>
          <p>{t("toss-confirm.keep.body")}</p>
        </div>
        <div className="sheetcard stack">
          <p>{t("toss-confirm.refund.body")}</p>
          <p>{t(`toss-confirm.refund.where.${deps.toss.platform()}.body`)}</p>
          <p>{t("toss-confirm.contact.note")}<br /><SupportMail /></p>
        </div>
        {hasTicket ? <Banner className="calm"><p>{t("toss-confirm.ticket.note")}</p></Banner> : (
          <>
            <div className="sheetcard price-row">
              <span>{t("toss-confirm.price.label")}</span>
              <span className="subtitle">{price ?? t(product.status === "loading" ? "toss-confirm.price.loading.note" : "toss-confirm.price.unknown.note")}</span>
            </div>
            {needsUpdate && (
              <Banner className="calm">
                <p>{t("toss-confirm.update.note")}</p>
                <button type="button" className="btn soft" onClick={() => { void deps.toss.openAppUpdate(); }}>{t("toss-confirm.update.cta")}</button>
              </Banner>
            )}
            {!needsUpdate && product.status === "failed" && (
              <Banner className="calm">
                <p>{t("toss-confirm.price.failed.note")}</p>
                <button type="button" className="btn soft" onClick={() => { void reloadProduct(); }}>{t("toss-confirm.price.retry.cta")}</button>
              </Banner>
            )}
          </>
        )}
        {notice === "not-paid" && <Banner className="calm"><p>{t("toss-confirm.not-paid.note")}</p></Banner>}
        {notice === "unsupported" && <Banner className="calm"><p>{t("toss-confirm.unsupported.note")}</p></Banner>}
        {notice === "offline" && <Banner className="calm"><p>{t("toss-confirm.offline.note")}</p></Banner>}
      </main>
      <div className="dock">
        {!hasTicket && <p className="note above">{t("toss-confirm.pay.note")}</p>}
        <button type="button" className={paying ? "btn fill breathe" : "btn fill"} disabled={!canPay} aria-busy={paying} onClick={() => { void pay(); }}>
          {hasTicket ? t("toss-confirm.ticket.cta") : canPay && price !== null ? t("toss-confirm.pay.cta", { price }) : t("toss-confirm.pay.locked.cta")}
        </button>
      </div>
    </>
  );
}
