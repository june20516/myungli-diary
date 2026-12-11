// 빌드 때 writing 생성물과 design results.json을 읽어 대응표와 합칩니다(Node 전용).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ELEMENTS, STEM_PINYIN, type StemPinyin } from "@myungli/saju";
import { DESIGN_QUIZ_DIR, WRITING_SOCIAL_DIR } from "../../config/paths.ts";
import { asArray, asObject, asString, asStringRecord, type Json } from "../../data/read.ts";
import type { PairLine, Question, ResultPage, SajuCopy, YearLine } from "../types.ts";
import { TEST_ID } from "./client-data.ts";
import { GROUPS, RESULTS } from "./mapping.ts";
import { hobbyModel, type HobbyTestId } from "./variants.ts";
import { bindCopy } from "../../text/phrase.ts";

/** 화면용 원고에서 묶지 않는 칸(파일 경로). */
const DISPLAY_SKIP_KEYS: ReadonlySet<string> = new Set(["imagePath"]);

/** 화면이 쓰는 writing `ui` 키. 생성물에 하나라도 없으면 빌드가 멈춥니다(남는 키는 무시). */
export const UI_KEYS = [
  "title",
  "headerTag",
  "startDesc",
  "startButton",
  "noScript",
  "aboutTitle",
  "birthIntro",
  "birthLabel",
  "birthPlaceholder",
  "solar",
  "lunar",
  "leapMonth",
  "birthErrorInvalid",
  "birthErrorNoLunar",
  "birthErrorRange",
  "timeLabel",
  "timeUnknown",
  "birthPrivacy",
  "aboutNext",
  "aboutSkip",
  "progress",
  "progressBirthLabel",
  "back",
  "waitText",
  "resultHeader",
  "resultLabel",
  "saveImage",
  "savedNotice",
  "linkCopiedNotice",
  "saveFailed",
  "linkFailed",
  "imageSource",
  "pairTitle",
  "pairFriendName",
  "pairMyName",
  "pairLabel",
  "pairPercent",
  "pairScaleTop",
  "pairScaleTopEmoji",
  "pairScaleHigh",
  "pairScaleHighEmoji",
  "pairScaleMid",
  "pairScaleMidEmoji",
  "pairScaleLow",
  "pairScaleLowEmoji",
  "whyTitle",
  "stepTitle",
  "friendsTitle",
  "shareButton",
  "shareText",
  "sajuTitle",
  "elementsTitle",
  "lackChip",
  "bonusChip",
  "yearTitle",
  "sajuNotice",
  "appButton",
  "noBirth",
  "noBirthButton",
  "sharedBand",
  "sharedVisitor",
  "sharedVisitorButton",
  "retry",
  // 참여 집계(D148, writing #1504): 결과 비율 스티커와 누적 참여자 줄
  "statShare",
  "statShareRare",
  "statCount",
] as const;
export type UiKey = (typeof UI_KEYS)[number];
/** v2에만 있는 키(생년월일 장 진행 알림 AQ5 design v2.md 4절, 친구와 나 그림 버튼 AQ5 F22). */
export const V2_UI_KEYS = ["progressBirth", "pairSaveImage"] as const;
type V2UiKey = (typeof V2_UI_KEYS)[number];
/** v2에만 있는 키는 v2에서만 값이 있습니다. 읽을 때는 `variantUi`로. */
/**
 * v2에 있을 수도 있는 키(친구와 나 그림 공유 글 AQ6 F29 `pairShareText`). writing이 넣기 전에는 없고, 없으면 그림만 공유합니다(AQ6-DS4).
 */
export const V2_OPTIONAL_UI_KEYS = ["pairShareText"] as const;
type V2OptionalUiKey = (typeof V2_OPTIONAL_UI_KEYS)[number];
export type UiCopy = Readonly<Record<UiKey, string>> & Readonly<Partial<Record<V2UiKey | V2OptionalUiKey, string>>>;

/** v2에만 있는 ui 키를 읽습니다. 그 변형 원고에 없으면 throw(빌드가 멈춤). */
export function variantUi(ui: UiCopy, key: V2UiKey): string {
  const text = ui[key];
  if (text === undefined) throw new Error(`writing ui.${key}가 없음`);
  return text;
}

export interface NewYearHobbyContent {
  readonly ui: UiCopy;
  readonly questions: readonly Question[];
  readonly groups: readonly { readonly id: string; readonly name: string }[];
  readonly results: readonly ResultPage[];
  readonly saju: SajuCopy;
  readonly pairs: readonly PairLine[];
}

