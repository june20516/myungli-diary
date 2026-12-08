// 신년 목표 데이터 대조: 점수표(mapping.ts)와 십성 대응을 지휘 메모 표와, 결과와 문장을 writing, design과 맞춥니다.
import { existsSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, test } from "vitest";
import { STEM_PINYIN, TEN_GODS, tenGod, type Stem } from "@myungli/saju";
import { goalMaxScores, type GoalChoice } from "@myungli/self-test";
import { findD93 } from "@myungli/site-kit";
import { NEW_YEAR_RESOLUTION_SPEC_PATH } from "../src/config/paths.ts";
import { yearLuck } from "../src/tests/new-year-resolution/luck.ts";
import { loadNewYearResolution, rawSources } from "../src/tests/new-year-resolution/load.ts";
import { QUESTIONS, TARGETS, TEN_GOD_LABEL, TEN_GOD_TARGET, WAYS } from "../src/tests/new-year-resolution/mapping.ts";
import { MODEL } from "../src/tests/new-year-resolution/model.ts";

const content = loadNewYearResolution();
const spec = readFileSync(NEW_YEAR_RESOLUTION_SPEC_PATH, "utf8");

/** 메모가 쓰는 값 이름 → 1절 id. */
const TARGET_KO: Readonly<Record<string, string>> = { 몸: "body", 돈: "money", 일: "work", 공부: "study", 여행: "travel", 관계: "people", 마음: "mind" };
const WAY_KO: Readonly<Record<string, string>> = { 갓생: "godsaeng", 루틴: "routine", 인증: "proof", 기록: "log", 모임: "crew", 작심삼일: "restart", 걍생: "easy" };
const STEM_KO: Readonly<Record<string, Stem>> = { 갑: "甲", 을: "乙", 병: "丙", 정: "丁", 무: "戊", 기: "己", 경: "庚", 신: "辛", 임: "壬", 계: "癸" };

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

describe("값과 id(메모 1절)", () => {
  test("대상 7과 방식 7이 메모 순서와 같음", () => {
    expect(TARGETS).toEqual(tableRows("## 1. 결과 49개", "| 순서 | 방식").map((row) => row[2]?.replaceAll("`", "")));
    expect(WAYS).toEqual(tableRows("| 순서 | 방식", "* 결과 id").map((row) => row[2]?.replaceAll("`", "")));
  });
});

describe("점수표와 메모 2절 문항 표", () => {
  /** "일 2, 갓생 1" → 대상과 방식 점수. "없음"은 빈 값. */
  function parseScore(cell: string): GoalChoice {
    const targets: Record<string, number> = {};
    const ways: Record<string, number> = {};
    if (cell === "없음") return { targets, ways };
    for (const item of cell.split(", ")) {
      const [name = "", points = ""] = item.split(" ");
      const target = TARGET_KO[name];
      const way = WAY_KO[name];
      if (target !== undefined) targets[target] = Number(points);
      else if (way !== undefined) ways[way] = Number(points);
      else throw new Error(`값 이름 ${item}`);
    }
    return { targets, ways };
  }

  const sectionStart = spec.indexOf("### 문항");
  const sectionEnd = spec.indexOf("**값별 판단 기회");
  const questions: GoalChoice[][] = [];
  for (const line of spec.slice(sectionStart, sectionEnd).split("\n")) {
    if (/^\*\*\d+\. /.test(line)) questions.push([]);
    else if (line.startsWith("| ") && !line.startsWith("| ---") && !line.startsWith("| 선택지")) {
      const cells = line.slice(2, -2).split(" | ");
      questions.at(-1)?.push(parseScore((cells.at(-1) ?? "").trim()));
    }
  }

  test("문항 20개, 문항 순서와 선택지 순서의 점수가 같음", () => {
    expect(questions).toHaveLength(20);
    expect(QUESTIONS).toEqual(questions);
  });

  test("값별 최대 점수가 메모 표와 같음", () => {
    const expected = Object.fromEntries(tableRows("**값별 판단 기회", "* 모든 값이").map(([name, , max]) => [name ?? "", Number(max)]));
    const max = goalMaxScores(MODEL);
    const byName = Object.fromEntries([
      ...Object.entries(TARGET_KO).map(([name, id]) => [name, max.targets[id]]),
      ...Object.entries(WAY_KO).map(([name, id]) => [name, max.ways[id]]),
    ]);
    expect(byName).toEqual(expected);
  });

  test("모델: luckBonus 0.1, 값 순서가 TARGETS, WAYS", () => {
    expect(MODEL.luckBonus).toBe(0.1);
    expect(MODEL.targets).toEqual(TARGETS);
    expect(MODEL.ways).toEqual(WAYS);
    expect(MODEL.questions).toBe(QUESTIONS);
  });
});

