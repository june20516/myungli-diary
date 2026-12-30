// 내려받는 파일: 360×640 쪽의 PDF.
import { t } from "../copy/ko.ts";
import { FrontPage } from "../report/report.tsx";
import type { NewYearReport } from "../report/types.ts";
import { Stickers } from "../stickers/stickers.tsx";
import { blocksOf } from "./blocks.tsx";
import { drawPdf } from "./pdf.ts";
import { shapesOf, type Shape } from "./shapes.ts";
import { onStage } from "./stage.ts";

const PAGE = { width: 360, height: 640 } as const;
/** 절반을 채우지 못한 쪽에서 쉬는 양의 차례 */
const RESTING = ["nap", "back", "chew"] as const satisfies readonly SheepPose[];

/** 쪽을 나누기 전의 모습. 표지 한 쪽과 덩이를 모두 담은 한 쪽, 빈 자리에 옮겨 놓을 양입니다. */
function Draft({ name, report }: { readonly name: string; readonly report: NewYearReport }) {
  return (
    <div className="report">
      <div className="leafpage front">
        <div className="body">
          <div>
            <FrontPage name={name} report={report} />
            <p className="small">{t("toss-report.cover.period.note")}</p>
          </div>
        </div>
        <p className="foot" />
      </div>
      <div className="leafpage">
        <div className="body">{blocksOf(report).map(({ content, opensPage }, index) => <div key={index} data-opens-page={opensPage || undefined}>{content}</div>)}</div>
        <p className="foot" />
      </div>
      {RESTING.map((sheep) => <div key={sheep} className="resting"><Stickers picture={{ kind: "chapter", sheep }} moving={false} /></div>)}
    </div>
  );
}

function bodyOf(page: Element): Element {
  const body = page.querySelector(".body");
  if (body === null) throw new Error("쪽에 본문 자리가 없음");
  return body;
}

const overflows = (body: Element) => body.scrollHeight > body.clientHeight + 1;

/** 덩이를 앞에서부터 채우고, 들어가지 않거나 새 쪽에서 시작할 덩이이면 덩이째 다음 쪽으로 보냅니다. */
function fillPages(first: Element): void {
  const blocks = [...bodyOf(first).children];
  bodyOf(first).replaceChildren();
  const blank = first.cloneNode(true) as Element;
  let page = first;
  for (const block of blocks) {
    bodyOf(page).append(block);
    const isFirst = bodyOf(page).children.length === 1;
    if (isFirst || !(block.hasAttribute("data-opens-page") || overflows(bodyOf(page)))) continue;
    const next = blank.cloneNode(true) as Element;
    page.after(next);
    bodyOf(next).append(block);
    page = next;
  }
}

/** 첫 쪽과 마지막 쪽이 아닌데 절반을 채우지 못한 쪽의 남은 자리에 양을 놓습니다. */
function fillSparsePages(stage: HTMLElement): void {
  const sheep = [...stage.querySelectorAll(".resting")];
  const bodies = [...stage.querySelectorAll(".leafpage")].slice(1, -1).map(bodyOf);
  const sparse = bodies.filter((body) => {
    const used = (body.lastElementChild?.getBoundingClientRect().bottom ?? 0) - body.getBoundingClientRect().top;
    return used < body.clientHeight / 2;
  });
  sparse.forEach((body, index) => {
    const resting = sheep[index % sheep.length];
    if (resting !== undefined) body.append(resting.cloneNode(true));
  });
}

function readPages(stage: HTMLElement): readonly (readonly Shape[])[] {
  const draft = stage.querySelector(".leafpage:not(.front)");
  if (draft !== null) fillPages(draft);
  fillSparsePages(stage);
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
