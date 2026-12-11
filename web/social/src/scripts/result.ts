// 결과지 상태별 칸(메모 3절, 3-1절, 4절): 기본 위에 친구가 보냄, 또는 내 결과(생년월일 건너뜀과 새로 고침이면 사주 칸이 입력 권유)와 친구와 나를 얹습니다.
import { navigate } from "astro:transitions/client";
import { ELEMENTS, STEM_PINYIN, weakestElement, type Chart, type Element } from "@myungli/saju";
import { bonusHobby, compatibility, compatibilityBand, judge, parseFriend, type ScoringModel } from "@myungli/quiz";
import { SHARE_PARAM, hasShareMark, testRoutes } from "../config/routes.ts";
import { CLIENT_DATA_ID, type HobbyClientData } from "../tests/new-year-hobby/client-data.ts";
import { hobbyModel, rootTestId, shareShape } from "../tests/new-year-hobby/variants.ts";
import { fillCopy } from "../text/josa.ts";
import { bindBirthFields, readBirthFields } from "./birth-fields.ts";
import { readClientData, resultById, uiText } from "./client-data.ts";
import { recordParticipation, showQuizStats } from "./quiz-stats.ts";
import { resolveResultState } from "./result-state.ts";
import { bindSaveImage, bindShareLink, required, showStates } from "./result-actions.ts";
import { drawSaveImage } from "./save-image.ts";
import { bindSlotFit } from "./slot-fit.ts";
import { drawPairImage, type PairImageContent } from "./save-pair-image.ts";
import { getSession, readTabRecord, saveTabRecord, setSession } from "./session.ts";
import { stampValue } from "./format.ts";

/** 페이지가 알린 변형(data-test-id)에서 정해지는 판정 모델과 주소. */
interface Variant {
  readonly model: ScoringModel;
  readonly routes: ReturnType<typeof testRoutes>;
}

/** 도장과 문장에 쓰는 오행 이름(목, 화, 토, 금, 수). */
const ELEMENT_NAME: Readonly<Record<Element, string>> = { wood: "목", fire: "화", earth: "토", metal: "금", water: "수" };
/** 도장 기울기(design 명세 7칸). */
const STAMP_ROTATIONS = [-8, 4, -3, 6, -5];
/** 척도 스티커 구간 문구 키(1~24, 25~49, 50~74, 75~99). */
const SCALE_KEYS = ["pairScaleLow", "pairScaleMid", "pairScaleHigh", "pairScaleTop"] as const;
const SCALE_MAX_PX = 16;
const SCALE_MIN_PX = 13;
const ICON_PATH = "/icon-192.png";

/** 문장 안 첫 오행 이름에 손 동그라미를 둡니다. */
function circled(text: string, element: Element): DocumentFragment {
  const fragment = document.createDocumentFragment();
  const name = ELEMENT_NAME[element];
  const index = text.indexOf(name);
  if (index < 0) {
    fragment.append(text);
    return fragment;
  }
  const circle = document.createElement("span");
  circle.className = "circle";
  circle.textContent = name;
  fragment.append(text.slice(0, index), circle, text.slice(index + name.length));
  return fragment;
}

function renderFriend(root: HTMLElement, data: HobbyClientData, variant: Variant, pageId: string, friendId: string): void {
  const friend = resultById(data, friendId);
  const me = resultById(data, pageId);
  const link = required<HTMLAnchorElement>(root, "[data-friend-link]");
  link.href = variant.routes.resultPath(friendId);
  required<HTMLImageElement>(root, "[data-friend-image]").src = friend.image;
  required(root, "[data-friend-name]").textContent = fillCopy(uiText(data, "pairFriendName"), { hobby: friend.name });
  required(root, "[data-my-name]").textContent = fillCopy(uiText(data, "pairMyName"), { hobby: me.name });
  const percent = compatibility(variant.model.results, pageId, friendId);
  const scaleKey = SCALE_KEYS[compatibilityBand(percent)];
  const scaleText = uiText(data, scaleKey);
  required(root, "[data-percent]").textContent = String(percent);
  required(root, "[data-scale-text]").textContent = scaleText;
  required(root, "[data-scale-emoji]").textContent = uiText(data, `${scaleKey}Emoji`);
  required(root, "[data-match-sr]").textContent = `${uiText(data, "pairLabel")} ${fillCopy(uiText(data, "pairPercent"), { n: percent })} ${scaleText}`;
  required(root, "[data-pair-line]").textContent = data.pairLines[friendId] ?? "";
  mountPairSave(root, data, {
    title: uiText(data, "pairTitle"),
    friendName: fillCopy(uiText(data, "pairFriendName"), { hobby: friend.name }),
    myName: fillCopy(uiText(data, "pairMyName"), { hobby: me.name }),
    label: uiText(data, "pairLabel"),
    percent,
    ...percentParts(uiText(data, "pairPercent")),
    scale: scaleText,
    scaleEmoji: uiText(data, `${scaleKey}Emoji`),
    line: data.pairLines[friendId] ?? "",
    source: uiText(data, "imageSource"),
  }, { friend: friend.image, me: me.image, fileName: `2027-pair-${friendId}-${pageId}.png`, shareText: pairShareText(data, variant, pageId, percent) });
  // 스티커가 줄 폭을 넘으면 글자를 1px씩 줄임(최소 13px). 글꼴이 다 온 뒤에 잽니다.
  const row = required(root, "[data-match] .row");
  const scale = required(root, "[data-match] .scale");
  void document.fonts.ready.then(() => {
    for (let size = SCALE_MAX_PX; size >= SCALE_MIN_PX; size--) {
      scale.style.setProperty("--scale-size", `${size}px`);
      if (row.scrollWidth <= (row.parentElement?.clientWidth ?? Infinity)) break;
    }
  });
}

