// AUDESQ Debrief 데이터 수집: Ledger(Charter, H-hour와 Landed 표지, Ruling), Sortie 라벨 Issue와 PR, PR 검사 시간을 모아 data.json으로 씁니다.
// 사용: node tools/audesq/report/collect.mjs AQ1 <출력 폴더>   (gh 로그인 필요, 쓰기 없음)
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = "june20516/myungli-diary";
const [aq, outDir] = process.argv.slice(2);
if (!/^AQ\d+$/.test(aq ?? "") || !outDir) {
  console.error("사용: node collect.mjs AQ<번호> <출력 폴더>");
  process.exit(2);
}

const UNITS = ["root", "core", "server", "app", "web", "writing", "design"];

function gh(args) {
  return JSON.parse(execFileSync("gh", ["-R", REPO, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
}

/** "번호: 값" 줄들을 칸 객체로 읽습니다. 칸 이름은 README §5와 같습니다. 번호가 여럿이면 번호마다 하나씩 돌려줍니다. */
function parseRulings({ body, createdAt, url }) {
  const field = (name) => body.match(new RegExp(`^\\s*${name}:\\s*(.*)$`, "m"))?.[1].trim() ?? "";
  const refs = (text) => [...text.matchAll(/AQ\d+-[A-Z]+\d+|#\d+/g)].map((m) => m[0]);
  const ids = refs(field("번호"));
  if (ids.length === 0) throw new Error(`번호가 없는 Ruling입니다. README §5의 형식으로 고친 뒤 다시 모으세요: ${url}`);
  return ids.map((id) => ({
    id,
    by: field("누가"),
    type: field("종류"),
    answers: field("답하는 Uplink"),
    deviation: field("Deviation") || "없음",
    palate: field("Palate") === "예",
    causes: refs(field("원인")),
    what: field("무엇"),
    why: field("근거"),
    related: refs(field("관련")),
    at: createdAt,
    url,
  }));
}

function unitOf(labels, headRefName) {
  const to = labels.map((l) => l.name).find((n) => n.startsWith("to:"));
  if (to) return to.slice(3);
  const head = headRefName?.split("/")[0];
  return UNITS.includes(head) ? head : "root";
}

/** 마지막 커밋 검사들의 처음 시작부터 마지막 끝까지(초). 검사가 없으면 null. */
function checkSpan(rollup) {
  const times = (rollup ?? []).filter((c) => c.startedAt && c.completedAt && !c.startedAt.startsWith("0001"));
  if (times.length === 0) return null;
  const start = Math.min(...times.map((c) => Date.parse(c.startedAt)));
  const end = Math.max(...times.map((c) => Date.parse(c.completedAt)));
  return Math.round((end - start) / 1000);
}

const track = gh(["issue", "list", "--label", "audesq:ledger", "--label", `audesq:${aq}`, "--state", "all", "--limit", "1",
  "--json", "number"])[0];
if (!track) {
  console.error(`${aq} Ledger(라벨 audesq:ledger, audesq:${aq})가 없습니다.`);
  process.exit(1);
}
const trackFull = gh(["issue", "view", String(track.number), "--json", "number,title,body,url,createdAt,closedAt,comments"]);
const marker = (name) => trackFull.comments.find((c) => c.body.includes(`<!-- audesq-${name} -->`));

const rulings = trackFull.comments
  .filter((c) => c.body.includes("<!-- audesq-ruling -->"))
  .flatMap(parseRulings);

const issues = gh(["issue", "list", "--label", `audesq:${aq}`, "--state", "all", "--limit", "200",
  "--json", "number,title,url,labels,createdAt,closedAt,state"])
  .filter((i) => i.number !== track.number)
  .map((i) => ({ kind: "issue", number: i.number, title: i.title, url: i.url, unit: unitOf(i.labels), createdAt: i.createdAt,
    endAt: i.closedAt, state: i.state }));

const prs = gh(["pr", "list", "--label", `audesq:${aq}`, "--state", "all", "--limit", "200",
  "--json", "number,title,url,labels,headRefName,createdAt,mergedAt,closedAt,state,body,statusCheckRollup"])
  .map((p) => ({ kind: "pr", number: p.number, title: p.title, url: p.url, unit: unitOf([], p.headRefName),
    createdAt: p.createdAt, endAt: p.mergedAt ?? p.closedAt, state: p.state, merged: Boolean(p.mergedAt),
    closes: [...(p.body ?? "").matchAll(/(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?|참고):?\s+#(\d+)/gi)].map((m) => `#${m[1]}`),
    checkSeconds: checkSpan(p.statusCheckRollup) }));

const data = {
  aq,
  collectedAt: new Date().toISOString(),
  track: { number: trackFull.number, title: trackFull.title, url: trackFull.url, body: trackFull.body,
    createdAt: trackFull.createdAt, closedAt: trackFull.closedAt },
  hHourAt: marker("h-hour")?.createdAt ?? trackFull.createdAt,
  landedAt: marker("landed")?.createdAt ?? trackFull.closedAt,
  landedNote: marker("landed")?.body ?? "",
  rulings,
  items: [...issues, ...prs].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
};

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "data.json"), JSON.stringify(data, null, 1));
copyFileSync(join(dirname(fileURLToPath(import.meta.url)), "index.html"), join(outDir, "index.html"));
console.log(`${aq}: Ruling ${rulings.length}, Issue ${issues.length}, PR ${prs.length} → ${outDir}`);
