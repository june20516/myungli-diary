import { defineConfig } from "@apps-in-toss/web-framework/config";
import { LOCAL_APP_NAME } from "./src/app-name.ts";

export default defineConfig({
  // 영문 id는 콘솔에 등록하면 바꿀 수 없습니다. 등록 전에는 로컬 이름으로 묶음 만들기만 확인합니다.
  appName: process.env.TOSS_APP_NAME ?? LOCAL_APP_NAME,
  // 리포트 번호 복사
  permissions: [{ name: "clipboard", access: "write" }],
  navigationBar: { withBackButton: true, withHomeButton: false, theme: "light" },
  webBundleDir: "dist",
});