describe("십성과 올해 기운 대상(메모 2절)", () => {
  test("십성 → 대상 표가 같고 열 개 십성을 모두 덮음", () => {
    const fromSpec: Record<string, string> = {};
    for (const [label, target] of tableRows("**십성 → 대상**", "| 일간 |")) {
      for (const name of (label ?? "").split(", ")) fromSpec[name] = TARGET_KO[target ?? ""] ?? "";
    }
    const byLabel = Object.fromEntries(TEN_GODS.map((god) => [TEN_GOD_LABEL[god], TEN_GOD_TARGET[god]]));
    expect(byLabel).toEqual(fromSpec);
    expect(Object.keys(byLabel)).toHaveLength(10);
  });

  test("일간 10개마다 정, 기 십성과 올해 기운 대상이 메모 표와 같음", () => {
    const rows = tableRows("| 일간 | 정(丁)", "* 모든 일간이");
    expect(rows).toHaveLength(10);
    for (const [stemName = "", ding = "", ji = "", targets = ""] of rows) {
      const stem = STEM_KO[stemName];
      if (stem === undefined) throw new Error(stemName);
      const luck = yearLuck(stem);
      expect([TEN_GOD_LABEL[luck.ding], TEN_GOD_LABEL[luck.ji]], stemName).toEqual([ding, ji]);
      expect(luck.targets, stemName).toEqual(targets.split(", ").map((name) => TARGET_KO[name]));
      expect(luck.targets[0], stemName).not.toBe(luck.targets[1]);
    }
  });

  test("정(丁), 기(己)를 십성 계산으로 구함", () => {
    for (const stem of Object.keys(STEM_PINYIN) as Stem[]) {
      const luck = yearLuck(stem);
      expect([luck.ding, luck.ji]).toEqual([tenGod(stem, "丁"), tenGod(stem, "己")]);
    }
  });

  test("writing 정미년 풀이의 십성 이름이 TEN_GOD_LABEL과 같음", () => {
    for (const [stem, pinyin] of Object.entries(STEM_PINYIN) as [Stem, keyof typeof content.year][]) {
      const line = content.year[pinyin];
      const luck = yearLuck(stem);
      expect(line.stem, pinyin).toContain(stem);
      expect([line.ding, line.ji], pinyin).toEqual([TEN_GOD_LABEL[luck.ding], TEN_GOD_LABEL[luck.ji]]);
    }
  });
});

describe("결과 id, 대상, 방식, 이름이 세 곳에서 같음", () => {
  const { design, writing } = rawSources();
  const ids = TARGETS.flatMap((target) => WAYS.map((way) => `${target}-${way}`));

  test("결과 49개의 id와 순서(대상 안에서 방식 순서)", () => {
    expect(content.results.map((result) => result.id)).toEqual(ids);
    expect(design.map((result) => result.id)).toEqual(ids);
    expect(writing.map((result) => result.id)).toEqual(ids);
  });

  test("대상 id와 이름이 writing과 design에서 같음", () => {
    expect(content.targets.map((target) => target.id)).toEqual(TARGETS);
    expect(content.ways.map((way) => way.id)).toEqual(WAYS);
    expect(design.map((result) => [result.target, result.targetName])).toEqual(
      writing.map((result) => [result.target, content.targets.find((target) => target.id === result.target)?.name]),
    );
  });

  test("결과의 대상, 방식, 이름이 writing과 design에서 같음", () => {
    expect(writing.map((result) => [result.target, result.way])).toEqual(ids.map((id) => id.split("-")));
    expect(design.map((result) => result.name)).toEqual(writing.map((result) => result.name));
    expect(content.results.map((result) => [result.id, result.target, result.way, result.name])).toEqual(
      writing.map((result) => [result.id, result.target, result.way, result.name]),
    );
  });
});

