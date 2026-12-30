// 바뀐 파일로 검사 범위를 정합니다. 랜딩(site), 셀프 테스트(social), 토스판(toss)은 서로의 코드를 쓰지 않아 따로 검사할 수 있습니다.
// 쓰는 법: node scripts/scope.ts <비교 기준 ref> → all, none, 또는 빈칸으로 나눈 단위 이름을 출력(예: site toss)
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const UNITS = ["site", "social", "toss"] as const;
export type Unit = (typeof UNITS)[number];

const SITES: readonly Unit[] = ["site", "social"];

/** 위에서부터 처음 맞는 규칙을 씁니다. */
const RULES: readonly (readonly [pattern: RegExp, units: readonly Unit[]])[] = [
  // 시험이 읽는 문서
  [/^docs\/legal\/[^/]+\//, ["site"]],
  [/^docs\/specs\/[^/]*-wb2-[^/]*\.md$/, ["social"]],
  // 빌드와 시험이 읽지 않는 것
  [/\.md$/, []],
  [/^web\/(?:docs|deploy)\//, []],
  // 한 사이트만 쓰는 것
  [/^web\/site\//, ["site"]],
  [/^web\/e2e\/(?:landing|legal)\.spec\.ts$/, ["site"]],
  [/^web\/(?:social|packages\/(?:saju|quiz))\//, ["social"]],
  [/^web\/e2e\/(?:social[^/]*|review-artifact)\.spec\.ts$/, ["social"]],
  [/^web\/e2e\/(?:app-bar|quiz-stats|quiz-v2)\.ts$/, ["social"]],
  [/^web\/(?:toss\/|e2e\/toss[^/]*\.ts$)/, ["toss"]],
  // 모든 시험이 같이 쓰는 설정
  [/^web\/e2e\/(?:playwright\.config|local-only\.spec)\.ts$/, UNITS],
  [/^web\/e2e\//, SITES],
  // 공용 패키지, 설정, lockfile과 새로 생긴 자리
  [/^web\/|^\.github\/workflows\/web\.yml$/, UNITS],
  // 다른 단위가 주는 계약 파일. 새 파일을 읽기 시작하면 여기와 tools/drift/units.sh(지휘 소유)에 더합니다.
  [/^docs\/identity\/design\/web\/quiz\//, ["social"]],
  [/^docs\/identity\/design\/web\/toss\//, ["toss"]],
  [/^docs\/identity\/design\/web\//, ["site"]],
  [/^docs\/identity\/design\/(?:tokens|logo)\//, UNITS],
  // ko 원고는 셀프 테스트의 404 페이지도 읽습니다.
  [/^docs\/identity\/writing\/generated\/(?:web\/ko\.json$|store\/)/, SITES],
  [/^docs\/identity\/writing\/generated\/web\//, ["site"]],
  [/^docs\/identity\/writing\/(?:generated\/)?social\//, ["social"]],
  [/^docs\/ia\/site\.json$/, ["site"]],
  [/^docs\/ia\/toss\.json$/, ["toss"]],
  [/^docs\/identity\/writing\/generated\/toss\//, ["toss"]],
  [/^server\/api\/examples\/new-year-report-[^/]*\.json$/, ["toss"]],
  [/^server\/api\/openapi\.yaml$/, ["toss"]],
  [/^core\/manseryeok_cases\.json$/, ["social"]],
];

function fileUnits(path: string): readonly Unit[] {
  return RULES.find(([pattern]) => pattern.test(path))?.[1] ?? [];
}

export function scopeOf(changed: readonly string[]): readonly Unit[] {
  const units = new Set(changed.flatMap(fileUnits));
  return UNITS.filter((unit) => units.has(unit));
}

/** scripts/run-scoped.sh와 CI의 WEB_SCOPE가 읽는 이름. */
export function scopeName(units: readonly Unit[]): string {
  if (units.length === UNITS.length) return "all";
  return units.length === 0 ? "none" : units.join(" ");
}

/** 기준 ref에서 갈라진 뒤 바뀐 파일. commit하지 않은 것과 새 파일도 넣습니다. */
function changedFiles(base: string): string[] {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const git = (...args: string[]) => execFileSync("git", ["-c", "core.quotePath=false", ...args], { cwd: root, encoding: "utf8" });
  const forkPoint = git("merge-base", base, "HEAD").trim();
  // 이름을 바꾸거나 옮긴 파일은 옛 자리도 봐야 해서 rename을 묶지 않습니다.
  const output = git("diff", "--name-only", "--no-renames", forkPoint) + git("ls-files", "--others", "--exclude-standard");
  return output.split("\n").filter((path) => path !== "");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = process.argv[2];
  if (base === undefined) throw new Error("비교 기준 ref가 필요합니다. 예: node scripts/scope.ts origin/staging");
  console.log(scopeName(scopeOf(changedFiles(base))));
}
