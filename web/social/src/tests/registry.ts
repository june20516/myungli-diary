// social의 테스트 목록. 빌드 검사(결과 페이지, OG)와 글꼴 글자 모음이 이 목록을 돕니다(Node 전용).
import { TEST_ID as NEW_YEAR_HOBBY_ID } from "./new-year-hobby/client-data.ts";
import { loadNewYearHobby } from "./new-year-hobby/load.ts";
import { RESULTS } from "./new-year-hobby/mapping.ts";
import { TEST_ID as NEW_YEAR_RESOLUTION_ID } from "./new-year-resolution/client-data.ts";
import { loadNewYearResolution } from "./new-year-resolution/load.ts";

export interface SocialTest {
  readonly id: string;
  readonly resultIds: readonly string[];
  /** 결과 페이지 정적 HTML에 있으면 안 되는 내 결과 전용 글(빌드 검사). */
  readonly privateTexts?: readonly string[];
  /** 이 테스트 화면에 나오는 글(글꼴 글자 모음용). */
  texts(): string[];
}

function newYearHobbyTexts(): string[] {
  const content = loadNewYearHobby();
  return [
    ...Object.values(content.ui),
    ...content.questions.flatMap((question) => [question.text, ...question.options]),
    ...content.groups.map((group) => group.name),
    ...content.results.flatMap((result) => [result.name, result.scene, ...result.why, result.step, ...result.friends.map((friend) => friend.line)]),
    ...Object.values(content.saju.why),
    ...Object.values(content.saju.filled),
    ...Object.values(content.saju.stronger),
    ...Object.values(content.saju.year).flatMap((line) => [line.stem, line.tenGod, line.text]),
    ...content.pairs.map((pair) => pair.line),
  ];
}

function newYearResolutionTexts(): string[] {
  const content = loadNewYearResolution();
  return [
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
}

/** 응답과 생년월일에서 나오는 글: 같이 하기 줄, 축하 줄, 정미년 풀이, 문항과 내 답. */
function newYearResolutionPrivateTexts(): string[] {
  const content = loadNewYearResolution();
  return [
    ...Object.values(content.weave),
    ...Object.values(content.match),
    ...Object.values(content.year).map((line) => line.text),
    ...content.questions.flatMap((question) => [question.text, ...question.options]),
  ];
}

export const TESTS: readonly SocialTest[] = [
  { id: NEW_YEAR_HOBBY_ID, resultIds: RESULTS.map((result) => result.id), texts: newYearHobbyTexts },
  { id: NEW_YEAR_RESOLUTION_ID, resultIds: loadNewYearResolution().results.map((result) => result.id), texts: newYearResolutionTexts, privateTexts: newYearResolutionPrivateTexts() },
];
