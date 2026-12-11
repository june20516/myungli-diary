// 빌드 때 writing 생성물과 design results.json을 읽어 점수표와 합칩니다(Node 전용).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { STEM_PINYIN, type StemPinyin } from "@myungli/saju";
import { DESIGN_QUIZ_DIR, WRITING_SOCIAL_DIR } from "../../config/paths.ts";
import { asArray, asObject, asString, type Json } from "../../data/read.ts";
import { TEST_ID } from "./client-data.ts";
import { TARGETS, WAYS } from "./mapping.ts";
import { resolutionModel, type ResolutionTestId } from "./variants.ts";
import { bindCopy } from "../../text/phrase.ts";

/** 화면용 원고에서 묶지 않는 칸(파일 경로). */
const DISPLAY_SKIP_KEYS: ReadonlySet<string> = new Set(["imagePath"]);

/** 두 변형 화면이 함께 쓰는 writing `ui` 키. 생성물에 하나라도 없으면 빌드가 멈춥니다(남는 키는 무시). */
export const UI_KEYS = [
  "title",
  "startYear",
  "startTitle",
  "startDesc",
  "startMeta",
  "startButton",
  "noScript",
  "aboutTitle",
  "birthIntro",
  "birthLabel",
  "birthPlaceholder",
  "solar",
  "lunar",
  "leapMonth",
  "timeLabel",
  "timeUnknown",
  "birthErrorInvalid",
  "birthErrorNoLunar",
  "birthErrorRange",
  "birthPrivacy",
  "aboutNext",
  "aboutSkip",
  "progress",
  "progressBirthLabel",
  "back",
  "waitText",
  "saveImage",
  "savedNotice",
  "linkCopiedNotice",
  "saveFailed",
  "linkFailed",
  "imageSource",
  "sharedBand",
  "goalsTitle",
  "goalRank1",
  "goalRank2",
  "sealLuck",
  "goalMatch",
  "sealMatch",
  "firstTitle",
  "styleTitleMine",
  "styleTitleOther",
  "luckTitle",
  "yearTitle",
  "dayLabel",
  "barAnswer",
  "barLuck",
  "barLegend",
  "sajuNotice",
  "appButton",
  "lockTitle",
  "lockButton",
  "shareButton",
  "shareText",
  "meTooTitle",
  "meTooText",
  "meTooButton",
  "retry",
  "saveHeader",
  // 참여 집계(D148, writing #1504): 결과 비율 스티커와 누적 참여자 줄
  "statShare",
  "statShareRare",
  "statCount",
] as const;
export type UiKey = (typeof UI_KEYS)[number];

/** v1 결과지에만 있는 칸의 키(같이 하기, 근거 답, 메이트). v2는 이 칸을 뺐고 읽지 않습니다(AQ2 F6~F8, AQ2-WR4). */
export const V1_UI_KEYS = ["weaveTitle", "answersTitle", "friendsTitle", "friendsDesc"] as const;
/** v2에만 있는 키(장면 머리말 AQ2 F5, 생년월일 장 진행 글 AQ5 design v2.md 4절). */
export const V2_UI_KEYS = ["sceneLead", "progressBirth"] as const;
type V1UiKey = (typeof V1_UI_KEYS)[number];
type V2UiKey = (typeof V2_UI_KEYS)[number];

/** 변형에만 있는 키는 그 변형에서만 값이 있습니다. 읽을 때는 `variantUi`로. */
export type UiCopy = Readonly<Record<UiKey, string>> & Readonly<Partial<Record<V1UiKey | V2UiKey, string>>>;

/** 변형에만 있는 ui 키를 읽습니다. 그 변형 원고에 없으면 throw(빌드가 멈춤). */
export function variantUi(ui: UiCopy, key: V1UiKey | V2UiKey): string {
  const text = ui[key];
  if (text === undefined) throw new Error(`writing ui.${key}가 없음`);
  return text;
}

const WHY_KEYS = ["answer", "luck", "match"] as const;

export interface ResolutionResult {
  readonly id: string;
  readonly target: string;
  readonly way: string;
  readonly name: string;
  readonly scene: string;
  readonly first: string;
  /** 메이트 둘(v1만, v2는 칸을 뺌). */
  readonly mates: readonly [string, string] | null;
  /** design 그림 파일 절대 경로(webp). */
  readonly imagePath: string;
}

