// 저장소 안에서 social 사이트가 읽는 계약 파일 경로입니다.
import { REPO_ROOT } from "@myungli/tokens";
import { join } from "node:path";

/** writing social 생성물. 테스트마다 `<테스트 id>/<언어>.json`. */
export const WRITING_SOCIAL_DIR = join(REPO_ROOT, "docs/identity/writing/generated/social/");
/** design 셀프 테스트 명세와 그림. 테스트마다 `<테스트 id>/`(results.json, results/*.webp). */
export const DESIGN_SELF_TEST_DIR = join(REPO_ROOT, "docs/identity/design/web/self-test/");
/** 판정 대응의 원본인 지휘 메모. 대응표 테스트가 표를 읽어 맞춥니다. */
export const NEW_YEAR_HOBBY_SPEC_PATH = join(REPO_ROOT, "docs/specs/2026-11-30-wb2-new-year-hobby-design.md");
/** server 참여 집계의 허용 목록 계약 파일(#1503). `pnpm --filter social gen-self-test-results`가 만듭니다. */
export const SELF_TEST_RESULTS_PATH = join(REPO_ROOT, "web/social/contracts/self-test-results.json");
