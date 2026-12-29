import { fileURLToPath } from "node:url";
import { checkDist } from "../src/check/dist.ts";
import { isRelease, releaseEnvProblems } from "../src/check/release.ts";

const release = isRelease(process.env);
const problems = [...releaseEnvProblems(process.env), ...checkDist(fileURLToPath(new URL("../dist/", import.meta.url)), { release })];
for (const problem of problems) console.error(`check-dist: ${problem}`);
if (problems.length > 0) process.exit(1);
console.log(`check-dist: 토스 묶음 문제 없음(${release ? "올릴 묶음" : "로컬 이름"}, server ${process.env.VITE_SERVER_ORIGIN ?? "기본값 staging"})`);
