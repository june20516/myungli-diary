// astro build 뒤에 돕니다. 문제가 있으면 목록을 내고 exit 1입니다.
import { fileURLToPath } from "node:url";
import { checkSocialDist } from "../src/check/dist.ts";
import { socialConfig } from "../src/config/site.ts";
import { TESTS } from "../src/tests/registry.ts";

const distDir = fileURLToPath(new URL("../dist/", import.meta.url));
const problems = checkSocialDist(distDir, socialConfig.origin, TESTS, { prod: socialConfig.indexable });
if (problems.length > 0) {
  console.error(`check-dist: 문제 ${problems.length}개\n${problems.join("\n")}`);
  process.exit(1);
}
console.log(`check-dist: OK (${socialConfig.origin})`);
