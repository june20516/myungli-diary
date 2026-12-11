// 문장 검토 도구 브라우저 쪽(AQ2-WB3): 같은 origin iframe의 실제 페이지를 사용자처럼 몰아 상태를 만들고,
// 보이는 글을 원고 키와 맞춰 목록으로 보이며, 고친 글을 그 자리에 미리 넣고, 요청을 모아 내보냅니다.
import { testRoutes } from "../config/routes.ts";
import { createCopyMatcher, type CopyMatcher } from "./copy-index.ts";
import { REQUEST_KINDS, REQUEST_KIND_LABEL, toJson, toMarkdown, type RequestKind, type ReviewItem } from "./export.ts";
import { chooseStore, STORE_WHERE_LABEL, type ReviewStore, type StoredReviewItem } from "./store.ts";
import { REVIEW_DATA_ID, type ReviewPageData } from "./client-data.ts";
import { defaultFriend, planFlow, reviewStates, stepFriend, type FlowPlan, type ReviewState } from "./plan.ts";
import { PAIR_STATE_ID } from "./pair-list.ts";
import { bindPairView, type PairView } from "./pair-view.ts";
import { currentCopy, DEFAULT_REVIEW_VIEW, groupByKey, isReviewView, REVIEW_VIEW_LABEL, REVIEW_VIEWS, requestKeys, requestsForKeys, requestTrail, shownInView, type ReviewView } from "./trail.ts";
import { trailElement } from "./trail-view.ts";
import { unbindPhrases } from "../text/phrase.ts";

/** 상태 하나를 만드는 데 기다리는 최대 시간(문항 12개 움직임 포함). */
const STEP_TIMEOUT_MS = 15_000;
/** 화면이 다 그려진 뒤(등장 움직임) 글을 읽기까지. */
const SETTLE_MS = 1_800;
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEMPLATE", "NOSCRIPT", "svg", "SVG", "PATH", "path"]);
const ATTRIBUTES = ["placeholder", "aria-label"] as const;

interface Found {
  readonly element: HTMLElement;
  /** 속성 글이면 그 속성 이름. */
  readonly attribute: (typeof ATTRIBUTES)[number] | null;
  readonly text: string;
  readonly keys: readonly string[];
}

/** 화면 문장 목록에 그린 줄 하나. 요청이 바뀌면 자취 칸만 다시 채웁니다. */
interface ShownLine {
  readonly li: HTMLLIElement;
  readonly entry: Found;
  readonly trailSlot: HTMLElement;
}

function required<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`${selector}가 없음`);
  return element;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms));

async function waitFor<T>(read: () => T | null | undefined | false, what: string, timeoutMs = STEP_TIMEOUT_MS): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = read();
    if (value) return value;
    if (Date.now() > deadline) throw new Error(`기다리다 멈춤: ${what}`);
    await sleep(100);
  }
}

/** iframe 안 요소는 다른 realm이라 instanceof HTMLElement가 거짓입니다. 그 문서 창의 생성자로 봅니다. */
const isShown = (element: Element): boolean => {
  const view = element.ownerDocument.defaultView;
  if (!view || !(element instanceof view.HTMLElement) || element.closest("[hidden]")) return false;
  return element.getClientRects().length > 0 && view.getComputedStyle(element).visibility !== "hidden";
};

/** 보이는 글 요소와 속성을 원고 키와 맞춥니다. 같은 키가 조상과 자손에 다 걸리면 가장 안쪽만 남깁니다. */
function scan(doc: Document, matcher: CopyMatcher): Found[] {
  const found: Found[] = [];
  for (const element of doc.body.querySelectorAll<HTMLElement>("*")) {
    if (SKIP_TAGS.has(element.tagName) || !isShown(element)) continue;
    // 화면용 원고의 구 묶음(U+00A0)은 원고와 견주고 요청에 남길 때 보통 띄어쓰기로 되돌립니다(design v2.md 6절).
    const text = unbindPhrases(element.innerText).trim();
    const keys = text === "" ? [] : matcher.match(text);
    if (keys.length > 0) found.push({ element, attribute: null, text, keys });
    for (const attribute of ATTRIBUTES) {
      const raw = element.getAttribute(attribute);
      const value = raw === null ? null : unbindPhrases(raw);
      const attributeKeys = value ? matcher.match(value) : [];
      if (value && attributeKeys.length > 0) found.push({ element, attribute, text: value, keys: attributeKeys });
    }
  }
  const sameKeys = (a: Found, b: Found): boolean => a.keys.join() === b.keys.join();
  return found.filter(
    (entry) => entry.attribute !== null || !found.some((other) => other !== entry && other.attribute === null && sameKeys(other, entry) && entry.element.contains(other.element)),
  );
}

