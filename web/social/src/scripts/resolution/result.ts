// 신년 목표 결과지 상태(메모 3절, 4절, design 신년 목표 명세 "결과지"): 기본 위에 친구가 보냄 띠, 또는 내 결과의 칸을 얹습니다.
// 내 결과는 이 탭에서 마친 결과(페이지 메모리) 또는 새로 고침(탭 기록의 답만)입니다. 생년월일이 메모리에 없으면 사주 칸은 잠긴 칸이고,
// 거기에 생년월일을 넣으면 남은 답으로 다시 판정해 결과가 바뀌면 새 주소로 옮깁니다.
// 생년월일과 사주 값(일간, 운 대상, 판정 경우)은 화면에만 쓰고 주소, 저장소, 로그, 네트워크에 넣지 않습니다.
import { navigate } from "astro:transitions/client";
import { STEM_PINYIN, type Chart } from "@myungli/saju";
import { wayEvidence, type GoalJudgement, type GoalModel } from "@myungli/quiz";
import { SHARE_PARAM, hasShareMark, testRoutes } from "../../config/routes.ts";
import { RESOLUTION_DATA_ID, type ResolutionResultData } from "../../tests/new-year-resolution/client-data.ts";
import { judgeResolution } from "../../tests/new-year-resolution/judge.ts";
import { yearLuck } from "../../tests/new-year-resolution/luck.ts";
import { resolutionModel, rootTestId, shareShape } from "../../tests/new-year-resolution/variants.ts";
import { judgementForPage, resolutionView, type BarView, type GoalCardView, type ResolutionView } from "../../tests/new-year-resolution/view.ts";
import { fillCopy, slashLines, type CopyPart } from "../../text/josa.ts";
import { bindBirthFields, readBirthFields } from "../birth-fields.ts";
import { readClientData, uiText } from "../client-data.ts";
import { bindSaveImage, bindShareLink, required, showStates } from "../result-actions.ts";
import { recordParticipation, showQuizStats } from "../quiz-stats.ts";
import { resolveResultState } from "../result-state.ts";
import { getSession, readTabRecord, saveTabRecord, setSession } from "../session.ts";
import { startReveal } from "./reveal.ts";
import { browserSaveEnv, drawResolutionSaveImage } from "./save-image.ts";

/** 막대 색(시안): 응답 노랑, 사주 민트. */
const BAR_COLOR = { answer: "#ffe58a", luck: "#b9ebc8" } as const;
/** 근거 답 카드 늦춤 간격(초, 시안). */
const EVIDENCE_STEP_S = 0.12;

/** 원고의 빗금(/) 자리에서 줄을 바꿉니다. 줄마다 따로 감싸 좁은 화면에서도 줄 안에서 고르게 접힙니다. */
function slashBlocks(text: string): HTMLElement[] {
  return slashLines(text).map((line) => element("span", "slash-line", line));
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
  if (card.goal === null) return;
  // v2: 구체 목표 이름, 2위 카드는 그 결과 페이지 링크(design 신년 목표 README "v2 결과지").
  required(note, "[data-goal-goal]").textContent = card.goal.name;
  const link = note.closest<HTMLAnchorElement>("[data-goal-link]");
  if (link) link.href = card.goal.path;
}

function renderGoals(root: HTMLElement, view: ResolutionView): void {
  const { goals } = view;
  if (goals.kind === "match") {
    required(root, "[data-match-name]").textContent = goals.target.name;
    required(root, "[data-match-line]").textContent = goals.line;
    if (goals.goal !== null) required(root, "[data-match-goal]").textContent = goals.goal.name;
    return;
  }
  renderGoalCard(root, 0, goals.first);
  renderGoalCard(root, 1, goals.second);
  // 같이 하기 칸은 v1에만 있습니다(v2는 뺌, AQ2 F6).
  if (view.weaveLine !== null) required(root, "[data-weave-line]").textContent = view.weaveLine;
}

