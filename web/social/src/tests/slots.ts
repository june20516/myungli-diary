// v2 글 자리(design v2.md 2절, slots-v2.json): 빌드가 design 표를 읽어 자리 요소에 붙일 표시 속성을 냅니다(Node 전용).
// 표시는 data-slot(자리 이름), data-lines(줄 수), data-overflow(넘칠 때 처리), data-min(줄일 때 최소 px)이고,
// 넘침 CSS(styles/slots.css)와 줄이기 스크립트(scripts/slot-fit.ts), 문장 검토 도구, e2e가 이 표시를 읽습니다.
// v1 화면은 바꾸지 않으므로(E13) v1 표시기는 빈 속성을 냅니다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DESIGN_QUIZ_DIR } from "../config/paths.ts";
import { asArray, asNumber, asObject, asString, type Json } from "../data/read.ts";

export const OVERFLOWS = ["wrap", "shrink", "wrap-shrink", "fixed"] as const;
export type Overflow = (typeof OVERFLOWS)[number];

export interface SlotSpec {
  readonly slot: string;
  /** 원고 키 경로(`ui.x`, `results[].name` 등). */
  readonly keys: readonly string[];
  /** 자리가 나오는 화면 상태(design 이름). */
  readonly states: readonly string[];
  readonly lines: number;
  readonly overflow: Overflow;
  /** 줄일 때 최소 글꼴 크기(px). shrink, wrap-shrink만. */
  readonly min: number | null;
  /** 360, 412 폭의 상한 글자 수(한글 '가' 기준). */
  readonly cap: readonly [number, number];
  /** `/`에서 꺾는 자리(조각 하나가 한 줄). */
  readonly slash: boolean;
}

export type SlotAttrs = Readonly<Record<`data-${string}`, string>>;
/** 자리 이름 → 붙일 속성. 표에 없는 이름은 throw(오타를 빌드에서 막음). */
export type SlotMarker = (slot: string) => SlotAttrs;

/** v1처럼 글 자리 표시가 없는 화면. */
export const NO_SLOTS: SlotMarker = () => ({});

const isOverflow = (value: string): value is Overflow => (OVERFLOWS as readonly string[]).includes(value);

const cache = new Map<string, readonly SlotSpec[]>();

/** design 테스트 폴더(`new-year-resolution`, `new-year-hobby`)의 v2 글 자리 표. */
export function loadSlots(designTest: string): readonly SlotSpec[] {
  const cached = cache.get(designTest);
  if (cached) return cached;
  const root = asObject(JSON.parse(readFileSync(join(DESIGN_QUIZ_DIR, designTest, "slots-v2.json"), "utf8")) as Json, "slots-v2");
  const slots = asArray(root.slots, "slots-v2.slots").map((value, index): SlotSpec => {
    const path = `slots-v2.slots[${index}]`;
    const entry = asObject(value, path);
    const overflow = asString(entry.overflow, `${path}.overflow`);
    if (!isOverflow(overflow)) throw new Error(`${path}.overflow: 모르는 값 ${overflow}`);
    const [narrow, wide, ...rest] = asArray(entry.cap, `${path}.cap`).map((cap, capIndex) => asNumber(cap, `${path}.cap[${capIndex}]`));
    if (narrow === undefined || wide === undefined || rest.length > 0) throw new Error(`${path}.cap: 둘이 아님`);
    return {
      slot: asString(entry.slot, `${path}.slot`),
      keys: asArray(entry.keys, `${path}.keys`).map((key, keyIndex) => asString(key, `${path}.keys[${keyIndex}]`)),
      states: asArray(entry.states, `${path}.states`).map((state, stateIndex) => asString(state, `${path}.states[${stateIndex}]`)),
      lines: asNumber(entry.lines, `${path}.lines`),
      overflow,
      min: entry.min === undefined ? null : asNumber(entry.min, `${path}.min`),
      cap: [narrow, wide],
      slash: entry.slash === true,
    };
  });
  cache.set(designTest, slots);
  return slots;
}

/** 자리 표로 표시기를 만듭니다. */
export function slotMarker(slots: readonly SlotSpec[]): SlotMarker {
  const bySlot = new Map(slots.map((spec) => [spec.slot, spec]));
  return (slot) => {
    const spec = bySlot.get(slot);
    if (!spec) throw new Error(`글 자리 표에 없는 자리 ${slot}`);
    return {
      "data-slot": spec.slot,
      "data-lines": String(spec.lines),
      "data-overflow": spec.overflow,
      ...(spec.min === null ? {} : { "data-min": String(spec.min) }),
    };
  };
}

const V2_SUFFIX = "-v2";

/** 테스트 id(`new-year-resolution-v2` 등)의 표시기. v2만 design 표를 쓰고 v1은 표시 없음. */
export function slotsForTest(testId: string): SlotMarker {
  return testId.endsWith(V2_SUFFIX) ? slotMarker(loadSlots(testId.slice(0, -V2_SUFFIX.length))) : NO_SLOTS;
}

/** 소품 표시(design v2.md 3절 `data-prop`). 글 자리 표시가 있는 v2 화면에만 붙입니다(v1 마크업 그대로). */
export function propAttrs(s: SlotMarker): SlotAttrs {
  return s === NO_SLOTS ? {} : { "data-prop": "" };
}

/** 자리 이름과 줄 수만(넘칠 때 처리는 그 요소의 기존 코드가 맡을 때, 예: 신년 취미 비율 스티커의 data-fit-min). */
export function slotNameOnly(attributes: SlotAttrs): SlotAttrs {
  return Object.fromEntries(Object.entries(attributes).filter(([name]) => name === "data-slot" || name === "data-lines"));
}
