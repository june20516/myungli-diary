// 신년 목표 결과지 상태(메모 3절, 4절, design 신년 목표 명세 "결과지"): 기본 위에 친구가 보냄 띠, 또는 내 결과의 칸을 얹습니다.
// 내 결과는 이 탭에서 마친 결과(페이지 메모리) 또는 새로 고침(탭 기록의 답만)입니다. 생년월일이 메모리에 없으면 사주 칸은 잠긴 칸이고,
// 거기에 생년월일을 넣으면 남은 답으로 다시 판정해 결과가 바뀌면 새 주소로 옮깁니다.
// 생년월일과 사주 값(일간, 운 대상, 판정 경우)은 화면에만 쓰고 주소, 저장소, 로그, 네트워크에 넣지 않습니다.
import { navigate } from "astro:transitions/client";
import { STEM_PINYIN, type Chart } from "@myungli/saju";
import { wayEvidence } from "@myungli/self-test";
import { SHARE_PARAM, hasShareMark, testRoutes } from "../../config/routes.ts";
import { RESOLUTION_DATA_ID, TEST_ID, type ClientResult, type ResolutionClientData } from "../../tests/new-year-resolution/client-data.ts";
import { judgeResolution } from "../../tests/new-year-resolution/judge.ts";
import { yearLuck } from "../../tests/new-year-resolution/luck.ts";
import { MODEL } from "../../tests/new-year-resolution/model.ts";
import { alignToPage, resolutionView, type BarView, type GoalCardView, type ResolutionView } from "../../tests/new-year-resolution/view.ts";
import { fillCopy, slashLines } from "../../text/josa.ts";
import { bindBirthFields, readBirthFields } from "../birth-fields.ts";
import { readClientData } from "../client-data.ts";
import { bindSaveImage, bindShareLink, required, showStates } from "../result-actions.ts";
import { resolveResultState } from "../result-state.ts";
import { getSession, readTabRecord, saveTabRecord, setSession } from "../session.ts";
import { startReveal } from "./reveal.ts";
import { browserSaveEnv, drawResolutionSaveImage } from "./save-image.ts";

const { sharedResultPath } = testRoutes(TEST_ID);

/** 막대 색(시안): 응답 노랑, 사주 민트. */
const BAR_COLOR = { answer: "#ffe58a", luck: "#b9ebc8" } as const;
/** 근거 답 카드 늦춤 간격(초, 시안). */
const EVIDENCE_STEP_S = 0.12;

function uiText(data: ResolutionClientData, key: string): string {
  const text = data.ui[key];
  if (text === undefined) throw new Error(`writing ui.${key}가 없음`);
  return text;
}

function resultById(data: ResolutionClientData, id: string): ClientResult {
  const result = data.results.find((entry) => entry.id === id);
  if (!result) throw new Error(`모르는 결과 ${id}`);
  return result;
}

/** 원고의 빗금(/) 자리에서 줄을 바꿉니다. */
function slashFragment(text: string): DocumentFragment {
  const fragment = document.createDocumentFragment();
  slashLines(text).forEach((line, index) => {
    if (index > 0) fragment.append(document.createElement("br"));
    fragment.append(line);
  });
  return fragment;
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** 시안의 마커 밑줄(SVG 선). */
function underline(className: string): SVGSVGElement {
  const svgNs = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNs, "svg");
  svg.setAttribute("class", `marker draws ${className}`);
  svg.setAttribute("viewBox", "0 0 240 10");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svgNs, "path");
  path.setAttribute("pathLength", "1");
  path.setAttribute("d", "M3 6 C 60 2, 120 9, 180 5 S 228 4, 237 6");
  svg.append(path);
  return svg;
}

function renderGoalCard(root: HTMLElement, index: number, card: GoalCardView): void {
  const note = required(root, `[data-goal="${index}"]`);
  note.classList.toggle("lucky", card.luck);
  required(note, "[data-goal-name]").textContent = card.target.name;
  required(note, "[data-goal-seal]").hidden = !card.luck;
}

function renderGoals(root: HTMLElement, view: ResolutionView): void {
  const { goals } = view;
  if (goals.kind === "match") {
    required(root, "[data-match-name]").textContent = goals.target.name;
    required(root, "[data-match-line]").textContent = goals.line;
    return;
  }
  renderGoalCard(root, 0, goals.first);
  renderGoalCard(root, 1, goals.second);
  required(root, "[data-weave-line]").textContent = view.weaveLine ?? "";
}

function renderEvidence(root: HTMLElement, data: ResolutionClientData, answers: readonly number[], way: string): void {
  const cards = wayEvidence(MODEL, answers, way).map((evidence, index) => {
    const question = data.questions[evidence.question];
    const option = question?.options[evidence.option];
    if (!question || option === undefined) throw new Error(`근거 답 ${evidence.question}, ${evidence.option}이 없음`);
    const card = element("li", "drop reveal");
    card.style.setProperty("--d", `${(0.05 + index * EVIDENCE_STEP_S).toFixed(2)}s`);
    const answer = element("span", "evidence-answer", option);
    answer.append(underline("evidence-line"));
    card.append(element("span", "evidence-number", `Q${evidence.question + 1}`), element("span", "evidence-question", question.text), answer);
    return card;
  });
  required(root, "[data-evidence]").replaceChildren(...cards);
}

