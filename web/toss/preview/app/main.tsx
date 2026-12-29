// 시험 주소의 앱. 토스 연결부가 가짜인 것 말고는 토스에 올리는 앱과 같습니다.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "../../src/app.tsx";
import { FAKE_PRODUCT, createFakeToss } from "../../src/toss/fake.ts";
import { createPreviewServer } from "../server.ts";
import { CLOSED_MESSAGE, browserState, readScenario } from "../shared.ts";

const toss = createFakeToss({
  scenario: readScenario,
  state: browserState,
  onClosed: () => { window.parent.postMessage(CLOSED_MESSAGE, location.origin); },
});

const root = document.getElementById("root");
if (root === null) throw new Error("#root가 없음");
// server는 모의 사용자 확인(#1906)이 staging에 올라오면 진짜로 바꿉니다.
createRoot(root).render(<StrictMode><App deps={{ toss, api: createPreviewServer() }} productSku={FAKE_PRODUCT.sku} /></StrictMode>);