function renderEvidence(root: HTMLElement, data: ResolutionResultData, model: GoalModel, answers: readonly number[], way: string): void {
  const cards = wayEvidence(model, answers, way).map((evidence, index) => {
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

/** 런타임에 만드는 글 자리(막대 이름 줄)에 빌드가 넘긴 v2 표시를 붙입니다. */
function withSlot<T extends HTMLElement>(node: T, data: ResolutionResultData, slot: string): T {
  Object.entries(data.slots[slot] ?? {}).forEach(([name, value]) => node.setAttribute(name, value));
  return node;
}

/** v2 막대: 막대마다 위에 이름 줄(대상 이름, 내 응답과 내 사주, 오른쪽 끝 값), 그 아래 줄 폭 전체 막대(design 신년 목표 README "v2 결과지" 5칸). */
function barRowV2(data: ResolutionResultData, bar: BarView): HTMLElement {
  const head = element("div", "bar-head");
  head.append(withSlot(element("span", "bar-name", bar.target.name), data, "luck.barName"));
  if (bar.who !== null) head.append(withSlot(element("span", "bar-who", uiText(data, bar.who === "answer" ? "barAnswer" : "barLuck")), data, "luck.barLabel"));
  head.append(element("span", "bar-value", (bar.answer + bar.bonus).toFixed(2)));
  const row = element("div", "bar bar-v2");
  row.append(head, barTrack(bar));
  return row;
}

function barTrack(bar: BarView): HTMLElement {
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
  return track;
}

function barRow(data: ResolutionResultData, bar: BarView): HTMLElement {
  if (data.layout === "v2") return barRowV2(data, bar);
  const row = element("div", "bar");
  const label = element("span", "bar-name", bar.target.name);
  if (bar.who !== null) {
    label.append(document.createElement("br"), element("span", "bar-who", uiText(data, bar.who === "answer" ? "barAnswer" : "barLuck")));
  }
  row.append(label, barTrack(bar), element("span", "bar-value", (bar.answer + bar.bonus).toFixed(2)));
  return row;
}

function renderLuck(root: HTMLElement, data: ResolutionResultData, chart: Chart, view: ResolutionView): void {
  const year = data.year[STEM_PINYIN[chart.dayStem]];
  const { targets } = yearLuck(chart.dayStem);
  const targetName = (id: string): string => data.targets.find((target) => target.id === id)?.name ?? "";
  required(root, "[data-day-label]").textContent = fillCopy(uiText(data, "dayLabel"), { stem: year.stem });
  [year.ding, year.ji].forEach((tenGod, index) => {
    const cell = required(root, `[data-luck-cell="${index}"]`);
    required(cell, "[data-ten-god]").textContent = tenGod;
    required(cell, "[data-luck-target]").textContent = targetName(targets[index] ?? "");
  });
  required(root, "[data-year-text]").replaceChildren(...slashBlocks(year.text));
  required(root, "[data-bars]").replaceChildren(...view.bars.map((bar) => barRow(data, bar)));
  required(root, "[data-bar-legend]").hidden = !view.bars.some((bar) => bar.bonus > 0);
  const why = required(root, "[data-why]");
  if (data.layout === "v2" && view.whyParts !== null) why.replaceChildren(...whyNodes(view.whyParts));
  else why.textContent = view.whyLine ?? "";
}

/**
 * v2 이유 문장: 대상 이름은 알약(`data-why-target`)으로, 알약과 바로 뒤 조사는 줄바꿈 없는 묶음(`data-why-goal`)으로 그립니다
 * (design 신년 목표 README "AQ6 고침"). 묶음 안 글은 보이는 문장 그대로라 화면 읽기 도구는 문장으로 읽습니다.
 */
function whyNodes(parts: readonly CopyPart[]): Node[] {
  return parts.map((part) => {
    if (part.kind === "text") return document.createTextNode(part.text);
    const goal = document.createElement("span");
    goal.className = "why-goal";
    goal.dataset.whyGoal = part.key;
    const pill = document.createElement("span");
    pill.className = "why-target";
    pill.dataset.whyTarget = "";
    pill.textContent = part.value;
    goal.append(pill, part.josa);
    return goal;
  });
}

/** 탭 기록의 답이 지금 문항 수와 선택지 범위에 맞는지(배포로 문항이 바뀐 뒤면 기록 없음으로 봄). */
const validAnswersFor =
  (model: GoalModel) =>
  (answers: readonly number[]): boolean =>
    answers.length === model.questions.length && answers.every((answer, index) => answer >= 0 && answer < (model.questions[index]?.length ?? 0));

/** root는 data-test-id(v1 또는 v2)를 단 신년 목표 결과지입니다. */
export function bindResolutionResult(root: HTMLElement): void {
  const testId = rootTestId(root);
  const model = resolutionModel(testId);
  const { sharedResultPath } = testRoutes(testId);
  const data = readClientData<ResolutionResultData>(RESOLUTION_DATA_ID);
  const { page } = data;
  const pageId = page.id;
  const reveal = startReveal(root);
  // 숫자는 모든 상태에서 받아 붙입니다(D148).
  void showQuizStats(root, testId, pageId);

  const state = resolveResultState(getSession(), readTabRecord(testId, validAnswersFor(model)), { testId, resultId: pageId }, hasShareMark(location.search));
  if (state.kind !== "mine") {
    showStates(root, { start: true, shared: state.kind === "shared" });
    return;
  }
  const { answers } = state;
  // 이 페이지 결과와 맞지 않는 답(조작된 탭 기록 등)이면 기본 상태로 둡니다.
  const pageJudgement = (chart: Chart | null) => judgementForPage(judgeResolution(answers, chart, model), page);
  const first = pageJudgement(state.chart);
  if (first === null) {
    showStates(root, { start: true });
    return;
  }
  const render = (chart: Chart | null, judgement: GoalJudgement): void => {
    const view = resolutionView(judgement, data);
    showStates(root, { mine: true, birth: chart !== null, nobirth: chart === null, match: view.goals.kind === "match", pair: view.goals.kind === "pair" });
    required(root, "[data-style-title]").textContent = uiText(data, "styleTitleMine");
    renderGoals(root, view);
    if (chart !== null) renderLuck(root, data, chart, view);
    // 근거 답 칸은 v1에만 있습니다(v2는 뺌, AQ2 F7). 근거 답 카드는 여기서 새로 만들어 따로 지켜봅니다.
    if (data.layout === "v1") {
      renderEvidence(root, data, model, answers, judgement.way);
      reveal(required(root, "[data-evidence]"));
    }
  };
  render(state.chart, first);
  // 생년월일을 건너뛰고 본 결과 A를 센 뒤 생년월일로 B가 되어도 A만 셉니다(spec "처음 본 순간 한 번").
  // 내 결과를 처음 볼 때 한 번 셉니다(테스트 id와 결과 id만 보냄, D148).
  recordParticipation(testId, pageId);

  const lock = required(root, "[data-when='nobirth']");
  bindBirthFields(lock);
  required(root, "[data-rejudge]").addEventListener("click", () => {
    const reading = readBirthFields(lock);
    if (reading.kind !== "ok") {
      if (reading.kind === "empty") required(lock, "[data-birth='date']").focus();
      return;
    }
    const judgement = judgeResolution(answers, reading.chart, model);
    const { resultId } = judgement;
    setSession({ testId, answers, chart: reading.chart, resultId });
    saveTabRecord(testId, { resultId, answers });
    if (resultId === pageId) {
      render(reading.chart, judgement);
      // 누른 버튼이 사라지므로 사주 칸 제목으로 초점을 옮깁니다.
      required(root, "[data-luck-title]").focus();
      return;
    }
    // 앞 결과는 이제 내 결과가 아니므로, 뒤로 가기로 열면 기본이 되도록 이 주소의 공유 표시를 뗍니다.
    const here = new URL(location.href);
    here.searchParams.delete(SHARE_PARAM);
    history.replaceState(history.state, "", here);
    // ClientRouter 이동이 실패하면 일반 페이지 이동으로(생년월일은 메모리라 잃지만 탭 기록으로 내 결과는 보임).
    const path = sharedResultPath(resultId);
    navigate(path).catch(() => window.location.assign(path));
  });

  const setStatus = (line: "save" | "share") => (text: string) => {
    required(root, `[data-${line}-status]`).textContent = text;
  };
  bindShareLink(required(root, "[data-share]"), new URL(sharedResultPath(pageId), location.origin).href, () => fillCopy(uiText(data, "shareText"), { name: page.name }), shareShape(testId), setStatus("share"), {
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
