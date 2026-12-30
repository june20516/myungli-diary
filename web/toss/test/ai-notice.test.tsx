// 생성형 AI 고지의 스위치 하나가 네 곳에 모두 듣는지. 실제 화면과 파일은 e2e가 켠 채로 봅니다.
import me from "@examples/new-year-report-me.json";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { t } from "../src/copy/ko.ts";
import type { NewYearReport } from "../src/report/types.ts";

const REPORT = me.newYear as NewYearReport;

async function homeScreen(): Promise<ReactNode> {
  const [{ Home }, { AppStateProvider }, { createFakeServer }, { createFakeToss }] = await Promise.all([
    import("../src/screens/home.tsx"), import("../src/state/app-state.tsx"), import("../src/api/fake.ts"), import("../src/toss/fake.ts"),
  ]);
  const toss = { ...createFakeToss({ scenario: () => "success" }), platform: () => "android" as const };
  return <MemoryRouter><AppStateProvider deps={{ toss, api: createFakeServer() }} productSku="" storyMode="still"><Home /></AppStateProvider></MemoryRouter>;
}

async function reportScreen(): Promise<ReactNode> {
  const { ReportBody } = await import("../src/report/report.tsx");
  return <ReportBody name="하늘" report={REPORT} today="2027-07-10" after={null} />;
}

async function file(): Promise<ReactNode> {
  const { blocksOf } = await import("../src/save/blocks.tsx");
  return blocksOf(REPORT).map(({ content }, index) => <div key={index}>{content}</div>);
}

async function sharedPicture(): Promise<ReactNode> {
  const { Picture } = await import("../src/save/picture.tsx");
  return <Picture report={REPORT} />;
}

describe.each([true, false])("고지 스위치 %s", (on) => {
  beforeEach(() => {
    vi.resetModules();
    vi.doMock("../src/switches.ts", () => ({ AI_NOTICE: on }));
  });

  test.each([
    ["첫 화면", homeScreen, "toss-home.notice.item.ai", "toss-home.notice.item.reference"],
    ["리포트의 끝", reportScreen, "toss-report.closing.ai.note", "toss-report.closing.fun.note"],
    ["파일", file, "toss-report.closing.ai.note", "toss-report.closing.fun.note"],
    ["공유 그림", sharedPicture, "toss-save.image.ai.note", "toss-save.image.source"],
  ] as const)("%s", async (_place, draw, notice, neighbor) => {
    const html = renderToStaticMarkup(await draw());
    expect(html.includes(t(notice))).toBe(on);
    expect(html).toContain(t(neighbor));
  });
});
