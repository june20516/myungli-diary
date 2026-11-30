import { STEM_ELEMENT } from "./elements.ts";
import { stemIndex } from "./ganji.ts";
import { ELEMENTS, type Stem, type TenGod } from "./types.ts";

/** [음양이 같을 때, 다를 때]. 순서는 B가 A와 같은 오행, A가 생함, A가 극함, A를 극함, A를 생함. */
const BY_RELATION: readonly (readonly [TenGod, TenGod])[] = [
  ["BIGYEON", "GEOPJAE"],
  ["SIKSIN", "SANGGWAN"],
  ["PYEONJAE", "JEONGJAE"],
  ["PYEONGWAN", "JEONGGWAN"],
  ["PYEONIN", "JEONGIN"],
];

/** 일간 `of`에게 천간 `other`가 무엇인지(core 계산 기준 11). */
export function tenGod(of: Stem, other: Stem): TenGod {
  // 상생 순서 목, 화, 토, 금, 수에서 몇 칸 뒤인지: 0 같음, 1 생함, 2 극함, 3 극받음, 4 생받음
  const step = (ELEMENTS.indexOf(STEM_ELEMENT[other]) - ELEMENTS.indexOf(STEM_ELEMENT[of]) + 5) % 5;
  const relation = BY_RELATION[step];
  if (!relation) throw new Error(`relation ${step}`);
  const samePolarity = stemIndex(of) % 2 === stemIndex(other) % 2;
  return samePolarity ? relation[0] : relation[1];
}

/** writing 생성물 `saju.year`의 키로 쓰는 천간 병음. */
export const STEM_PINYIN = {
  甲: "jia",
  乙: "yi",
  丙: "bing",
  丁: "ding",
  戊: "wu",
  己: "ji",
  庚: "geng",
  辛: "xin",
  壬: "ren",
  癸: "gui",
} as const satisfies Record<Stem, string>;
export type StemPinyin = (typeof STEM_PINYIN)[Stem];
