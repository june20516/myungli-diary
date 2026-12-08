// 허용 목록 계약 파일을 design results.json에서 다시 만듭니다. 실행: pnpm --filter social gen-self-test-results
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { SELF_TEST_RESULTS_PATH } from "../src/config/paths.ts";
import { buildSelfTestResults, serializeSelfTestResults } from "../src/data/self-test-results.ts";

mkdirSync(dirname(SELF_TEST_RESULTS_PATH), { recursive: true });
writeFileSync(SELF_TEST_RESULTS_PATH, serializeSelfTestResults(buildSelfTestResults()));
console.log(`${SELF_TEST_RESULTS_PATH}를 썼습니다.`);
