// 시험 주소의 앱. 토스 연결부가 가짜인 것 말고는 토스에 올리는 앱과 같습니다.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "../../src/app.tsx";
import { FAKE_PRODUCT, createFakeToss } from "../../src/toss/fake.ts";
import { createContentApi, createRequest, exchangeCode } from "../../src/api/http.ts";
import { createSession } from "../../src/api/session.ts";
import { SERVER_ORIGIN } from "../../src/config.ts";
import { createPreviewServer } from "../server.ts";
import { CLOSED_MESSAGE, browserState, mockBuyer, readOutcome, readScenario } from "../shared.ts";

const toss = createFakeToss({
  scenario: readScenario,
  state: browserState,
  authCode: () => `mock.${mockBuyer()}`,
  newOrderId: () => `mock.paid.${mockBuyer()}.${String(Math.floor(Date.now() / 1000))}`,
  onClosed: () => { window.parent.postMessage(CLOSED_MESSAGE, location.origin); },
});

const root = document.getElementById("root");
if (root === null) throw new Error("#root가 없음");
/** 토스에 올리는 앱(src/main.tsx)과 같은 연결. 모의 사용자와 모의 주문만 씁니다. */
const stagingServer = () => createContentApi(createRequest(SERVER_ORIGIN, createSession(toss.authCode, exchangeCode(SERVER_ORIGIN))));
const api = readOutcome() === "staging" ? stagingServer() : createPreviewServer();
createRoot(root).render(<StrictMode><App deps={{ toss, api }} productSku={FAKE_PRODUCT.sku} /></StrictMode>);
