// 내려받는 파일: 360×640 쪽의 PDF.
import { t } from "../copy/ko.ts";
import { YearLines } from "../report/lines.tsx";
import { Read } from "../report/text.tsx";
import type { NewYearReport } from "../report/types.ts";
import { blocksOf } from "./blocks.tsx";
import { drawPdf } from "./pdf.ts";
import { shapesOf, type Shape } from "./shapes.ts";
import { onStage } from "./stage.ts";

const PAGE = { width: 360, height: 640 } as const;
/** 이름표의 그림은 그 쪽에 남은 높이만큼 키웁니다. */
const TAG_LINES = { min: 80, max: 260 } as const;

/** 쪽을 나누기 전의 모습. 표지 한 쪽과, 덩이를 모두 담은 한 쪽입니다. */
function Draft({ name, report }: { readonly name: string; readonly report: NewYearReport }) {
  return (
    <div className="report">
      <div className="leafpage front">
        <div className="body">
          <div>
            <h1 className="big">{t("toss-report.cover.title", { name })}</h1>
            <YearLines levels={report.calendar.days.map(({ luckLevel }) => luckLevel)} />
            <Read text={report.headline} />
            <p className="small">{t("toss-report.cover.period.note")}</p>
          </div>
        </div>
        <p className="foot" />
      </div>
      <div className="leafpage">
        <div className="body">{blocksOf(report).map((block, index) => <div key={index}>{block}</div>)}</div>
        <p className="foot" />
      </div>
    </div>
  );
}

function bodyOf(page: Element): Element {
  const body = page.querySelector(".body");
  if (body === null) throw new Error("쪽에 본문 자리가 없음");
  return body;
}

const overflows = (body: Element) => body.scrollHeight > body.clientHeight + 1;

/** 덩이를 앞에서부터 채우고, 들어가지 않으면 덩이째 다음 쪽으로 보냅니다. */
function fillPages(first: Element): void {
  const blocks = [...bodyOf(first).children];
  bodyOf(first).replaceChildren();
  const blank = first.cloneNode(true) as Element;
  let page = first;
  for (const block of blocks) {
    bodyOf(page).append(block);
    if (!overflows(bodyOf(page)) || bodyOf(page).children.length === 1) continue;
    const next = blank.cloneNode(true) as Element;
    page.after(next);
    bodyOf(next).append(block);
    page = next;
  }
}

function growTagLines(lines: SVGElement): void {
  const body = lines.closest(".body");
  const last = body?.lastElementChild;
  if (!body || !last) return;
  const left = body.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom;
  lines.style.height = `${String(Math.min(TAG_LINES.max, TAG_LINES.min + Math.max(0, left)))}px`;
}

function readPages(stage: HTMLElement): readonly (readonly Shape[])[] {
  const draft = stage.querySelector(".leafpage:not(.front)");
  if (draft !== null) fillPages(draft);
  stage.querySelectorAll<SVGElement>(".tag-lines").forEach(growTagLines);
  const pages = [...stage.querySelectorAll(".leafpage")];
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
