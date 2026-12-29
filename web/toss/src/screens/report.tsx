import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { t } from "../copy/ko.ts";
import { useApp } from "../state/app-state.tsx";

/** 리포트 본문은 design 명세가 온 뒤 붙입니다(plan Task 8). 지금은 누구의 리포트인지만 보입니다. */
export function ReportScreen() {
  const { deps: { api } } = useApp();
  const { number = "" } = useParams();
  const [name, setName] = useState<string | null>(null);
  useEffect(() => { api.report(number).then(({ summary }) => { setName(summary.name); }, () => undefined); }, [api, number]);
  return <main className="page" aria-busy={name === null}>{name !== null && <h1 className="display">{t("toss-list.row.title", { name })}</h1>}</main>;
}