export interface ResolutionContent {
  readonly ui: UiCopy;
  readonly targets: readonly { readonly id: string; readonly name: string }[];
  readonly ways: readonly { readonly id: string; readonly name: string; readonly style: string }[];
  readonly results: readonly ResolutionResult[];
  /** `<주 목표>|<곁 목표>` → 한 줄(v1만, v2는 빈 표). */
  readonly weave: Readonly<Record<string, string>>;
  readonly match: Readonly<Record<string, string>>;
  readonly why: Readonly<Record<(typeof WHY_KEYS)[number], string>>;
  readonly year: Readonly<Record<StemPinyin, { readonly stem: string; readonly ding: string; readonly ji: string; readonly text: string }>>;
  readonly questions: readonly { readonly text: string; readonly options: readonly string[] }[];
}

const readJson = (path: string): Json => JSON.parse(readFileSync(path, "utf8")) as Json;

const PINYIN: readonly StemPinyin[] = Object.values(STEM_PINYIN);

/** 키 집합이 정확히 keys인 객체를 읽어 키마다 reader로 바꿉니다. */
function readKeyed<K extends string, V>(value: Json | undefined, keys: readonly K[], path: string, reader: (item: Json | undefined, itemPath: string) => V): Record<K, V> {
  const object = asObject(value, path);
  if (Object.keys(object).sort().join() !== [...keys].sort().join()) throw new Error(`${path}: 키 ${Object.keys(object).sort().join(",")}, 기대 ${[...keys].sort().join(",")}`);
  return Object.fromEntries(keys.map((key) => [key, reader(object[key], `${path}.${key}`)])) as Record<K, V>;
}

function readIdNames(value: Json | undefined, path: string, ids: readonly string[]): { id: string; name: string; object: { readonly [key: string]: Json } }[] {
  const list = asArray(value, path).map((entry, index) => {
    const object = asObject(entry, `${path}[${index}]`);
    return { id: asString(object.id, `${path}[${index}].id`), name: asString(object.name, `${path}[${index}].name`), object };
  });
  if (list.map((entry) => entry.id).join() !== ids.join()) throw new Error(`${path}: id ${list.map((entry) => entry.id).join(",")}, 기대 ${ids.join(",")}`);
  return list;
}

const cached = new Map<ResolutionTestId, ResolutionContent>();

function readMates(value: Json | undefined, path: string): readonly [string, string] {
  const [first, second, ...rest] = asArray(value, path).map((mate, index) => asString(mate, `${path}[${index}]`));
  if (first === undefined || second === undefined || rest.length > 0) throw new Error(`${path}: 둘이 아님`);
  return [first, second];
}

/** 변형의 원고 문항과 선택지 수가 그 점수표와 같은지 봅니다(AQ1-WB1). */
function checkQuestionShape(testId: ResolutionTestId, questions: ResolutionContent["questions"]): void {
  const shape = (counts: readonly number[]): string => counts.join(",");
  const expected = shape(resolutionModel(testId).questions.map((choices) => choices.length));
  const actual = shape(questions.map((question) => question.options.length));
  if (actual !== expected) throw new Error(`${testId} 원고 문항별 선택지 수 ${actual}, 점수표 ${expected}`);
}

/**
 * 변형의 writing 원고(`<테스트 id>/ko.json`)와 design 결과 그림(v1 자산을 함께 씀)을 읽습니다. 기본은 v1.
 */
