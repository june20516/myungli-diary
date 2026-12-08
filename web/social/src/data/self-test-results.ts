// 셀프 테스트 허용 목록 계약(`contracts/self-test-results.json`)을 design results.json에서 만듭니다(Node 전용).
// 두 테스트의 results.json 구조가 달라(categories, targets) 여기서 한 모양으로 정규화합니다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DESIGN_SELF_TEST_DIR } from "../config/paths.ts";
import { asArray, asObject, asString, type Json } from "./read.ts";

export interface SelfTestResults {
  readonly tests: Readonly<Record<string, readonly string[]>>;
}

/** 허용 목록에 담을 테스트와 design results.json에서 결과가 든 묶음 키. 공개 순서 규칙은 server spec 6절. */
const TESTS = [
  { id: "new-year-hobby", groupKey: "categories" },
  { id: "new-year-resolution", groupKey: "targets" },
] as const;

function readResultIds(testId: string, groupKey: string): string[] {
  const path = join(DESIGN_SELF_TEST_DIR, testId, "results.json");
  const root = asObject(JSON.parse(readFileSync(path, "utf8")) as Json, path);
  return asArray(root[groupKey], `${path}.${groupKey}`).flatMap((group, groupIndex) =>
    asArray(asObject(group, `${groupKey}[${groupIndex}]`).results, `${groupKey}[${groupIndex}].results`).map((entry, index) =>
      asString(asObject(entry, `${groupKey}[${groupIndex}].results[${index}]`).id, `${groupKey}[${groupIndex}].results[${index}].id`),
    ),
  );
}

export function buildSelfTestResults(): SelfTestResults {
  return { tests: Object.fromEntries(TESTS.map(({ id, groupKey }) => [id, readResultIds(id, groupKey)])) };
}

/** 파일에 쓰는 글자(2칸 들여쓰기, 끝 줄바꿈). */
export function serializeSelfTestResults(results: SelfTestResults): string {
  return `${JSON.stringify(results, null, 2)}\n`;
}
