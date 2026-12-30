import { Component, useEffect, type ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { Problem } from "./basics.tsx";

function ReopenScreen({ onReopen }: { readonly onReopen: () => void }) {
  // 뒤로 가면 앞 화면을 엽니다. 그리지 못한 화면에 갇히지 않습니다.
  useEffect(() => {
    window.addEventListener("popstate", onReopen);
    return () => { window.removeEventListener("popstate", onReopen); };
  }, [onReopen]);
  return <Problem text={t("toss-list.load-failed.body")} action={t("toss-list.retry.cta")} onAction={onReopen} />;
}

/** 그리다가 오류가 나면 빈 화면 대신 다시 여는 화면을 둡니다. 다시 열면 앱을 처음부터 그리고, 티켓과 목록도 새로 받습니다. */
export class Reopen extends Component<{ readonly children: ReactNode }, { readonly broken: boolean }> {
  override readonly state = { broken: false };

  static getDerivedStateFromError() { return { broken: true }; }

  readonly reopen = () => { this.setState({ broken: false }); };

  override render() {
    return this.state.broken ? <ReopenScreen onReopen={this.reopen} /> : this.props.children;
  }
}
