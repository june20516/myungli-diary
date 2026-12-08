// 허용 목록 계약 파일을 design results.json에서 다시 만듭니다. 실행: pnpm --filter social gen-quiz-results
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { QUIZ_RESULTS_PATH } from "../src/config/paths.ts";
import { buildQuizResults, serializeQuizResults } from "../src/data/quiz-results.ts";

mkdirSync(dirname(QUIZ_RESULTS_PATH), { recursive: true });
writeFileSync(QUIZ_RESULTS_PATH, serializeQuizResults(buildQuizResults()));
console.log(`${QUIZ_RESULTS_PATH}를 썼습니다.`);