/** 요소 글을 바꿉니다. 빗금 줄(span.slash-line)은 줄마다 다시 만들고, 그 밖은 직접 글 노드만 바꿔 아이콘과 밑줄 같은 자식은 남깁니다. */
function setText(entry: Found, text: string): void {
  const { element } = entry;
  if (entry.attribute) {
    element.setAttribute(entry.attribute, text);
    return;
  }
  const slash = [...element.children].filter((child) => child.classList.contains("slash-line"));
  if (slash.length > 0) {
    const template = slash[0];
    slash.forEach((line) => line.remove());
    for (const line of text.split("/").reverse()) {
      const span = template?.cloneNode(false) as HTMLElement;
      span.textContent = line;
      element.prepend(span);
    }
    return;
  }
  const textNodes = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim() !== "");
  const [first, ...rest] = textNodes;
  if (!first) {
    element.textContent = text;
    return;
  }
  first.textContent = text;
  rest.forEach((node) => node.remove());
}

/** 글이 잘렸는지(실제 그린 크기). 자리가 넘침을 감추거나(overflow) 줄 수를 막을 때(line-clamp)만 잘릴 수 있고, 그 밖은 줄이 늘어날 뿐입니다. */
function overflows(element: HTMLElement): boolean {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  if (!style) return false;
  const clips = style.overflow !== "visible" || style.getPropertyValue("-webkit-line-clamp") !== "none";
  return clips && (element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1);
}

/**
 * iframe 안 페이지의 화면 전환(view transition)을 끄고 바로 바꿉니다. Chromium 159(2026-12 Playwright 번들)는 iframe 안
 * view transition에서 탭이 멈춥니다(Chrome 158은 정상, #1622 확인). 검토는 문장만 보므로 전환 효과가 없어도 됩니다.
 * Astro ClientRouter는 옮길 때마다 `document.startViewTransition`을 불러 문서가 열린 뒤 덮어도 듣습니다.
 */
function skipViewTransitions(doc: Document): void {
  const start = (update?: () => unknown): ViewTransition => {
    const done = Promise.resolve()
      .then(() => update?.())
      .then(() => undefined);
    return { updateCallbackDone: done, ready: done, finished: done, skipTransition: () => undefined, types: new Set<string>() } as unknown as ViewTransition;
  };
  Object.defineProperty(doc, "startViewTransition", { configurable: true, value: start });
}

