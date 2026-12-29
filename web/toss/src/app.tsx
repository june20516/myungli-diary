import type { Deps } from "./purchase/flow.ts";

/** 앱의 뿌리. 토스에 올리는 묶음(main.tsx)과 시험 주소(preview/app)가 연결부만 바꿔 함께 씁니다. */
export function App({ deps }: { readonly deps: Deps }) {
  // 화면은 design 명세(#1907)대로 붙입니다(plan Task 6).
  return <main data-can-purchase={deps.toss.canPurchase()} />;
}
