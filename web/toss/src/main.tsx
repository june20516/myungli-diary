// 토스에 올리는 앱.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createContentApi, createRequest, exchangeCode } from "./api/http.ts";
import { createSession } from "./api/session.ts";
import { App } from "./app.tsx";
import { PRODUCT_SKU, SERVER_ORIGIN } from "./config.ts";
import { STORY_MODE } from "./story/mode.ts";
import { realToss } from "./toss/real.ts";

const root = document.getElementById("root");
if (root === null) throw new Error("#root가 없음");

const session = createSession(realToss.authCode, exchangeCode(SERVER_ORIGIN));
const deps = { toss: realToss, api: createContentApi(createRequest(SERVER_ORIGIN, session)) };
createRoot(root).render(<StrictMode><App deps={deps} productSku={PRODUCT_SKU} storyMode={STORY_MODE} /></StrictMode>);
