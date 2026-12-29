import { fileURLToPath } from "node:url";
import { checkDist } from "../src/check/dist.ts";

const problems = checkDist(fileURLToPath(new URL("../dist/", import.meta.url)));
for (const problem of problems) console.error(`check-dist: ${problem}`);
if (problems.length > 0) process.exit(1);
console.log("check-dist: 토스 묶음 문제 없음");
