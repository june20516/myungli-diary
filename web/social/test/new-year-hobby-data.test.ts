// 신년 취미 데이터 대조: 대응표(mapping.ts)를 지휘 메모 표와, 결과 id와 이름을 writing, design과 맞춥니다.
import { existsSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, test } from "vitest";
import { STEM_PINYIN, tenGod, type Element, type Stem, type TenGod } from "@myungli/saju";
import { compatibility, compatibilityBand, compatibilityBeforeJitter, pairKey, type Axis } from "@myungli/self-test";
import { findD93 } from "@myungli/site-kit";
import { NEW_YEAR_HOBBY_SPEC_PATH } from "../src/config/paths.ts";
import { loadNewYearHobby, rawSources } from "../src/tests/new-year-hobby/load.ts";
import { GROUPS, QUESTIONS, RESULTS, type Gain } from "../src/tests/new-year-hobby/mapping.ts";

const content = loadNewYearHobby();
const spec = readFileSync(NEW_YEAR_HOBBY_SPEC_PATH, "utf8");

const GAIN_KO: Readonly<Record<string, Gain>> = { 체력: "stamina", 마음: "mind", 경험: "experience", 성장: "growth", 사람: "people" };
const ELEMENT_KO: Readonly<Record<string, Element>> = { 목: "wood", 화: "fire", 토: "earth", 금: "metal", 수: "water" };
const AXIS_KO: Readonly<Record<string, Axis>> = { 같이: "together", 밖: "outdoor", 비용: "cost", 준비: "prep" };
const TEN_GOD_KO: Readonly<Record<TenGod, string>> = {
  BIGYEON: "비견",
  GEOPJAE: "겁재",
  SIKSIN: "식신",
  SANGGWAN: "상관",
  PYEONJAE: "편재",
  JEONGJAE: "정재",
  PYEONGWAN: "편관",
  JEONGGWAN: "정관",
  PYEONIN: "편인",
  JEONGIN: "정인",
};

/** 메모의 두 제목 사이 표 행(머리 행과 구분 행 뺌). */
function tableRows(from: string, to: string): string[][] {
  const start = spec.indexOf(from);
  const end = spec.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error(`메모에 ${from} ~ ${to}가 없음`);
  return spec
    .slice(start, end)
    .split("\n")
    .filter((line) => line.startsWith("| ") && !line.startsWith("| ---"))
    .map((line) => line.slice(2, -2).split(" | ").map((cell) => cell.trim()))
    .slice(1);
}

const groupNameToId = new Map(content.groups.map((group) => [group.name, group.id]));
const nameToId = new Map(content.results.map((result) => [result.name, result.id]));

describe("대응표와 메모 1절 결과 표", () => {
  const rows = tableRows("## 1. 결과 49개", "## 2.");

  test("49줄이 결과 순서대로 같음", () => {
    expect(rows).toHaveLength(49);
    const fromSpec = rows.map(([group, name, together, outdoor, gain, cost, prep, element]) => ({
      id: nameToId.get(name ?? ""),
      group: groupNameToId.get(group ?? ""),
      axes: { together: Number(together), outdoor: Number(outdoor), cost: Number(cost), prep: Number(prep) },
      gain: GAIN_KO[gain ?? ""],
      element: ELEMENT_KO[element ?? ""],
    }));
    expect(fromSpec).toEqual(RESULTS);
  });
});

describe("대응표와 메모 2절 문항 표", () => {
  const rows = tableRows("### 문항", "### 판정");
  const groupPattern = new RegExp(`(${content.groups.map((group) => group.name.replace(/[()]/g, "\\$&")).join("|")}) (\\d+)`, "g");

  function parseGroups(cell: string): Record<string, number> {
    if (cell === "없음") return {};
    const groups: Record<string, number> = {};
    for (const match of cell.matchAll(groupPattern)) {
      const id = groupNameToId.get(match[1] ?? "");
      if (id === undefined) throw new Error(cell);
      groups[id] = Number(match[2]);
    }
    return groups;
  }

  function parseSignals(cell: string): { axes: Partial<Record<Axis, number>>; gains: Gain[] } {
    const axes: Partial<Record<Axis, number>> = {};
    const gains: Gain[] = [];
    if (cell === "없음") return { axes, gains };
    for (const item of cell.split(", ")) {
      const gain = item.startsWith("얻는 것 ") ? GAIN_KO[item.slice("얻는 것 ".length)] : undefined;
      if (gain) {
        gains.push(gain);
        continue;
      }
      const [name, value] = item.split(" ");
      const axis = AXIS_KO[name ?? ""];
      if (axis === undefined || value === undefined) throw new Error(`신호 ${item}`);
      axes[axis] = Number(value);
    }
    return { axes, gains };
  }

  test("문항 13개, 선택지마다 대분류 점수와 축 신호가 같음", () => {
    const questions: { choices: { groups: Record<string, number>; axes: Partial<Record<Axis, number>>; gains: Gain[] }[] }[] = [];
    for (const [number, , , groups, signals] of rows) {
      if (number !== "") questions.push({ choices: [] });
      questions.at(-1)?.choices.push({ groups: parseGroups(groups ?? ""), ...parseSignals(signals ?? "") });
    }
    expect(questions).toEqual(QUESTIONS);
  });
});

