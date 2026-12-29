// 저장소 안에서 사이트가 읽는 계약 파일 경로입니다.
import { REPO_ROOT } from "@myungli/tokens";
import { join } from "node:path";

/** IA 랜딩과 social 화면 목록(D146). */
export const SITE_IA_PATH = join(REPO_ROOT, "docs/ia/site.json");
/** writing 웹 원고 생성물(#1329에서 writing이 정함). 언어마다 `<언어>.json`. */
export const WRITING_WEB_DIR = join(REPO_ROOT, "docs/identity/writing/generated/web/");
/** writing 지원 페이지 원고 생성물(#1872). 법적 문서의 머리 띠와 아래쪽 글자도 여기 있습니다. */
export const WRITING_SUPPORT_DIR = join(WRITING_WEB_DIR, "support/");
/** 이용약관과 개인정보 처리방침 원문. `<언어>/<문서>.md`. */
export const LEGAL_SOURCE_DIR = join(REPO_ROOT, "docs/legal/");
/** design 법적 문서 스타일(V145). 고치지 않고 그대로 씁니다. */
export const LEGAL_STYLE_PATH = join(REPO_ROOT, "docs/identity/design/web/legal/legal.css");
/** writing 스토어 등록정보 생성물. 앱 이름을 여기서 읽습니다. */
export const STORE_LISTING_PATH = join(REPO_ROOT, "docs/identity/writing/generated/store/listing.json");
