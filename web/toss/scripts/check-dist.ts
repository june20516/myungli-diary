import { fileURLToPath } from "node:url";
import { checkDist } from "../src/check/dist.ts";
import { LOCAL_APP_NAME } from "../src/app-name.ts";

const release = (process.env.TOSS_APP_NAME ?? LOCAL_APP_NAME) !== LOCAL_APP_NAME;

const problems = checkDist(fileURLToPath(new URL("../dist/", import.meta.url)), { release });
for (const problem of problems) console.error(`check-dist: ${problem}`);
if (problems.length > 0) process.exit(1);
console.log("check-dist: 토스 묶음 문제 없음");
