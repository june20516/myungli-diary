// 문장 검토 도구 짝 문장 목록 화면(빠른 검토): 화면 흐름을 타지 않고 짝 문장을 표로 보이며, 행마다 요청을 남기고 실제 화면으로 엽니다.
// 거르기와 요청 문서 모양은 pair-list.ts, 저장은 harness가 넘기는 add(store.ts)입니다. 작업용 도구라 화면 글은 writing 원고가 아닙니다.
import type { CopyMatcher } from "./copy-index.ts";
import { REQUEST_KINDS, REQUEST_KIND_LABEL, type RequestKind, type ReviewItem } from "./export.ts";
import { filterPairRows, pairRequest, pairRows, requestSummary, requestsByKey, type PairLine, type PairRow } from "./pair-list.ts";
import type { StoredReviewItem } from "./store.ts";
import { requestTrail, type ReviewView } from "./trail.ts";
import { trailElement } from "./trail-view.ts";

export interface PairViewOptions {
  readonly root: HTMLElement;
  readonly testId: string;
  readonly pairs: readonly PairLine[];
  readonly results: readonly { readonly id: string; readonly name: string }[];
  /** 지금 원고(자취의 같음 판정). */
  readonly matcher: CopyMatcher;
  /** 지금 보기(위 막대의 보기 선택, 화면 문장 목록과 같음). */
  readonly view: () => ReviewView;
  /** 요청을 저장합니다. 성공하면 true(목록 갱신은 harness가 update로). */
  readonly add: (item: ReviewItem) => Promise<boolean>;
  /** 그 짝을 화면 흐름(친구 링크 상태)으로 그립니다. */
  readonly openScreen: (mine: string, friend: string) => void;
}

export interface PairView {
  /** 저장된 요청이 바뀌면 부릅니다. 행의 요청 표시와 자취만 고치고, 보기 거르기는 다음 거르기 때 반영합니다(보던 행이 사라지지 않게). */
  update(items: readonly StoredReviewItem[]): void;
  /** 보기가 바뀌면 다시 거릅니다. */
  refilter(): void;
}

function required<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`${selector}가 없음`);
  return element;
}

const button = (text: string, data: string): HTMLButtonElement => {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = text;
  element.setAttribute(data, "");
  return element;
};