export function loadNewYearResolution(testId: ResolutionTestId = TEST_ID): ResolutionContent {
  const hit = cached.get(testId);
  if (hit) return hit;
  const writing = asObject(readJson(join(WRITING_SOCIAL_DIR, testId, "ko.json")), "writing");
  const designDir = join(DESIGN_QUIZ_DIR, TEST_ID);
  const design = asObject(readJson(join(designDir, "results.json")), "design");
  const isV1 = testId === TEST_ID;

  const designImages = new Map(
    asArray(design.targets, "design.targets").flatMap((target, index) =>
      asArray(asObject(target, `design.targets[${index}]`).results, `design.targets[${index}].results`).map((result, resultIndex) => {
        const path = `design.targets[${index}].results[${resultIndex}]`;
        const entry = asObject(result, path);
        return [asString(entry.id, `${path}.id`), asString(entry.image, `${path}.image`)] as const;
      }),
    ),
  );

  const results: ResolutionResult[] = asArray(writing.results, "writing.results").map((value, index) => {
    const path = `writing.results[${index}]`;
    const result = asObject(value, path);
    const id = asString(result.id, `${path}.id`);
    const image = designImages.get(id);
    if (!image) throw new Error(`design results.json에 ${id}가 없음`);
    const mates = isV1 ? readMates(result.mates, `${path}.mates`) : null;
    return {
      id,
      target: asString(result.target, `${path}.target`),
      way: asString(result.way, `${path}.way`),
      // 이름은 writing 원고(AQ2-WR3: v2 이름은 v1과 다름). v1은 design 이름과 같음을 데이터 테스트가 대조합니다.
      name: asString(result.name, `${path}.name`),
      scene: asString(result.scene, `${path}.scene`),
      first: asString(result.first, `${path}.first`),
      mates,
      imagePath: join(designDir, image),
    };
  });

  const weave: Record<string, string> = {};
  (isV1 ? asArray(writing.weave, "writing.weave") : []).forEach((value, index) => {
    const path = `writing.weave[${index}]`;
    const entry = asObject(value, path);
    const key = `${asString(entry.main, `${path}.main`)}|${asString(entry.side, `${path}.side`)}`;
    if (key in weave) throw new Error(`${path}: ${key} 중복`);
    weave[key] = asString(entry.line, `${path}.line`);
  });

  const ui = asObject(writing.ui, "writing.ui");
  const content: ResolutionContent = {
    ui: Object.fromEntries([...UI_KEYS, ...(isV1 ? V1_UI_KEYS : V2_UI_KEYS)].map((key) => [key, asString(ui[key], `ui.${key}`)])) as UiCopy,
    targets: readIdNames(writing.targets, "writing.targets", TARGETS).map(({ id, name }) => ({ id, name })),
    ways: readIdNames(writing.ways, "writing.ways", WAYS).map(({ id, name, object }) => ({ id, name, style: asString(object.style, `writing.ways.${id}.style`) })),
    results,
    weave,
    match: readKeyed(writing.match, TARGETS, "writing.match", asString),
    why: readKeyed(writing.why, WHY_KEYS, "writing.why", asString),
    year: readKeyed(writing.year, PINYIN, "writing.year", (value, path) => {
      const line = asObject(value, path);
      return { stem: asString(line.stem, `${path}.stem`), ding: asString(line.ding, `${path}.ding`), ji: asString(line.ji, `${path}.ji`), text: asString(line.text, `${path}.text`) };
    }),
    questions: asArray(writing.questions, "writing.questions").map((value, index) => {
      const question = asObject(value, `writing.questions[${index}]`);
      return {
        text: asString(question.text, `writing.questions[${index}].text`),
        options: asArray(question.options, `writing.questions[${index}].options`).map((option, optionIndex) =>
          asString(asObject(option, `writing.questions[${index}].options[${optionIndex}]`).text, `writing.questions[${index}].options[${optionIndex}].text`),
        ),
      };
    }),
  };
  checkQuestionShape(testId, content.questions);
  cached.set(testId, content);
  return content;
}

const displayed = new Map<ResolutionTestId, ResolutionContent>();

/**
 * 화면에 넣을 원고(AQ6, design web/quiz/v2.md 6절). v2는 글마다 줄바꿈 구 묶음(덩어리 안 띄어쓰기를 U+00A0)을 적용하고, v1은 그대로입니다(E13).
 * 공유 그림(OG)과 검토 도구는 `loadNewYearResolution`의 원문을 씁니다. 클라이언트가 보내는 공유 글은 `unbindPhrases`로 되돌립니다.
 */
export function displayNewYearResolution(testId: ResolutionTestId = TEST_ID): ResolutionContent {
  if (testId === TEST_ID) return loadNewYearResolution(testId);
  const hit = displayed.get(testId);
  if (hit) return hit;
  const content = bindCopy(loadNewYearResolution(testId), DISPLAY_SKIP_KEYS);
  displayed.set(testId, content);
  return content;
}

/** 대조 테스트용: design과 writing 원본의 결과 id, 대상, 이름 순서. `loadNewYearResolution`이 합친 값과 견주려고 일부러 합치지 않고 원본을 따로 읽습니다(같은 파일을 다시 파싱하는 것이 의도). */
export function rawSources(testId: ResolutionTestId = TEST_ID): {
  readonly design: readonly { readonly target: string; readonly targetName: string; readonly id: string; readonly name: string }[];
  readonly writing: readonly { readonly target: string; readonly way: string; readonly id: string; readonly name: string }[];
} {
  const designDir = join(DESIGN_QUIZ_DIR, TEST_ID);
  const design = asObject(readJson(join(designDir, "results.json")), "design");
  const writing = asObject(readJson(join(WRITING_SOCIAL_DIR, testId, "ko.json")), "writing");
  return {
    design: asArray(design.targets, "targets").flatMap((target) => {
      const object = asObject(target, "target");
      return asArray(object.results, "results").map((result) => {
        const entry = asObject(result, "result");
        return { target: asString(object.id, "id"), targetName: asString(object.name, "name"), id: asString(entry.id, "id"), name: asString(entry.name, "name") };
      });
    }),
    writing: asArray(writing.results, "results").map((result) => {
      const entry = asObject(result, "result");
      return { target: asString(entry.target, "target"), way: asString(entry.way, "way"), id: asString(entry.id, "id"), name: asString(entry.name, "name") };
    }),
  };
}