const readJson = (path: string): Json => JSON.parse(readFileSync(path, "utf8")) as Json;

const PINYIN: readonly StemPinyin[] = Object.values(STEM_PINYIN);

function readYear(value: Json | undefined): Readonly<Record<StemPinyin, YearLine>> {
  const object = asObject(value, "saju.year");
  if (Object.keys(object).sort().join() !== [...PINYIN].sort().join()) throw new Error("saju.year: 천간 열 개가 아님");
  return Object.fromEntries(
    PINYIN.map((key) => {
      const line = asObject(object[key], `saju.year.${key}`);
      const path = `saju.year.${key}`;
      return [key, { stem: asString(line.stem, `${path}.stem`), tenGod: asString(line.ten_god, `${path}.ten_god`), text: asString(line.text, `${path}.text`) }];
    }),
  ) as Record<StemPinyin, YearLine>;
}

const cached = new Map<HobbyTestId, NewYearHobbyContent>();

/** 변형의 원고 문항과 선택지 수가 그 점수표와 같은지 봅니다(AQ1-WB1). */
function checkQuestionShape(testId: HobbyTestId, questions: readonly Question[]): void {
  const shape = (counts: readonly number[]): string => counts.join(",");
  const expected = shape(hobbyModel(testId).questions.map((question) => question.choices.length));
  const actual = shape(questions.map((question) => question.options.length));
  if (actual !== expected) throw new Error(`${testId} 원고 문항별 선택지 수 ${actual}, 점수표 ${expected}`);
}

/** 변형의 writing 원고(`<테스트 id>/ko.json`)와 design 결과(그림과 이름은 v1 자산을 함께 씀)를 읽습니다. 기본은 v1. */
export function loadNewYearHobby(testId: HobbyTestId = TEST_ID): NewYearHobbyContent {
  const hit = cached.get(testId);
  if (hit) return hit;
  const writing = asObject(readJson(join(WRITING_SOCIAL_DIR, testId, "ko.json")), "writing");
  const designDir = join(DESIGN_QUIZ_DIR, TEST_ID);
  const design = asObject(readJson(join(designDir, "results.json")), "design");

  const categories = asArray(design.categories, "design.categories").map((category, index) => {
    const object = asObject(category, `design.categories[${index}]`);
    return {
      id: asString(object.id, `design.categories[${index}].id`),
      name: asString(object.name, `design.categories[${index}].name`),
      results: asArray(object.results, `design.categories[${index}].results`).map((result, resultIndex) => {
        const path = `design.categories[${index}].results[${resultIndex}]`;
        const entry = asObject(result, path);
        return { id: asString(entry.id, `${path}.id`), name: asString(entry.name, `${path}.name`), image: asString(entry.image, `${path}.image`) };
      }),
    };
  });
  const designResults = new Map(categories.flatMap((category) => category.results.map((result) => [result.id, { ...result, groupName: category.name }] as const)));

  const writingResults = new Map(
    asArray(writing.results, "writing.results").map((value, index) => {
      const path = `writing.results[${index}]`;
      const result = asObject(value, path);
      const id = asString(result.id, `${path}.id`);
      return [
        id,
        {
          category: asString(result.category, `${path}.category`),
          name: asString(result.name, `${path}.name`),
          scene: asString(result.scene, `${path}.scene`),
          why: asArray(result.why, `${path}.why`).map((line, lineIndex) => asString(line, `${path}.why[${lineIndex}]`)),
          step: asString(result.step, `${path}.step`),
          friends: asArray(result.friends, `${path}.friends`).map((friend, friendIndex) => {
            const entry = asObject(friend, `${path}.friends[${friendIndex}]`);
            return { with: asString(entry.with, `${path}.friends[${friendIndex}].with`), line: asString(entry.line, `${path}.friends[${friendIndex}].line`) };
          }),
        },
      ] as const;
    }),
  );

  const results: ResultPage[] = RESULTS.map((profile) => {
    const fromDesign = designResults.get(profile.id);
    const fromWriting = writingResults.get(profile.id);
    if (!fromDesign) throw new Error(`design results.json에 ${profile.id}가 없음`);
    if (!fromWriting) throw new Error(`writing results에 ${profile.id}가 없음`);
    return {
      id: profile.id,
      group: profile.group,
      groupName: fromDesign.groupName,
      name: fromDesign.name,
      scene: fromWriting.scene,
      why: fromWriting.why,
      step: fromWriting.step,
      friends: fromWriting.friends,
      imagePath: join(designDir, fromDesign.image),
      element: profile.element,
    };
  });

  const ui = asObject(writing.ui, "writing.ui");
  const saju = asObject(writing.saju, "writing.saju");
  const content: NewYearHobbyContent = {
    ui: Object.fromEntries([
      ...[...UI_KEYS, ...(testId === TEST_ID ? [] : V2_UI_KEYS)].map((key) => [key, asString(ui[key], `ui.${key}`)]),
      ...(testId === TEST_ID ? [] : V2_OPTIONAL_UI_KEYS).flatMap((key) => (ui[key] === undefined || ui[key] === "" ? [] : [[key, asString(ui[key], `ui.${key}`)]])),
    ]) as UiCopy,
    questions: asArray(writing.questions, "writing.questions").map((value, index) => {
      const question = asObject(value, `writing.questions[${index}]`);
      return {
        text: asString(question.text, `writing.questions[${index}].text`),
        options: asArray(question.options, `writing.questions[${index}].options`).map((option, optionIndex) =>
          asString(asObject(option, `writing.questions[${index}].options[${optionIndex}]`).text, `writing.questions[${index}].options[${optionIndex}].text`),
        ),
      };
    }),
    groups: GROUPS.map((id) => {
      const category = categories.find((entry) => entry.id === id);
      if (!category) throw new Error(`design categories에 ${id}가 없음`);
      return { id, name: category.name };
    }),
    results,
    saju: {
      why: asStringRecord(saju.why, ELEMENTS, "saju.why"),
      filled: asStringRecord(saju.filled, ELEMENTS, "saju.filled"),
      stronger: asStringRecord(saju.stronger, ELEMENTS, "saju.stronger"),
      year: readYear(saju.year),
    },
    pairs: asArray(writing.pairs, "writing.pairs").map((value, index) => {
      const pair = asObject(value, `writing.pairs[${index}]`);
      const path = `writing.pairs[${index}]`;
      return { a: asString(pair.a, `${path}.a`), b: asString(pair.b, `${path}.b`), case: asString(pair.case, `${path}.case`), line: asString(pair.line, `${path}.line`) };
    }),
  };
  checkQuestionShape(testId, content.questions);
  cached.set(testId, content);
  return content;
}