export function bindPairView(options: PairViewOptions): PairView {
  const { root, testId, pairs, results, matcher } = options;
  const resultIds = results.map((result) => result.id);
  const names = new Map(results.map((result) => [result.id, result.name]));
  const nameOf = (id: string): string => names.get(id) ?? id;
  const mineSelect = required<HTMLSelectElement>(root, "[data-pairs-mine]");
  const search = required<HTMLInputElement>(root, "[data-pairs-search]");
  const count = required<HTMLElement>(root, "[data-pairs-count]");
  const table = required<HTMLTableElement>(root, "[data-pairs-table]");
  let items: readonly StoredReviewItem[] = [];
  /** 그린 행의 요청 표시 칸과 문장 칸(원고 키별, 한 키가 여러 행이면 모두). */
  let badges = new Map<string, HTMLElement[]>();
  let lines = new Map<string, { readonly cell: HTMLElement; readonly row: PairRow }[]>();

  mineSelect.append(new Option("전체", ""), ...results.map((result) => new Option(`${result.name} (${result.id})`, result.id)));

  const fillBadge = (badge: HTMLElement, key: string, byKey: ReadonlyMap<string, readonly StoredReviewItem[]>): void => {
    const summary = requestSummary(byKey.get(key) ?? []);
    badge.textContent = summary;
    badge.hidden = summary === "";
  };

  /** 문장 칸: 요청이 없으면 짝 문장, 있으면 이전, 요청, 지금 자취(지금은 원고의 짝 문장). */
  const fillLine = (cell: HTMLElement, row: PairRow): void => {
    const trail = requestTrail([row.key], items, row.original, matcher);
    if (trail === null) cell.textContent = row.original;
    else cell.replaceChildren(trailElement(trail));
  };

  /** 행 아래에 펼치는 요청 칸. 화면 흐름의 문장 목록과 같은 종류, 새 문장, 메모입니다. */
  const editorRow = (row: PairRow, toggle: HTMLButtonElement): HTMLTableRowElement => {
    const tr = document.createElement("tr");
    tr.className = "pair-editor";
    tr.setAttribute("data-pair-editor", "");
    const td = document.createElement("td");
    td.colSpan = 5;
    const kind = document.createElement("select");
    kind.setAttribute("aria-label", "요청 종류");
    for (const value of REQUEST_KINDS) kind.append(new Option(REQUEST_KIND_LABEL[value], value));
    const text = document.createElement("textarea");
    text.value = row.original;
    text.setAttribute("aria-label", "새 문장");
    const memo = document.createElement("textarea");
    memo.placeholder = "메모(재생성 방향, 피드백)";
    memo.setAttribute("aria-label", "메모");
    const add = button("요청에 넣기", "data-pair-add");
    const close = button("닫기", "data-pair-close");
    const syncKind = (): void => {
      text.hidden = kind.value !== "edit";
    };
    kind.addEventListener("change", syncKind);
    close.addEventListener("click", () => {
      tr.remove();
      toggle.setAttribute("aria-expanded", "false");
    });
    add.addEventListener("click", () => {
      add.disabled = true;
      void options.add(pairRequest(testId, row, kind.value as RequestKind, text.value, memo.value)).then((done) => {
        add.disabled = false;
        if (!done) return;
        tr.remove();
        toggle.setAttribute("aria-expanded", "false");
      });
    });
    const actions = document.createElement("div");
    actions.className = "row";
    actions.append(kind, add, close);
    td.append(text, memo, actions);
    tr.append(td);
    syncKind();
    return tr;
  };

  const rowElement = (row: PairRow, byKey: ReadonlyMap<string, readonly StoredReviewItem[]>): HTMLTableRowElement => {
    const tr = document.createElement("tr");
    tr.setAttribute("data-pair-row", "");
    tr.dataset.pairKey = row.key;
    tr.dataset.pairMine = row.mine;
    tr.dataset.pairFriend = row.friend;
    const mine = document.createElement("td");
    mine.textContent = nameOf(row.mine);
    const friend = document.createElement("td");
    friend.textContent = nameOf(row.friend);
    const line = document.createElement("td");
    line.className = "pair-line";
    line.setAttribute("data-pair-text", "");
    fillLine(line, row);
    lines.set(row.key, [...(lines.get(row.key) ?? []), { cell: line, row }]);
    const state = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "pair-badge";
    badge.setAttribute("data-pair-requests", "");
    fillBadge(badge, row.key, byKey);
    badges.set(row.key, [...(badges.get(row.key) ?? []), badge]);
    state.append(badge);
    const actions = document.createElement("td");
    actions.className = "pair-actions";
    const request = button("요청", "data-pair-request");
    request.setAttribute("aria-expanded", "false");
    request.addEventListener("click", () => {
      const next = tr.nextElementSibling;
      if (next?.hasAttribute("data-pair-editor")) {
        next.remove();
        request.setAttribute("aria-expanded", "false");
        return;
      }
      tr.after(editorRow(row, request));
      request.setAttribute("aria-expanded", "true");
    });
    const screen = button("화면으로 보기", "data-pair-screen");
    screen.addEventListener("click", () => options.openScreen(row.mine, row.friend));
    actions.append(request, screen);
    tr.append(mine, friend, line, state, actions);
    return tr;
  };

  /** 거른 행을 내 결과별 묶음(tbody)으로 다시 그립니다. */
  const render = (): void => {
    const byKey = requestsByKey(items);
    const rows = filterPairRows(pairRows(pairs, resultIds, mineSelect.value === "" ? null : mineSelect.value), { view: options.view(), query: search.value }, byKey, names);
    badges = new Map();
    lines = new Map();
    const groups = new Map<string, PairRow[]>();
    for (const row of rows) groups.set(row.mine, [...(groups.get(row.mine) ?? []), row]);
    const bodies = [...groups].map(([mine, groupRows]) => {
      const tbody = document.createElement("tbody");
      tbody.setAttribute("data-pair-group", mine);
      const head = document.createElement("tr");
      head.className = "pair-group";
      const th = document.createElement("th");
      th.colSpan = 5;
      th.scope = "rowgroup";
      th.textContent = `내 결과 ${nameOf(mine)} (${mine}), ${groupRows.length}개`;
      head.append(th);
      tbody.append(head, ...groupRows.map((row) => rowElement(row, byKey)));
      return tbody;
    });
    table.replaceChildren(table.tHead ?? document.createElement("thead"), ...bodies);
    count.textContent = `짝 ${rows.length}개`;
  };

  mineSelect.addEventListener("change", render);
  search.addEventListener("input", render);
  render();

  return {
    update(next) {
      items = next;
      const byKey = requestsByKey(items);
      for (const [key, elements] of badges) for (const badge of elements) fillBadge(badge, key, byKey);
      for (const entries of lines.values()) for (const { cell, row } of entries) fillLine(cell, row);
    },
    refilter: render,
  };
}
