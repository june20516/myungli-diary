import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (root === null) throw new Error("#root가 없음");
// 화면은 design 명세(#1907)가 온 뒤 붙입니다(plan Task 6).
createRoot(root).render(<StrictMode />);
