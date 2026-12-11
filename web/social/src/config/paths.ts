// 저장소 안에서 social 사이트가 읽는 계약 파일 경로입니다.
import { REPO_ROOT } from "@myungli/tokens";
import { join } from "node:path";

/** writing social 생성물. 테스트마다 `<테스트 id>/<언어>.json`. */
export const WRITING_SOCIAL_DIR = join(REPO_ROOT, "docs/identity/writing/generated/social/");
/** writing social 원고 원본(`<테스트 id>.ko.yaml`). 신년 목표 v2 점수 대조가 선택지 `map` 표시를 읽습니다(AQ1-WB1). */
export const WRITING_SOCIAL_SOURCE_DIR = join(REPO_ROOT, "docs/identity/writing/social/");
/** design 셀프 테스트 명세와 그림. 테스트마다 `<테스트 id>/`(results.json, results/*.webp). */
export const DESIGN_QUIZ_DIR = join(REPO_ROOT, "docs/identity/design/web/quiz/");
/** 판정 대응의 원본인 지휘 메모. 대응표 테스트가 표를 읽어 맞춥니다. */
export const NEW_YEAR_HOBBY_SPEC_PATH = join(REPO_ROOT, "docs/specs/2026-11-30-wb2-new-year-hobby-design.md");
/** 신년 목표 판정 대응의 원본인 지휘 메모. 대응표 테스트가 표를 읽어 맞춥니다. */
export const NEW_YEAR_RESOLUTION_SPEC_PATH = join(REPO_ROOT, "docs/specs/2026-12-01-wb2-new-year-resolution-design.md");
/** writing 스토어 생성물. 앱 이름(`<언어>.store.app-name.appName`)을 읽습니다. */
export const STORE_LISTING_PATH = join(REPO_ROOT, "docs/identity/writing/generated/store/listing.json");
/** server 참여 집계의 허용 목록 계약 파일(#1503). `pnpm --filter social gen-quiz-results`가 만듭니다. */
export const QUIZ_RESULTS_PATH = join(REPO_ROOT, "web/social/contracts/quiz-results.json");
