// 내려받는 파일: 360×640 쪽의 PDF.
import { t } from "../copy/ko.ts";
import type { NewYearReport } from "../report/types.ts";
import { Wheel } from "../report/wheel.tsx";
import { plain } from "../report/words.ts";
import { chaptersOf } from "./chapters.tsx";
import { drawPdf } from "./pdf.ts";
import { shapesOf, type Shape } from "./shapes.ts";
import { onStage } from "./stage.ts";

const PAGE = { width: 360, height: 640 } as const;

/** 쪽을 나누기 전의 모습. 표지 한 쪽과, 덩이를 모두 담은 묶음들입니다. */
function Draft({ name, report }: { readonly name: string; readonly report: NewYearReport }) {
  return (
    <>
      <div className="file-page cover" data-page="">
        <div className="file-page-body">
          <h1 className="hero">{t("toss-report.cover.title", { name })}</h1>
          <Wheel levels={report.calendar.days.map(({ luckLevel }) => luckLevel)} />
          <p className="read lead">{plain(report.headline)}</p>
          <p className="note">{t("toss-report.cover.period.note")}</p>
        </div>
        <p className="foot" />
      </div>
      {chaptersOf(report).map((blocks, chapter) => (
        <div key={chapter} className="file-page" data-page="">
          <div className="file-page-body">{blocks.map((block, index) => <div key={index}>{block}</div>)}</div>
          <p className="foot" />
        </div>
      ))}
    </>
  );
}

const bodyOf = (page: Element) => page.querySelector(".file-page-body") ?? page;
const overflows = (body: Element) => body.scrollHeight > body.clientHeight;

/** 넘치는 덩이를 통째로 다음 쪽으로 옮깁니다. */
function splitPage(page: Element): void {
  const body = bodyOf(page);
  if (!overflows(body) || body.children.length < 2) return;
  const next = page.cloneNode(true) as Element;
  bodyOf(next).replaceChildren();
  page.after(next);
  while (overflows(body) && body.children.length > 1 && body.lastElementChild !== null) bodyOf(next).prepend(body.lastElementChild);
  splitPage(next);
}

function readPages(stage: HTMLElement): readonly (readonly Shape[])[] {
  stage.querySelectorAll("[data-page]").forEach(splitPage);
  const pages = [...stage.querySelectorAll("[data-page]")];
  pages.forEach((page, index) => {
    const foot = page.querySelector(".foot");
    if (foot !== null) foot.textContent = t("toss-save.file.footer", { page: `${String(index + 1)}/${String(pages.length)}` });
  });
  return pages.map(shapesOf);
}

export async function reportPdf(name: string, report: NewYearReport): Promise<Blob> {
  const pages = await onStage(<Draft name={name} report={report} />, readPages);
  return drawPdf({ title: t("toss-report.cover.title", { name }), ...PAGE, pages });
}
