/** 오행 분포 셈법(core `docs/manseryeok-cases.md` "오행 분포 셈법", JSON `element_basis`). */
import { ELEMENTS, type Branch, type Element, type ElementWeights, type Pillar, type Stem } from "./types.ts";

export const STEM_ELEMENT: Readonly<Record<Stem, Element>> = {
  甲: "wood",
  乙: "wood",
  丙: "fire",
  丁: "fire",
  戊: "earth",
  己: "earth",
  庚: "metal",
  辛: "metal",
  壬: "water",
  癸: "water",
};

/** 지장간과 비율. 첫 항목이 정기입니다. */
export const HIDDEN_STEMS: Readonly<Record<Branch, readonly (readonly [Stem, number])[]>> = {
  子: [["癸", 1.0]],
  丑: [["己", 0.6], ["癸", 0.3], ["辛", 0.1]],
  寅: [["甲", 0.6], ["丙", 0.3], ["戊", 0.1]],
  卯: [["乙", 1.0]],
  辰: [["戊", 0.6], ["乙", 0.3], ["癸", 0.1]],
  巳: [["丙", 0.6], ["庚", 0.3], ["戊", 0.1]],
  午: [["丁", 0.7], ["己", 0.3]],
  未: [["己", 0.6], ["丁", 0.3], ["乙", 0.1]],
  申: [["庚", 0.6], ["壬", 0.3], ["戊", 0.1]],
  酉: [["辛", 1.0]],
  戌: [["戊", 0.6], ["辛", 0.3], ["丁", 0.1]],
  亥: [["壬", 0.7], ["甲", 0.3]],
};

const STEM_WEIGHT = 1.0;
const BRANCH_WEIGHT = 1.5;
const MONTH_BRANCH_WEIGHT = 3.0;
const ROUND = 1e6;

export interface ChartPillars {
  readonly year: Pillar;
  readonly month: Pillar;
  readonly day: Pillar;
  readonly hour: Pillar | null;
}

/** 일간은 빼고, 천간 1.0, 지지 1.5(월지 3.0)를 지장간 비율로 나눠 더합니다. 시각을 모르면 시주를 뺍니다. */
export function elementWeights(pillars: ChartPillars): ElementWeights {
  const weights: Record<Element, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  const addBranch = (branch: Branch, weight: number): void => {
    for (const [stem, ratio] of HIDDEN_STEMS[branch]) weights[STEM_ELEMENT[stem]] += weight * ratio;
  };
  weights[STEM_ELEMENT[pillars.year.stem]] += STEM_WEIGHT;
  weights[STEM_ELEMENT[pillars.month.stem]] += STEM_WEIGHT;
  addBranch(pillars.year.branch, BRANCH_WEIGHT);
  addBranch(pillars.month.branch, MONTH_BRANCH_WEIGHT);
  addBranch(pillars.day.branch, BRANCH_WEIGHT);
  if (pillars.hour) {
    weights[STEM_ELEMENT[pillars.hour.stem]] += STEM_WEIGHT;
    addBranch(pillars.hour.branch, BRANCH_WEIGHT);
  }
  for (const element of ELEMENTS) weights[element] = Math.round(weights[element] * ROUND) / ROUND;
  return weights;
}

/** 가장 적은 오행. 같으면 목, 화, 토, 금, 수 순서로 앞의 것입니다. */
export function weakestElement(weights: ElementWeights): Element {
  let weakest: Element = ELEMENTS[0];
  for (const element of ELEMENTS) if (weights[element] < weights[weakest]) weakest = element;
  return weakest;
}