describe("문항과 문장", () => {
  test("문항 수와 선택지 수가 점수표와 writing에서 같음", () => {
    expect(content.questions).toHaveLength(20);
    expect(QUESTIONS.map((question) => question.length)).toEqual(content.questions.map((question) => question.options.length));
  });

  test("짝 결과(mates)는 아는 결과 둘, 같은 방식, 대상은 메모 3절 짝 목표", () => {
    const line = spec.split("\n").find((entry) => entry.startsWith("* **짝 목표**"));
    if (line === undefined) throw new Error("메모에 짝 목표가 없음");
    const pairs = Object.fromEntries(
      line
        .slice(line.indexOf(":") + 1)
        .replace(/\.$/, "")
        .split(" / ")
        .map((item) => {
          const [from = "", to = ""] = item.split(" → ");
          return [TARGET_KO[from.trim()], to.split(", ").map((name) => TARGET_KO[name.trim()])] as const;
        }),
    );
    expect(Object.keys(pairs)).toHaveLength(7);
    const ids = new Set(content.results.map((result) => result.id));
    for (const result of content.results) {
      expect(result.mates, result.id).toHaveLength(2);
      expect(result.mates.map((mate) => mate.split("-")[0]), result.id).toEqual(pairs[result.target]);
      for (const mate of result.mates) {
        expect(ids.has(mate), `${result.id} → ${mate}`).toBe(true);
        expect(mate.split("-")[1], `${result.id} → ${mate}`).toBe(result.way);
      }
    }
  });

  test("weave는 서로 다른 대상의 순서 있는 쌍 42개를 빠짐없이", () => {
    const expected = TARGETS.flatMap((main) => TARGETS.filter((side) => side !== main).map((side) => `${main}|${side}`));
    expect(expected).toHaveLength(42);
    expect(Object.keys(content.weave).sort()).toEqual([...expected].sort());
  });

  test("match는 대상 7개, why 셋의 자리표시자는 answer, luck, goal만", () => {
    expect(Object.keys(content.match)).toEqual(TARGETS);
    expect(Object.keys(content.why).sort()).toEqual(["answer", "luck", "match"]);
    for (const text of Object.values(content.why)) {
      const names = [...text.matchAll(/\{(\w+)(?::[^}]*)?\}/g)].map((match) => match[1]);
      for (const name of names) expect(["answer", "luck", "goal"]).toContain(name);
    }
  });

  test("모든 문장에 D93 문자가 없음", () => {
    const texts = [
      ...Object.values(content.ui),
      ...content.targets.map((target) => target.name),
      ...content.ways.flatMap((way) => [way.name, way.style]),
      ...content.results.flatMap((result) => [result.name, result.scene, result.first]),
      ...Object.values(content.weave),
      ...Object.values(content.match),
      ...Object.values(content.why),
      ...Object.values(content.year).flatMap((line) => [line.stem, line.ding, line.ji, line.text]),
      ...content.questions.flatMap((question) => [question.text, ...question.options]),
    ];
    expect(texts.filter((text) => findD93(text).length > 0)).toEqual([]);
  });
});

describe("그림", () => {
  test.each(content.results.map((result) => [result.id, result.imagePath] as const))("%s 그림 720x960 webp", async (_id, path) => {
    expect(existsSync(path)).toBe(true);
    const meta = await sharp(path).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(["webp", 720, 960]);
  });

  test("그림 49장", () => {
    expect(new Set(content.results.map((result) => result.imagePath)).size).toBe(49);
  });
});
