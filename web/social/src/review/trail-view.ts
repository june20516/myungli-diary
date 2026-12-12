// 문장 검토 도구 요청 자취 칸(AQ6): 이전 문장 | 요청(모두, 시각 순) | 지금 문장을 한 줄 세 칸으로 그립니다.
// 화면 문장 목록, 짝 문장 목록, 모은 요청 칸이 함께 씁니다. 작업 도구라 화면 글은 writing 원고가 아닙니다.
import { REQUEST_KIND_LABEL } from "./export.ts";
import type { StoredReviewItem } from "./store.ts";
import type { RequestTrail } from "./trail.ts";

export interface TrailViewOptions {
  /** 요청마다 빼기 버튼을 둡니다(모은 요청 칸). */
  readonly remove?: (item: StoredReviewItem) => void;
}

const div = (className: string, text?: string): HTMLDivElement => {
  const element = document.createElement("div");
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};

const formatWhen = (createdAt: string): string => (createdAt === "" ? "" : new Date(createdAt).toLocaleString("ko-KR"));

function requestElement(item: StoredReviewItem, before: string, options: TrailViewOptions): HTMLLIElement {
  const li = document.createElement("li");
  li.setAttribute("data-trail-request", "");
  li.dataset.kind = item.kind;
  li.dataset.status = item.status;
  const meta = div("trail-meta");
  const kind = document.createElement("span");
  kind.className = "trail-kind";
  kind.textContent = REQUEST_KIND_LABEL[item.kind];
  const status = document.createElement("span");
  status.className = "trail-status";
  status.setAttribute("data-trail-status", "");
  status.textContent = item.status === "done" ? "처리됨" : "처리 전";
  const when = document.createElement("span");
  when.textContent = formatWhen(item.createdAt);
  meta.append(kind, status, when);
  li.append(meta);
  if (item.kind === "edit") li.append(div("trail-text", `고친 문장: ${item.text}`));
  if (item.memo.trim() !== "") li.append(div("trail-memo", `메모: ${item.memo}`));
  // 앞 요청을 반영한 뒤 다시 남긴 요청이면, 그때 본 문장이 처음 문장과 다릅니다.
  if (item.original !== before) li.append(div("trail-then", `그때 문장: ${item.original}`));
  if (options.remove) {
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "빼기";
    remove.setAttribute("data-trail-remove", "");
    const { remove: onRemove } = options;
    remove.addEventListener("click", () => onRemove(item));
    li.append(remove);
  }
  return li;
}

/** 자취 한 줄. 이전, 요청, 지금 칸은 색과 머리글로 구분합니다. */
export function trailElement(trail: RequestTrail, options: TrailViewOptions = {}): HTMLElement {
  const root = div("trail");
  root.setAttribute("data-review-trail", "");
  root.toggleAttribute("data-trail-unchanged", trail.unchanged);

  const before = div("trail-cell trail-before");
  before.setAttribute("data-trail-before", "");
  before.append(div("trail-label", "이전"), div("trail-body", trail.before));

  const requests = div("trail-cell trail-requests");
  requests.setAttribute("data-trail-requests", "");
  const list = document.createElement("ol");
  list.append(...trail.requests.map((item) => requestElement(item, trail.before, options)));
  requests.append(div("trail-label", `요청 ${trail.requests.length}`), list);

  const now = div("trail-cell trail-now");
  now.setAttribute("data-trail-now", "");
  const label = div("trail-label", "지금");
  const flag = document.createElement("span");
  flag.className = "trail-flag";
  flag.setAttribute("data-trail-flag", "");
  flag.textContent = trail.now === null ? "원고에 없음" : trail.unchanged ? "그대로" : "바뀜";
  label.append(flag);
  now.append(label, div("trail-body", trail.now ?? ""));

  root.append(before, requests, now);
  return root;
}
