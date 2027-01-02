import "@myungli/tokens/tokens.css";
import "@fonts/fonts.css";
import "@design/web/toss/toss.css";
import "@design/web/toss/story/story.css";
import "@design/web/toss/skin.css";
import "@design/web/toss/body.css";
import "@design/web/toss/board/board.css";
import "./app.css";
import { useLayoutEffect } from "react";
import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router";
import { Reopen } from "./parts/reopen.tsx";
import type { Deps } from "./purchase/flow.ts";
import { BirthScreen } from "./screens/birth.tsx";
import { CitySheet } from "./screens/city.tsx";
import { ConfirmScreen } from "./screens/confirm.tsx";
import { DeleteFromList, DeleteFromReport } from "./screens/delete.tsx";
import { Home } from "./screens/home.tsx";
import { ListScreen } from "./screens/list.tsx";
import { MakingScreen } from "./screens/making.tsx";
import { OrderScreen } from "./screens/order.tsx";
import { ReportScreen } from "./screens/report.tsx";
import { SaveSheet } from "./screens/save.tsx";
import { SameScreen } from "./screens/same.tsx";
import { AppStateProvider } from "./state/app-state.tsx";
import type { StoryMode } from "./switches.ts";

/** 새 화면은 맨 위에서 시작합니다. 창과 시트(둘째 마디가 있는 주소)는 뒤 화면을 그대로 둡니다. */
function ScrollToTop() {
  const screen = useLocation().pathname.split("/")[1];
  // 새 화면이 알림을 보이려고 옮기는 것(use-reveal.ts)보다 먼저 올립니다.
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [screen]);
  return null;
}

/** 앱의 뿌리. 토스에 올리는 묶음(main.tsx)과 시험 주소(preview/app)가 연결부만 바꿔 함께 씁니다. */
export function App({ deps, productSku, storyMode }: { readonly deps: Deps; readonly productSku: string; readonly storyMode: StoryMode }) {
  return (
    <Reopen>
      <AppStateProvider deps={deps} productSku={productSku} storyMode={storyMode}>
        <HashRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/birth" element={<BirthScreen />}><Route path="city" element={<CitySheet />} /></Route>
            <Route path="/same/:number" element={<SameScreen />} />
            <Route path="/confirm" element={<ConfirmScreen />} />
            <Route path="/order/:state" element={<OrderScreen />} />
            <Route path="/making/:number" element={<MakingScreen />} />
            <Route path="/report/:number" element={<ReportScreen />}><Route path="delete" element={<DeleteFromReport />} /><Route path="save" element={<SaveSheet />} /><Route path="story" element={null} /></Route>
            <Route path="/list" element={<ListScreen />}><Route path="delete/:number" element={<DeleteFromList />} /></Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HashRouter>
      </AppStateProvider>
    </Reopen>
  );
}
