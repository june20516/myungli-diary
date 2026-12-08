// 결과지 상태별 칸(메모 3절, 3-1절, 4절): 기본 위에 친구가 보냄, 또는 내 결과(생년월일 건너뜀과 새로 고침이면 사주 칸이 입력 권유)와 친구와 나를 얹습니다.
import { navigate } from "astro:transitions/client";
import { ELEMENTS, STEM_PINYIN, weakestElement, type Chart, type Element } from "@myungli/saju";
import { bonusHobby, compatibility, compatibilityBand, judge, parseFriend } from "@myungli/self-test";
import { SHARE_PARAM, hasShareMark, testRoutes } from "../config/routes.ts";
import { CLIENT_DATA_ID, TEST_ID, type HobbyClientData } from "../tests/new-year-hobby/client-data.ts";
import { MODEL } from "../tests/new-year-hobby/model.ts";
import { fillCopy } from "../text/josa.ts";
import { bindBirthFields, readBirthFields } from "./birth-fields.ts";
import { readClientData, resultById, uiText } from "./client-data.ts";
import { resolveResultState } from "./result-state.ts";
import { drawSaveImage } from "./save-image.ts";
import { getSession, readTabRecord, saveTabRecord, setSession } from "./session.ts";
import { shareImage, shareLink } from "./share.ts";
import { stampValue } from "./format.ts";

const { resultPath, sharedResultPath, startPath } = testRoutes(TEST_ID);

/** 도장과 문장에 쓰는 오행 이름(목, 화, 토, 금, 수). */
const ELEMENT_NAME: Readonly<Record<Element, string>> = { wood: "목", fire: "화", earth: "토", metal: "금", water: "수" };
/** 도장 기울기(design 명세 7칸). */
const STAMP_ROTATIONS = [-8, 4, -3, 6, -5];
/** 척도 스티커 구간 문구 키(1~24, 25~49, 50~74, 75~99). */
const SCALE_KEYS = ["pairScaleLow", "pairScaleMid", "pairScaleHigh", "pairScaleTop"] as const;
const SCALE_MAX_PX = 16;
const SCALE_MIN_PX = 13;
const ICON_PATH = "/icon-192.png";

function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`결과지에 ${selector}가 없음`);
  return element;
}

function show(root: ParentNode, flags: Readonly<Record<string, boolean>>): void {
  for (const element of root.querySelectorAll<HTMLElement>("[data-when]")) {
    element.hidden = !flags[element.dataset.when ?? ""];
  }
}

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

function renderFriend(root: HTMLElement, data: HobbyClientData, pageId: string, friendId: string): void {
  const friend = resultById(data, friendId);
  const me = resultById(data, pageId);
  const link = required<HTMLAnchorElement>(root, "[data-friend-link]");
  link.href = resultPath(friendId);
  required<HTMLImageElement>(root, "[data-friend-image]").src = friend.image;
  required(root, "[data-friend-name]").textContent = fillCopy(uiText(data, "pairFriendName"), { hobby: friend.name });
  required(root, "[data-my-name]").textContent = fillCopy(uiText(data, "pairMyName"), { hobby: me.name });
  const percent = compatibility(MODEL.results, pageId, friendId);
  const scaleKey = SCALE_KEYS[compatibilityBand(percent)];
  const scaleText = uiText(data, scaleKey);
  required(root, "[data-percent]").textContent = String(percent);
  required(root, "[data-scale-text]").textContent = scaleText;
  required(root, "[data-scale-emoji]").textContent = uiText(data, `${scaleKey}Emoji`);
  required(root, "[data-match-sr]").textContent = `${uiText(data, "pairLabel")} ${fillCopy(uiText(data, "pairPercent"), { n: percent })} ${scaleText}`;
  required(root, "[data-pair-line]").textContent = data.pairLines[friendId] ?? "";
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

function renderSaju(root: HTMLElement, data: HobbyClientData, pageId: string, answers: readonly number[], chart: Chart): void {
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
  const bonusId = filled ? null : bonusHobby(MODEL, answers, lacking, pageId);
  bonusBox.hidden = bonusId === null;
  if (bonusId !== null) {
    const bonus = resultById(data, bonusId);
    required<HTMLAnchorElement>(root, "[data-bonus-link]").href = resultPath(bonusId);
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
  const pageId = root.dataset.resultId ?? "";
  const page = resultById(data, pageId);
  const validAnswers = (answers: readonly number[]): boolean =>
    answers.length === MODEL.questions.length && answers.every((answer, index) => answer >= 0 && answer < (MODEL.questions[index]?.choices.length ?? 0));
  const state = resolveResultState(getSession(), readTabRecord(TEST_ID, validAnswers), pageId, hasShareMark(location.search));
  if (state.kind !== "mine") {
    show(root, { start: true, shared: state.kind === "shared" });
    if (state.kind === "shared") required<HTMLAnchorElement>(root, "[data-visitor-start]").href = startPath(pageId);
    return;
  }
  const friendId = parseFriend(location.search, new Set(data.results.map((result) => result.id)));
  const { answers } = state;
  const render = (chart: Chart | null): void => {
    show(root, { mine: true, birth: chart !== null, nobirth: chart === null, friend: friendId !== null });
    if (friendId !== null) renderFriend(root, data, pageId, friendId);
    if (chart !== null) renderSaju(root, data, pageId, answers, chart);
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
    const { resultId } = judge(MODEL, answers, weakestElement(reading.chart.elements));
    setSession({ answers, chart: reading.chart, resultId });
    saveTabRecord(TEST_ID, { resultId, answers });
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
    void navigate(sharedResultPath(resultId, friendId));
  });

  const pageUrl = new URL(sharedResultPath(pageId), location.origin).href;
  const shareResult = (text: string): void => {
    shareLink(pageUrl, text)
      .then((outcome) => {
        if (outcome === "copied") setStatus(root, "share", uiText(data, "linkCopiedNotice"));
      })
      // 공유 시트도 클립보드도 안 되면 주소창 주소를 복사하라고 알립니다(주소창에도 공유 표시가 붙어 있음).
      .catch(() => setStatus(root, "share", uiText(data, "linkFailed")));
  };
  required(root, "[data-share]").addEventListener("click", () => shareResult(fillCopy(uiText(data, "shareText"), { hobby: page.name })));
  const saveButton = required<HTMLButtonElement>(root, "[data-save-image]");
  saveButton.addEventListener("click", () => {
    saveButton.disabled = true;
    const content = {
      header: uiText(data, "resultHeader"),
      groupName: page.groupName,
      name: page.name,
      scene: page.scene,
      source: uiText(data, "imageSource"),
    };
    drawSaveImage(content, page.image, ICON_PATH)
      .then((blob) => shareImage(blob, `2027-${pageId}.png`))
      .then((outcome) => {
        if (outcome !== "cancelled") setStatus(root, "save", uiText(data, "savedNotice"));
      })
      .catch(() => setStatus(root, "save", uiText(data, "saveFailed")))
      .finally(() => {
        saveButton.disabled = false;
      });
  });
}