const displayed = new Map<HobbyTestId, NewYearHobbyContent>();

/**
 * 화면에 넣을 원고(AQ6, design web/quiz/v2.md 6절). v2는 글마다 줄바꿈 구 묶음(덩어리 안 띄어쓰기를 U+00A0)을 적용하고, v1은 그대로입니다(E13).
 * 공유 그림(OG)과 검토 도구는 `loadNewYearHobby`의 원문을 씁니다. 클라이언트가 보내는 공유 글은 `unbindPhrases`로 되돌립니다.
 */
export function displayNewYearHobby(testId: HobbyTestId = TEST_ID): NewYearHobbyContent {
  if (testId === TEST_ID) return loadNewYearHobby(testId);
  const hit = displayed.get(testId);
  if (hit) return hit;
  const content = bindCopy(loadNewYearHobby(testId), DISPLAY_SKIP_KEYS);
  displayed.set(testId, content);
  return content;
}

/** 대조 테스트용: design과 writing 원본의 결과 id, 대분류, 이름 순서. */
export function rawSources(testId: HobbyTestId = TEST_ID): {
  readonly design: readonly { readonly group: string; readonly groupName: string; readonly id: string; readonly name: string }[];
  readonly writing: readonly { readonly category: string; readonly id: string; readonly name: string }[];
} {
  const designDir = join(DESIGN_QUIZ_DIR, TEST_ID);
  const design = asObject(readJson(join(designDir, "results.json")), "design");
  const writing = asObject(readJson(join(WRITING_SOCIAL_DIR, testId, "ko.json")), "writing");
  return {
    design: asArray(design.categories, "categories").flatMap((category) => {
      const object = asObject(category, "category");
      return asArray(object.results, "results").map((result) => {
        const entry = asObject(result, "result");
        return { group: asString(object.id, "id"), groupName: asString(object.name, "name"), id: asString(entry.id, "id"), name: asString(entry.name, "name") };
      });
    }),
    writing: asArray(writing.results, "results").map((result) => {
      const entry = asObject(result, "result");
      return { category: asString(entry.category, "category"), id: asString(entry.id, "id"), name: asString(entry.name, "name") };
    }),
  };
}