/** `pairPercent`("{n}%")의 숫자 앞 글과 뒤 글. */
function percentParts(template: string): Pick<PairImageContent, "percentBefore" | "percentAfter"> {
  const [percentBefore = "", percentAfter = ""] = template.split("{n}");
  return { percentBefore, percentAfter };
}

/**
 * 친구와 나 그림 버튼(v2, AQ5 F22): 빌드가 둔 template을 친구와 나 칸에 한 번 꺼내 붙이고 저장을 묶습니다.
 * template이 없으면(v1) 아무것도 하지 않습니다. 다시 그려도(생년월일로 같은 결과) 두 번 붙이지 않습니다.
 */
function mountPairSave(
  root: HTMLElement,
  data: HobbyClientData,
  text: Omit<PairImageContent, "url">,
  files: { readonly friend: string; readonly me: string; readonly fileName: string; readonly shareText: string | undefined },
): void {
  const template = root.querySelector<HTMLTemplateElement>("template[data-pair-save-template]");
  if (!template || root.querySelector("[data-save-pair-image]")) return;
  const content: PairImageContent = text;
  const block = template.content.firstElementChild?.cloneNode(true);
  if (!(block instanceof HTMLElement)) throw new Error("친구와 나 그림 버튼 template이 비었음");
  template.after(block);
  // 페이지가 처음 지켜본 자리 밖에 새로 붙은 글이라 따로 맞춥니다(design v2.md 2절 shrink).
  bindSlotFit(block);
  const status = required(root, "[data-save-pair-status]");
  bindSaveImage(required<HTMLButtonElement>(root, "[data-save-pair-image]"), () => drawPairImage(content, files.friend, files.me, ICON_PATH), files.fileName, (message) => {
    status.textContent = message;
  }, {
    saved: uiText(data, "savedNotice"),
    failed: uiText(data, "saveFailed"),
  }, files.shareText);
}

/**
 * 친구와 나 그림과 함께 보낼 글(AQ6 F29): writing `pairShareText`({n} 궁합 퍼센트)를 채운 문장 + 띄어쓰기 + 내 결과 공유 주소
 * (6칸 공유 버튼이 보내는 주소, 공유 표시 포함). 원고에 키가 없으면 없음(그림만 공유, AQ6-DS4).
 */
function pairShareText(data: HobbyClientData, variant: Variant, pageId: string, percent: number): string | undefined {
  const template = data.ui["pairShareText"];
  if (template === undefined || template === "") return undefined;
  return `${fillCopy(template, { n: percent })} ${new URL(variant.routes.sharedResultPath(pageId), location.origin).href}`;
}

function renderSaju(root: HTMLElement, data: HobbyClientData, variant: Variant, pageId: string, answers: readonly number[], chart: Chart): void {
  const lacking = weakestElement(chart.elements);
  const page = resultById(data, pageId);
  root.style.setProperty("--saju-glyph", `var(--color-ohaeng-${lacking}-glyph)`);
  root.style.setProperty("--saju-bg", `var(--color-ohaeng-${lacking}-bg)`);
  required(root, "[data-saju-why]").textContent = data.saju.why[lacking];

  const stamps = required(root, "[data-stamps]");
  stamps.replaceChildren(
    ...ELEMENTS.map((element, index) => {
      const stamp = document.createElement("span");
      stamp.className = element === lacking ? "stamp low" : "stamp";
      stamp.style.color = `var(--color-ohaeng-${element}-fg)`;
      stamp.style.background = `var(--color-ohaeng-${element}-bg)`;
      stamp.style.transform = `rotate(${STAMP_ROTATIONS[index] ?? 0}deg)`;
      const value = document.createElement("small");
      value.textContent = stampValue(chart.elements[element]);
      stamp.append(ELEMENT_NAME[element], value);
      return stamp;
    }),
  );
  stamps.setAttribute(
    "aria-label",
    `${ELEMENTS.map((element) => `${ELEMENT_NAME[element]} ${stampValue(chart.elements[element])}`).join(", ")}, ${uiText(data, "lackChip")} ${ELEMENT_NAME[lacking]}`,
  );

  const filled = page.element === lacking;
  required(root, "[data-saju-line]").replaceChildren(circled(filled ? data.saju.filled[lacking] : data.saju.stronger[lacking], lacking));
  const bonusBox = required(root, "[data-bonus]");
  const bonusId = filled ? null : bonusHobby(variant.model, answers, lacking, pageId);
  bonusBox.hidden = bonusId === null;
  if (bonusId !== null) {
    const bonus = resultById(data, bonusId);
    required<HTMLAnchorElement>(root, "[data-bonus-link]").href = variant.routes.resultPath(bonusId);
    required<HTMLImageElement>(root, "[data-bonus-image]").src = bonus.image;
    required(root, "[data-bonus-name]").textContent = bonus.name;
  }
  required(root, "[data-year-line]").textContent = data.saju.year[STEM_PINYIN[chart.dayStem]].text;
}