export function bindReview(root: HTMLElement): void {
  const data = JSON.parse(required<HTMLScriptElement>(document, `#${REVIEW_DATA_ID}`).textContent ?? "null") as ReviewPageData;
  const routes = testRoutes(data.testId);
  const matcher = createCopyMatcher(data.copy);
  const states = reviewStates(data.testId, data.questionCount);
  const frame = required<HTMLIFrameElement>(root, "[data-review-frame]");
  const stateSelect = required<HTMLSelectElement>(root, "[data-review-state]");
  const resultSelect = required<HTMLSelectElement>(root, "[data-review-result]");
  const friendField = required<HTMLElement>(root, "[data-review-friend-field]");
  const friendSelect = required<HTMLSelectElement>(root, "[data-review-friend]");
  const resultIds = data.results.map((result) => result.id);
  const viewportSelect = required<HTMLSelectElement>(root, "[data-review-viewport]");
  const status = required<HTMLElement>(root, "[data-review-status]");
  const list = required<HTMLOListElement>(root, "[data-review-list]");
  const itemList = required<HTMLOListElement>(root, "[data-review-items]");
  const count = required<HTMLElement>(root, "[data-review-count]");
  const where = required<HTMLElement>(root, "[data-review-where]");
  const clearButton = required<HTMLButtonElement>(root, "[data-review-clear]");
  const modeButton = required<HTMLButtonElement>(root, "[data-review-pairs-toggle]");
  const pairsSection = required<HTMLElement>(root, "[data-review-pairs]");
  const viewSelect = required<HTMLSelectElement>(root, "[data-review-view]");
  const emptyNote = required<HTMLElement>(root, "[data-review-empty]");
  let items: StoredReviewItem[] = [];
  let store: ReviewStore | null = null;
  let current: ReviewState | undefined;
  /** 친구 결과를 직접 고르기 전에는 결과를 바꿀 때 기본 친구(내 결과와 다른 첫 결과)를 따라갑니다. */
  let friendPicked = false;
  /** 짝 문장 목록(빠른 검토). 짝 문장이 있는 테스트(신년 취미)에만 있습니다. */
  let pairView: PairView | null = null;
  /** 화면 문장 목록에 지금 그린 줄. */
  let shownLines: ShownLine[] = [];

  for (const state of states) stateSelect.append(new Option(state.label, state.id));
  for (const view of REVIEW_VIEWS) viewSelect.append(new Option(REVIEW_VIEW_LABEL[view], view));
  viewSelect.value = DEFAULT_REVIEW_VIEW;
  const currentView = (): ReviewView => (isReviewView(viewSelect.value) ? viewSelect.value : DEFAULT_REVIEW_VIEW);

  const selectedState = (): ReviewState | undefined => states.find((entry) => entry.id === stateSelect.value);
  /** 친구 링크로 와서 푸는 상태인지(친구 결과 칸을 이때만 보임). */
  const isFriendState = (state: ReviewState | undefined): boolean => state?.kind === "flow" && state.friend;
  const syncFriendField = (): void => {
    friendField.hidden = !isFriendState(selectedState());
  };

  const setStatus = (text: string, error = false): void => {
    status.textContent = text;
    status.toggleAttribute("data-error", error);
  };

  const applyViewport = (): void => {
    const [width, height] = viewportSelect.value.split("x").map(Number);
    frame.width = String(width);
    frame.height = String(height);
  };

  const frameDoc = (): Document => {
    const doc = frame.contentDocument;
    if (!doc) throw new Error("iframe 문서가 없음");
    return doc;
  };

  const load = (url: string): Promise<void> =>
    new Promise((resolve) => {
      frame.addEventListener(
        "load",
        () => {
          if (frame.contentDocument) skipViewTransitions(frame.contentDocument);
          resolve();
        },
        { once: true },
      );
      frame.src = url;
    });

  const click = async (selector: string): Promise<void> => {
    const element = await waitFor(() => {
      const found = frameDoc().querySelector<HTMLElement>(selector);
      return found && isShown(found) && !(found as HTMLButtonElement).disabled ? found : null;
    }, selector);
    element.click();
  };

  /** 시작부터 문항 upTo 앞까지 답하고, upTo가 문항 수면 생년월일 장, result면 생년월일을 넣거나 건너뛰고 결과까지. */
  const runFlow = async (plan: FlowPlan, upTo: number | "result", friendId: string | null): Promise<void> => {
    await load(routes.startPath(friendId));
    await click("[data-view='start'] [data-go]");
    const last = upTo === "result" ? plan.answers.length : upTo;
    for (let index = 0; index < last; index += 1) {
      await click(`[data-question='${index}']:not([hidden]) [data-option='${plan.answers[index] ?? 0}']`);
      if (index + 1 < last || upTo === "result") {
        await waitFor(() => {
          const question = frameDoc().querySelector(`[data-question='${index}']`);
          return question !== null && !isShown(question);
        }, `문항 ${index + 1} 넘김`);
      }
    }
    if (upTo !== "result") {
      if (upTo < plan.answers.length) await waitFor(() => frameDoc().querySelector(`[data-question='${upTo}']:not([hidden])`), `문항 ${upTo + 1}`);
      else await waitFor(() => frameDoc().querySelector("[data-view='about']:not([hidden])"), "생년월일 장");
      return;
    }
    await waitFor(() => frameDoc().querySelector("[data-view='about']:not([hidden])"), "생년월일 장");
    if (plan.birthDate === null) {
      await click("[data-view='about'] [data-about-skip]");
      return;
    }
    fillBirth("[data-view='about']", plan.birthDate);
    await click("[data-view='about'] [data-about-next]");
  };

  /** 생년월일 칸 묶음(scope 선택자 안)에 날짜를 넣고 시각은 "모름"으로 둡니다. */
  const fillBirth = (scope: string, birthDate: string): void => {
    const doc = frameDoc();
    const date = required<HTMLInputElement>(doc, `${scope} [data-birth='date']`);
    date.value = birthDate;
    date.dispatchEvent(new Event("input", { bubbles: true }));
    const unknown = required<HTMLInputElement>(doc, `${scope} [data-birth='unknown']`);
    if (!unknown.checked) unknown.click();
  };

  /**
   * 생년월일은 페이지 메모리에만 있어, 결과로 갈 때 ClientRouter 대신 일반 이동이 되면(결과 HTML을 fetch로 못 받는 환경, #1639)
   * 결과지가 생년월일 없이 열립니다. 그러면 결과지의 생년월일 칸에 같은 날짜를 넣어 다시 판정합니다(같은 답과 생년월일이라 같은 결과).
   */
  const ensureBirth = async (birthDate: string): Promise<void> => {
    const shown = (selector: string): boolean => [...frameDoc().querySelectorAll(selector)].some(isShown);
    // 결과 스크립트가 둘 중 하나를 보일 때까지 기다린 뒤 판단합니다.
    const view = await waitFor(() => (shown("[data-when='birth']") ? "birth" : shown("[data-when='nobirth']") ? "nobirth" : null), "결과지 생년월일 칸");
    if (view === "birth") return;
    fillBirth("[data-when='nobirth']", birthDate);
    await click("[data-when='nobirth'] [data-rejudge]");
    await waitFor(() => (shown("[data-when='birth']") ? true : null), "생년월일 반영 결과");
  };

  const waitResult = (resultId: string): Promise<Element> => waitFor(() => frameDoc().querySelector(`[data-result-id='${resultId}']`), `결과 ${resultId}`);

  const open = async (state: ReviewState, resultId: string): Promise<void> => {
    const zeros: FlowPlan = { answers: Array.from({ length: data.questionCount }, () => 0), birthDate: null };
    switch (state.kind) {
      case "start":
        await load(routes.testPath);
        return;
      case "question":
        await runFlow(zeros, state.index, null);
        return;
      case "birth":
        await runFlow(zeros, data.questionCount, null);
        return;
      case "result":
        await load(state.shared ? routes.sharedResultPath(resultId) : routes.resultPath(resultId));
        await waitResult(resultId);
        return;
      case "flow": {
        const plan = planFlow(data.testId, resultId, state.birthCase);
        if (!plan) throw new Error("이 결과로는 이 상태를 만들 답을 찾지 못함. 다른 결과를 고르세요");
        await runFlow(plan, "result", state.friend ? friendSelect.value : null);
        await waitResult(resultId);
        if (plan.birthDate !== null) await ensureBirth(plan.birthDate);
      }
    }
  };

  /** 저장소 일을 하고 목록을 다시 그립니다. 실패하면 상태 줄에 알립니다. */
  const withStore = async (what: string, work: (ready: ReviewStore) => Promise<void>): Promise<boolean> => {
    if (store === null) {
      setStatus("저장 위치를 확인하는 중이라 잠시 뒤 다시 해 주세요", true);
      return false;
    }
    try {
      await work(store);
      renderItems();
      return true;
    } catch (error) {
      setStatus(`${what} 실패: ${error instanceof Error ? error.message : String(error)}`, true);
      return false;
    }
  };

  /** 모은 요청: 원고 키별로 이전, 요청(요청마다 빼기), 지금 자취. 지금은 원고 문장입니다(치환 자리는 틀 그대로). */
  function renderItems(): void {
    pairView?.update(items);
    refreshTrails();
    count.textContent = String(items.length);
    itemList.replaceChildren(
      ...groupByKey(items).map((group) => {
        const li = document.createElement("li");
        li.setAttribute("data-review-item", "");
        const head = document.createElement("div");
        head.className = "review-key";
        const places = [...new Set(group.items.map((item) => `${item.state}${item.resultId ? ` | ${item.resultId}` : ""}`))];
        head.textContent = `${group.key} | ${places.join(", ")}`;
        const keys = requestKeys(group);
        const trail = requestTrail(keys, group.items, currentCopy(keys, matcher), matcher);
        li.append(head);
        if (trail !== null) {
          li.append(
            trailElement(trail, {
              remove: (item) => {
                void withStore("빼기", async (ready) => {
                  await ready.remove(item.id);
                  items = items.filter((other) => other.id !== item.id);
                });
              },
            }),
          );
        }
        return li;
      }),
    );
  }

  /** 화면 문장 목록의 자취 칸을 지금 요청으로 다시 채웁니다(지금은 화면에서 읽은 글). */
  function refreshTrails(): void {
    for (const { entry, trailSlot } of shownLines) {
      const trail = requestTrail(entry.keys, items, entry.text, matcher);
      trailSlot.replaceChildren(...(trail === null ? [] : [trailElement(trail)]));
    }
  }

  /** 보기에 맞는 줄만 보입니다. 요청을 넣은 직후에는 부르지 않아 보던 줄이 사라지지 않습니다. */
  function applyView(): void {
    const view = currentView();
    let visible = 0;
    for (const { li, entry } of shownLines) {
      li.hidden = !shownInView(view, requestsForKeys(entry.keys, items).length);
      if (!li.hidden) visible += 1;
    }
    emptyNote.hidden = shownLines.length === 0 || visible > 0;
    emptyNote.textContent = `이 화면에 "${REVIEW_VIEW_LABEL[view]}" 보기에 맞는 문장이 없습니다. 보기를 바꾸면 다른 문장이 보입니다.`;
  }

  const highlight = (element: HTMLElement): void => {
    for (const marked of frameDoc().querySelectorAll("[data-review-highlight]")) marked.removeAttribute("data-review-highlight");
    element.setAttribute("data-review-highlight", "");
    element.scrollIntoView({ block: "center" });
  };

  const renderFound = (found: readonly Found[], state: ReviewState, resultId: string | null): void => {
    shownLines = [];
    list.replaceChildren(
      ...found.map((entry) => {
        const li = document.createElement("li");
        li.className = "review-li";
        const key = document.createElement("div");
        key.className = "review-key";
        key.textContent = `${entry.keys.join(", ")}${entry.attribute ? ` (${entry.attribute})` : ""}`;
        const flag = document.createElement("span");
        flag.className = "review-flag";
        flag.textContent = "넘침";
        flag.hidden = !overflows(entry.element);
        key.append(flag);
        const original = document.createElement("div");
        original.textContent = entry.text;
        original.addEventListener("click", () => highlight(entry.element));
        const kind = document.createElement("select");
        for (const value of REQUEST_KINDS) kind.append(new Option(REQUEST_KIND_LABEL[value], value));
        const text = document.createElement("textarea");
        text.value = entry.text;
        text.setAttribute("aria-label", "새 문장");
        const memo = document.createElement("textarea");
        memo.placeholder = "메모(재생성 방향, 피드백)";
        memo.setAttribute("aria-label", "메모");
        const add = document.createElement("button");
        add.type = "button";
        add.textContent = "요청에 넣기";
        const syncKind = (): void => {
          text.hidden = kind.value !== "edit";
        };
        kind.addEventListener("change", syncKind);
        text.addEventListener("input", () => {
          setText(entry, text.value);
          flag.hidden = !overflows(entry.element);
          highlight(entry.element);
        });
        add.addEventListener("click", () => {
          const item: ReviewItem = {
            testId: data.testId,
            key: entry.keys.join(", "),
            state: state.id,
            resultId,
            original: entry.text,
            kind: kind.value as RequestKind,
            text: kind.value === "edit" ? text.value : "",
            memo: memo.value,
          };
          void withStore("요청 넣기", async (ready) => {
            items = [...items, await ready.add(item)];
          }).then((done) => {
            if (done && store) setStatus(`${entry.keys[0] ?? ""} 요청을 넣었습니다(${STORE_WHERE_LABEL[store.where]})`);
          });
        });
        const row = document.createElement("div");
        row.className = "row";
        row.append(kind, add);
        const trailSlot = document.createElement("div");
        trailSlot.className = "review-trail-slot";
        li.append(key, original, trailSlot, text, memo, row);
        syncKind();
        shownLines.push({ li, entry, trailSlot });
        return li;
      }),
    );
  };

  const go = async (): Promise<void> => {
    const state = selectedState();
    if (!state) return;
    current = state;
    const resultId = state.kind === "result" || state.kind === "flow" ? resultSelect.value : null;
    applyViewport();
    list.replaceChildren();
    shownLines = [];
    emptyNote.hidden = true;
    setStatus(`${state.label} 여는 중`);
    try {
      await open(state, resultSelect.value);
      await sleep(SETTLE_MS);
      const doc = frameDoc();
      const style = doc.createElement("style");
      style.textContent = "[data-review-highlight] { outline: 3px solid #ff3b30 !important; outline-offset: 2px; }";
      doc.head.append(style);
      const found = scan(doc, matcher);
      renderFound(found, state, resultId);
      refreshTrails();
      applyView();
      setStatus(`${state.label}: 문장 ${found.length}개`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error), true);
    }
  };

  const copy = (text: string, what: string): void => {
    navigator.clipboard.writeText(text).then(
      () => setStatus(`${what}를 복사했습니다(${items.length}개)`),
      () => setStatus(`${what} 복사 실패`, true),
    );
  };

  // 상태 만들기가 겹치면 iframe을 서로 몰게 되므로 한 번에 하나만 돌리고, 도는 중 들어온 요청은 끝난 뒤 한 번 더 그립니다.
  let running = false;
  let queued = false;
  const requestGo = async (): Promise<void> => {
    if (running) {
      queued = true;
      return;
    }
    running = true;
    try {
      do {
        queued = false;
        await go();
      } while (queued);
    } finally {
      running = false;
    }
  };

  /** 친구 결과를 바꾸면, 친구 상태를 연 뒤라면 그 짝으로 다시 그립니다. */
  const pickFriend = (friendId: string): void => {
    friendSelect.value = friendId;
    friendPicked = true;
    if (current && isFriendState(selectedState())) void requestGo();
  };

  required<HTMLButtonElement>(root, "[data-review-go]").addEventListener("click", () => void requestGo());
  viewportSelect.addEventListener("change", () => {
    if (current) void requestGo();
  });
  stateSelect.addEventListener("change", syncFriendField);
  resultSelect.addEventListener("change", () => {
    if (!friendPicked) friendSelect.value = defaultFriend(resultIds, resultSelect.value);
  });
  friendSelect.addEventListener("change", () => pickFriend(friendSelect.value));
  for (const button of root.querySelectorAll<HTMLButtonElement>("[data-review-friend-step]")) {
    const step = button.dataset.reviewFriendStep === "-1" ? -1 : 1;
    button.addEventListener("click", () => pickFriend(stepFriend(resultIds, friendSelect.value, step)));
  }
  /** 화면 보기와 짝 문장 목록을 오갑니다. 목록에서는 iframe과 이 화면의 문장 칸을 감추고 모은 요청 칸은 둡니다. */
  const setMode = (mode: "screen" | "pairs"): void => {
    root.dataset.reviewMode = mode;
    pairsSection.hidden = mode !== "pairs";
    modeButton.textContent = mode === "pairs" ? "화면 보기로" : "짝 문장 목록(빠른 검토)";
    modeButton.setAttribute("aria-pressed", String(mode === "pairs"));
  };
  if (data.pairs.length > 0) {
    pairView = bindPairView({
      root: pairsSection,
      testId: data.testId,
      pairs: data.pairs,
      results: data.results,
      matcher,
      view: currentView,
      add: (item) =>
        withStore("요청 넣기", async (ready) => {
          items = [...items, await ready.add(item)];
        }).then((done) => {
          if (done && store) setStatus(`${item.key} 요청을 넣었습니다(${STORE_WHERE_LABEL[store.where]})`);
          return done;
        }),
      // 기존 친구 링크 상태를 그 내 결과와 친구 결과로 엽니다.
      openScreen: (mine, friend) => {
        setMode("screen");
        stateSelect.value = PAIR_STATE_ID;
        resultSelect.value = mine;
        friendSelect.value = friend;
        friendPicked = true;
        syncFriendField();
        void requestGo();
      },
    });
    modeButton.hidden = false;
    modeButton.addEventListener("click", () => setMode(root.dataset.reviewMode === "pairs" ? "screen" : "pairs"));
  }
  setMode("screen");
  viewSelect.addEventListener("change", () => {
    applyView();
    pairView?.refilter();
  });
  required<HTMLButtonElement>(root, "[data-review-copy-md]").addEventListener("click", () => copy(toMarkdown(items), "Markdown"));
  required<HTMLButtonElement>(root, "[data-review-copy-json]").addEventListener("click", () => copy(toJson(items), "JSON"));
  // 모두 지우기는 이 브라우저 저장소에서만 둡니다. artifact DB는 여러 사람이 함께 쓰므로 항목마다 빼기만 둡니다.
  clearButton.addEventListener("click", () => {
    void withStore("모두 지우기", async (ready) => {
      for (const item of items) await ready.remove(item.id);
      items = [];
    });
  });
  friendSelect.value = defaultFriend(resultIds, resultSelect.value);
  syncFriendField();
  applyViewport();
  renderItems();
  where.textContent = "저장 위치: 확인 중";
  void chooseStore(data.testId, globalThis, localStorage).then(async (chosen) => {
    store = chosen;
    where.textContent = `저장 위치: ${STORE_WHERE_LABEL[chosen.where]}`;
    root.dataset.reviewStore = chosen.where;
    clearButton.hidden = chosen.where === "db";
    try {
      items = await chosen.list();
      renderItems();
      applyView();
      pairView?.refilter();
    } catch (error) {
      setStatus(`요청 목록 읽기 실패: ${error instanceof Error ? error.message : String(error)}`, true);
    }
  });
}
