// 신년 목표 점수 표기 해석(테스트와 분포 측정 스크립트 공용): 지휘 메모 2절 표와 writing 원고 선택지 `map`은 "일 2, 갓생 1" 형식입니다.
import type { GoalChoice } from "@myungli/quiz";

/** 메모가 쓰는 값 이름 → 1절 id. */
export const TARGET_KO: Readonly<Record<string, string>> = { 몸: "body", 돈: "money", 일: "work", 공부: "study", 여행: "travel", 관계: "people", 마음: "mind" };
export const WAY_KO: Readonly<Record<string, string>> = { 갓생: "godsaeng", 루틴: "routine", 인증: "proof", 기록: "log", 모임: "crew", 작심삼일: "restart", 걍생: "easy" };

/** "일 2, 갓생 1" → 대상과 방식 점수. "없음"은 빈 값. 모르는 값 이름이면 throw. */
export function parseScore(cell: string): GoalChoice {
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
