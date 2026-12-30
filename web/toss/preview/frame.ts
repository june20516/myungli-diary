// 토스 앱의 틀 흉내와 시험 도구. staging 시험 주소에만 있습니다.
import { REPORT_LABELS } from "./report-kinds.ts";
import { CLOSED_MESSAGE, OUTCOMES, SCENARIOS, STORIES, clearAll, readOutcome, readReportKind, readScenario, readStory, saveOutcome, saveReportKind, saveScenario, saveStory, type SharedMessage } from "./shared.ts";

function element<T extends HTMLElement>(id: string, type: new () => T): T {
  const found = document.getElementById(id);
  if (!(found instanceof type)) throw new Error(`#${id}가 없음`);
  return found;
}

const app = element("app", HTMLIFrameElement);
const closed = element("closed", HTMLElement);
const scenario = element("scenario", HTMLSelectElement);
const outcome = element("outcome", HTMLSelectElement);
const report = element("report", HTMLSelectElement);
const story = element("story", HTMLSelectElement);

function open(): void {
  closed.hidden = true;
  app.hidden = false;
  app.src = "./app/";
}

function close(): void {
  closed.hidden = false;
  app.hidden = true;
  app.src = "about:blank";
}

/** 첫 화면인지. react-router가 이동 기록의 차례를 history.state.idx에 둡니다. */
function isFirstScreen(): boolean {
  const state = app.contentWindow?.history.state as { idx?: number } | null | undefined;
  return (state?.idx ?? 0) === 0;
}

for (const [value, label] of Object.entries(SCENARIOS)) scenario.add(new Option(label, value));
scenario.value = readScenario();
scenario.addEventListener("change", () => { saveScenario(scenario.value); });
for (const [value, label] of Object.entries(OUTCOMES)) outcome.add(new Option(label, value));
outcome.value = readOutcome();
outcome.addEventListener("change", () => {
  const before = readOutcome();
  saveOutcome(outcome.value);
  // 진짜 server와 가짜 server는 앱을 열 때 고릅니다.
  if ([before, readOutcome()].includes("staging")) open();
});
for (const [value, label] of Object.entries(REPORT_LABELS)) report.add(new Option(label, value));
report.value = readReportKind();
report.addEventListener("change", () => { saveReportKind(report.value); });
for (const [value, label] of Object.entries(STORIES)) story.add(new Option(label, value));
story.value = readStory();
story.addEventListener("change", () => {
  saveStory(story.value);
  open();
});

element("back", HTMLButtonElement).addEventListener("click", () => {
  if (isFirstScreen()) close();
  else app.contentWindow?.history.back();
});
element("close", HTMLButtonElement).addEventListener("click", close);
element("reopen", HTMLButtonElement).addEventListener("click", open);
element("reset", HTMLButtonElement).addEventListener("click", () => {
  clearAll();
  outcome.value = readOutcome();
  scenario.value = readScenario();
  report.value = readReportKind();
  story.value = readStory();
  open();
});
window.addEventListener("message", (event) => {
  if (event.origin !== location.origin) return;
  if (event.data === CLOSED_MESSAGE) close();
  const { shared } = event.data as Partial<SharedMessage>;
  if (shared === undefined) return;
  element("shared", HTMLElement).textContent = `공유한 글: ${shared}`;
  element("tool", HTMLDetailsElement).open = true;
});

open();
