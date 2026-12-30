// 생성형 AI 고지의 스위치를 껐을 때. 켰을 때는 e2e가 네 곳을 봅니다.
import me from "@examples/new-year-report-me.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { t } from "../src/copy/ko.ts";
import type { NewYearReport } from "../src/report/types.ts";

test.each([true, false])("고지 %s: 리포트의 끝이 스위치를 따름", async (on) => {
  vi.resetModules();
  vi.doMock("../src/switches.ts", () => ({ AI_NOTICE: on }));
  const { ReportBody } = await import("../src/report/report.tsx");
  const html = renderToStaticMarkup(<ReportBody name="하늘" report={me.newYear as NewYearReport} today="2027-07-10" after={null} />);
  expect(html.includes(t("toss-report.closing.ai.note"))).toBe(on);
  expect(html).toContain(t("toss-report.closing.fun.note"));
});