/** 누른 버튼 가까이의 알림 줄(저장은 폴라로이드 아래, 보내기는 버튼 아래). */
function setStatus(root: HTMLElement, line: "save" | "share", text: string): void {
  required(root, `[data-${line}-status]`).textContent = text;
}

export function bindResult(root: HTMLElement): void {
  const data = readClientData<HobbyClientData>(CLIENT_DATA_ID);
  const testId = rootTestId(root);
  const model = hobbyModel(testId);
  const routes = testRoutes(testId);
  const variant: Variant = { model, routes };
  const { sharedResultPath, startPath } = routes;
  const pageId = root.dataset.resultId ?? "";
  const page = resultById(data, pageId);
  const validAnswers = (answers: readonly number[]): boolean =>
    answers.length === model.questions.length && answers.every((answer, index) => answer >= 0 && answer < (model.questions[index]?.choices.length ?? 0));
  const state = resolveResultState(getSession(), readTabRecord(testId, validAnswers), { testId, resultId: pageId }, hasShareMark(location.search));
  // 생년월일을 건너뛰고 본 결과 A를 센 뒤 생년월일로 B가 되어도 A만 셉니다(spec "처음 본 순간 한 번").
  // 내 결과를 처음 볼 때 한 번 세고(테스트 id와 결과 id만 보냄), 숫자는 모든 상태에서 받아 붙입니다(D148).
  if (state.kind === "mine") recordParticipation(testId, pageId);
  void showQuizStats(root, testId, pageId);
  if (state.kind !== "mine") {
    showStates(root, { start: true, shared: state.kind === "shared" });
    if (state.kind === "shared") required<HTMLAnchorElement>(root, "[data-visitor-start]").href = startPath(pageId);
    return;
  }
  const friendId = parseFriend(location.search, new Set(data.results.map((result) => result.id)));
  const { answers } = state;
  const render = (chart: Chart | null): void => {
    showStates(root, { mine: true, birth: chart !== null, nobirth: chart === null, friend: friendId !== null });
    if (friendId !== null) renderFriend(root, data, variant, pageId, friendId);
    if (chart !== null) renderSaju(root, data, variant, pageId, answers, chart);
  };
  render(state.chart);

  const again = required(root, "[data-when='nobirth']");
  bindBirthFields(again);
  required(root, "[data-rejudge]").addEventListener("click", () => {
    const reading = readBirthFields(again);
    if (reading.kind !== "ok") {
      if (reading.kind === "empty") required(again, "[data-birth='date']").focus();
      return;
    }
    const { resultId } = judge(model, answers, weakestElement(reading.chart.elements));
    setSession({ testId, answers, chart: reading.chart, resultId });
    saveTabRecord(testId, { resultId, answers });
    if (resultId === pageId) {
      render(reading.chart);
      // 누른 버튼이 사라지므로 새로 나온 사주 칸 제목으로 초점을 옮깁니다.
      root.querySelector<HTMLElement>("[data-when='birth'] h2")?.focus();
      return;
    }
    // 앞 결과는 이제 내 결과가 아니므로, 뒤로 가기로 열면 기본이 되도록 이 주소의 공유 표시를 뗍니다.
    const here = new URL(location.href);
    here.searchParams.delete(SHARE_PARAM);
    history.replaceState(history.state, "", here);
    const path = sharedResultPath(resultId, friendId);
    navigate(path).catch(() => window.location.assign(path));
  });

  const pageUrl = new URL(sharedResultPath(pageId), location.origin).href;
  bindShareLink(required(root, "[data-share]"), pageUrl, () => fillCopy(uiText(data, "shareText"), { hobby: page.name }), shareShape(testId), (text) => setStatus(root, "share", text), {
    copied: uiText(data, "linkCopiedNotice"),
    failed: uiText(data, "linkFailed"),
  });
  const content = {
    header: uiText(data, "resultHeader"),
    groupName: page.groupName,
    name: page.name,
    scene: page.scene,
    source: uiText(data, "imageSource"),
  };
  bindSaveImage(required<HTMLButtonElement>(root, "[data-save-image]"), () => drawSaveImage(content, page.image, ICON_PATH), `2027-${pageId}.png`, (text) => setStatus(root, "save", text), {
    saved: uiText(data, "savedNotice"),
    failed: uiText(data, "saveFailed"),
  });
}
