// 결제됐을 수 있는데 끝을 확인하지 못했을 때. 결제 버튼을 두지 않습니다.
import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { t, type CopyKey } from "../copy/ko.ts";
import { resumePurchase, type ResumeResult } from "../purchase/flow.ts";
import { SupportMail } from "../parts/basics.tsx";
import { useApp } from "../state/app-state.tsx";
import { useLeave } from "../state/use-leave.ts";
import type { BirthLocationState } from "./birth.tsx";
import type { ConfirmLocationState } from "./confirm.tsx";

export type OrderState = "not-granted" | "pending" | "store-verification" | "unknown";

const TEXTS: Readonly<Record<OrderState, readonly [head: CopyKey, body: CopyKey]>> = {
  "not-granted": ["toss-order.not-granted.head", "toss-order.not-granted.body"],
  pending: ["toss-order.pending.head", "toss-order.pending.body"],
  "store-verification": ["toss-order.store.head", "toss-order.store.body"],
  unknown: ["toss-order.unknown.head", "toss-order.unknown.body"],
};

const isOrderState = (state: string | undefined): state is OrderState => state !== undefined && Object.hasOwn(TEXTS, state);

export function OrderScreen() {
  const { deps, person } = useApp();
  const { state } = useParams();
  const navigate = useNavigate();
  const leave = useLeave();
  const [checking, setChecking] = useState(false);
  if (!isOrderState(state)) return <Navigate to="/" replace />;

  const finish = (result: ResumeResult) => {
    switch (result.kind) {
      case "report": leave(`/making/${result.report.number}`); return;
      case "rejected": void navigate("/birth", { state: { rejected: result.code } satisfies BirthLocationState }); return;
      case "needs-birth": void navigate("/birth"); return;
      case "nothing-paid":
        // 승인 대기나 지급 전이면 아직 보이지 않을 수 있어 그대로 둡니다.
        if (state === "unknown" && person !== null) void navigate("/confirm", { replace: true, state: { notPaid: true } satisfies ConfirmLocationState });
        return;
      default:
    }
  };
  const check = async () => {
    setChecking(true);
    try {
      finish(await resumePurchase(deps));
    } catch {
      // 연결이 끊겼으면 지금 상태 그대로입니다.
    } finally {
      setChecking(false);
    }
  };

  const [head, body] = TEXTS[state];
  return (
    <>
      <main className="page" aria-live="polite">
        <h1 className={checking ? "display breathe" : "display"}>{t(checking ? "toss-order.checking.head" : head)}</h1>
        {!checking && (
          <>
            <p className="read">{t(body)}</p>
            {state === "pending" && <p>{t("toss-order.pending.money.note")}</p>}
            <p>{t("toss-order.contact.note")}<br /><SupportMail /></p>
          </>
        )}
      </main>
      <div className="dock stack-s yield">
        {!checking && state !== "store-verification" && <button type="button" className="btn fill" onClick={() => { void check(); }}>{t("toss-order.check.cta")}</button>}
        <button type="button" className="btn quiet" onClick={() => { void navigate("/"); }}>{t("toss-order.home.cta")}</button>
      </div>
    </>
  );
}
