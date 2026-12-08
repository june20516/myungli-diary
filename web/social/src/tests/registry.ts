// social의 테스트 목록. 빌드 검사(결과 페이지, OG)와 글꼴 글자 모음이 이 목록을 돕니다(Node 전용).
import { RESULTS } from "./new-year-hobby/mapping.ts";
import { TEST_ID as NEW_YEAR_HOBBY_ID } from "./new-year-hobby/client-data.ts";
import { loadNewYearHobby } from "./new-year-hobby/load.ts";

export interface SocialTest {
  readonly id: string;
  readonly resultIds: readonly string[];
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

export const TESTS: readonly SocialTest[] = [
  { id: NEW_YEAR_HOBBY_ID, resultIds: RESULTS.map((result) => result.id), texts: newYearHobbyTexts },
];