describe("결과 id, 대분류, 이름이 세 곳에서 같음", () => {
  const { design, writing } = rawSources();

  test("design results.json과 대응표: 순서, 대분류", () => {
    expect(design.map((result) => result.id)).toEqual(RESULTS.map((result) => result.id));
    expect(design.map((result) => result.group)).toEqual(RESULTS.map((result) => result.group));
    expect([...new Set(design.map((result) => result.group))]).toEqual([...GROUPS]);
  });

  test("writing 생성물과 design: 순서, 대분류 이름, 결과 이름", () => {
    expect(writing.map((result) => result.id)).toEqual(design.map((result) => result.id));
    expect(writing.map((result) => result.category)).toEqual(design.map((result) => result.groupName));
    expect(writing.map((result) => result.name)).toEqual(design.map((result) => result.name));
  });

  test("대분류마다 7개", () => {
    for (const group of GROUPS) expect(RESULTS.filter((result) => result.group === group)).toHaveLength(7);
  });
});

describe("문항과 문장", () => {
  test("문항 수와 선택지 수가 대응표와 writing에서 같음", () => {
    expect(content.questions.map((question) => question.options.length)).toEqual([7, 4, 5, 5, 6, 5, 3, 3, 4, 5, 3, 3, 7]);
    expect(QUESTIONS.map((question) => question.choices.length)).toEqual(content.questions.map((question) => question.options.length));
  });

  test("같이 할 친구는 아는 결과이고 자기 자신이 아님", () => {
    const ids = new Set(RESULTS.map((result) => result.id));
    for (const result of content.results) {
      expect(result.friends.length, result.id).toBeGreaterThan(0);
      for (const friend of result.friends) {
        expect(ids.has(friend.with), `${result.id} → ${friend.with}`).toBe(true);
        expect(friend.with).not.toBe(result.id);
      }
    }
  });

  test("정미년 한 줄: 천간 열 개, 십성이 일간에게 丁의 십성", () => {
    for (const [stem, pinyin] of Object.entries(STEM_PINYIN) as [Stem, string][]) {
      const line = content.saju.year[pinyin as keyof typeof content.saju.year];
      expect(line.stem, pinyin).toContain(stem);
      expect(line.tenGod, pinyin).toBe(TEN_GOD_KO[tenGod(stem, "丁")]);
    }
  });

  test("모든 문장에 D93 문자가 없음", () => {
    const texts = [
      ...Object.values(content.ui),
      ...content.questions.flatMap((question) => [question.text, ...question.options]),
      ...content.results.flatMap((result) => [result.groupName, result.name, result.scene, ...result.why, result.step, ...result.friends.map((friend) => friend.line)]),
      ...Object.values(content.saju.why),
      ...Object.values(content.saju.filled),
      ...Object.values(content.saju.stronger),
      ...Object.values(content.saju.year).flatMap((line) => [line.stem, line.tenGod, line.text]),
      ...content.pairs.map((pair) => pair.line),
    ];
    expect(texts.filter((text) => findD93(text).length > 0)).toEqual([]);
  });
});

describe("그림", () => {
  test.each(content.results.map((result) => [result.id, result.imagePath] as const))("%s 그림 720x1290 webp", async (_id, path) => {
    expect(existsSync(path)).toBe(true);
    const meta = await sharp(path).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(["webp", 720, 1290]);
  });
});

describe("친구와 나(메모 3-1절)", () => {
  const ids = RESULTS.map((result) => result.id);
  const allPairs = ids.flatMap((a, i) => ids.slice(i).map((b) => `${a}|${b}`));

  test("pairs가 1,225쌍을 하나씩 빠짐없이 덮고 a가 표 순서로 앞", () => {
    expect(content.pairs).toHaveLength(1225);
    expect(content.pairs.map((pair) => `${pair.a}|${pair.b}`).sort()).toEqual([...allPairs].sort());
    for (const pair of content.pairs) expect(pairKey(RESULTS, pair.b, pair.a)).toEqual([pair.a, pair.b]);
  });

  test("흔들림 전 예시 여섯 쌍", () => {
    expect(compatibilityBeforeJitter(RESULTS, "knitting", "knitting")).toBe(96);
    expect(compatibilityBeforeJitter(RESULTS, "running", "hiking")).toBe(92);
    expect(compatibilityBeforeJitter(RESULTS, "coding", "baking")).toBe(81);
    expect(compatibilityBeforeJitter(RESULTS, "board-game", "transcribing")).toBe(39);
    expect(compatibilityBeforeJitter(RESULTS, "wine", "cooking")).toBe(26);
    expect(compatibilityBeforeJitter(RESULTS, "skiing", "knitting")).toBe(9);
  });

  test("10% 미만은 21쌍(흔들림 전)", () => {
    const low = allPairs.filter((key) => {
      const [a, b] = key.split("|");
      return compatibilityBeforeJitter(RESULTS, a ?? "", b ?? "") < 10;
    });
    expect(low).toHaveLength(21);
  });

  test("흔들림 뒤 구간 수 220, 305, 393, 307", () => {
    const counts = [0, 0, 0, 0];
    for (const key of allPairs) {
      const [a, b] = key.split("|");
      const band = compatibilityBand(compatibility(RESULTS, a ?? "", b ?? ""));
      counts[band] = (counts[band] ?? 0) + 1;
    }
    expect(counts).toEqual([220, 305, 393, 307]);
  });
});