function barRow(data: ResolutionClientData, bar: BarView): HTMLElement {
  const row = element("div", "bar");
  const label = element("span", "bar-name", bar.target.name);
  if (bar.who !== null) {
    label.append(document.createElement("br"), element("span", "bar-who", uiText(data, bar.who === "answer" ? "barAnswer" : "barLuck")));
  }
  const track = element("span", "bar-track");
  track.setAttribute("aria-hidden", "true");
  const fill = element("span", "bar-fill");
  fill.style.setProperty("--w", `${bar.answer * 100}%`);
  fill.style.setProperty("--bc", BAR_COLOR[bar.who ?? "answer"]);
  track.append(fill);
  if (bar.bonus > 0) {
    const bonus = element("span", "bar-bonus");
    bonus.style.setProperty("--w", `${bar.answer * 100}%`);
    bonus.style.setProperty("--b", `${bar.bonus * 100}%`);
    track.append(bonus);
  }
  row.append(label, track, element("span", "bar-value", (bar.answer + bar.bonus).toFixed(2)));
  return row;
}

function renderLuck(root: HTMLElement, data: ResolutionClientData, chart: Chart, view: ResolutionView): void {
  const year = data.year[STEM_PINYIN[chart.dayStem]];
  const { targets } = yearLuck(chart.dayStem);
  const targetName = (id: string): string => data.targets.find((target) => target.id === id)?.name ?? "";
  required(root, "[data-day-label]").textContent = fillCopy(uiText(data, "dayLabel"), { stem: year.stem });
  [year.ding, year.ji].forEach((tenGod, index) => {
    const cell = required(root, `[data-luck-cell="${index}"]`);
    required(cell, "[data-ten-god]").textContent = tenGod;
    required(cell, "[data-luck-target]").textContent = targetName(targets[index] ?? "");
  });
  required(root, "[data-year-text]").replaceChildren(slashFragment(year.text));
  required(root, "[data-bars]").replaceChildren(...view.bars.map((bar) => barRow(data, bar)));
  required(root, "[data-bar-legend]").hidden = !view.bars.some((bar) => bar.bonus > 0);
  required(root, "[data-why]").textContent = view.whyLine ?? "";
}

/** 탭 기록의 답이 지금 문항 수와 선택지 범위에 맞는지(배포로 문항이 바뀐 뒤면 기록 없음으로 봄). */
const validAnswers = (answers: readonly number[]): boolean =>
  answers.length === MODEL.questions.length && answers.every((answer, index) => answer >= 0 && answer < (MODEL.questions[index]?.length ?? 0));

export function bindResolutionResult(root: HTMLElement): void {
  const data = readClientData<ResolutionClientData>(RESOLUTION_DATA_ID);
  const pageId = root.dataset.resultId ?? "";
  const page = resultById(data, pageId);
  const reveal = startReveal(root);

  const state = resolveResultState(getSession(), readTabRecord(TEST_ID, validAnswers), pageId, hasShareMark(location.search));
  if (state.kind !== "mine") {
    showStates(root, { start: true, shared: state.kind === "shared" });
    return;
  }
  const { answers } = state;
  const render = (chart: Chart | null): void => {
    const judgement = alignToPage(judgeResolution(answers, chart), page.target);
    const view = resolutionView(judgement, data);
    showStates(root, { mine: true, birth: chart !== null, nobirth: chart === null, match: view.goals.kind === "match", pair: view.goals.kind === "pair" });
    required(root, "[data-style-title]").textContent = uiText(data, "styleTitleMine");
    renderGoals(root, view);
    renderEvidence(root, data, answers, page.way);
    if (chart !== null) renderLuck(root, data, chart, view);
    // 근거 답 카드는 여기서 새로 만들어 따로 지켜봅니다.
    reveal(required(root, "[data-evidence]"));
  };
  render(state.chart);

  const lock = required(root, "[data-when='nobirth']");
  bindBirthFields(lock);
  required(root, "[data-rejudge]").addEventListener("click", () => {
    const reading = readBirthFields(lock);
    if (reading.kind !== "ok") {
      if (reading.kind === "empty") required(lock, "[data-birth='date']").focus();
      return;
    }
    const { resultId } = judgeResolution(answers, reading.chart);
    setSession({ answers, chart: reading.chart, resultId });
    saveTabRecord(TEST_ID, { resultId, answers });
    if (resultId === pageId) {
      render(reading.chart);
      // 누른 버튼이 사라지므로 사주 칸 제목으로 초점을 옮깁니다.
      required(root, "[data-luck-title]").focus();
      return;
    }
    // 앞 결과는 이제 내 결과가 아니므로, 뒤로 가기로 열면 기본이 되도록 이 주소의 공유 표시를 뗍니다.
    const here = new URL(location.href);
    here.searchParams.delete(SHARE_PARAM);
    history.replaceState(history.state, "", here);
    void navigate(sharedResultPath(resultId));
  });

  const setStatus = (line: "save" | "share") => (text: string) => {
    required(root, `[data-${line}-status]`).textContent = text;
  };
  bindShareLink(required(root, "[data-share]"), new URL(sharedResultPath(pageId), location.origin).href, () => fillCopy(uiText(data, "shareText"), { name: page.name }), setStatus("share"), {
    copied: uiText(data, "linkCopiedNotice"),
    failed: uiText(data, "linkFailed"),
  });
  const saveUi = { saveHeader: uiText(data, "saveHeader"), imageSource: uiText(data, "imageSource") };
  bindSaveImage(
    required<HTMLButtonElement>(root, "[data-save-image]"),
    () => drawResolutionSaveImage(page, saveUi, data.saveProps, browserSaveEnv()),
    `2027-${pageId}.png`,
    setStatus("save"),
    { saved: uiText(data, "savedNotice"), failed: uiText(data, "saveFailed") },
  );
}
