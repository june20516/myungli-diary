// AUDESQ 진행 페이지: GitHub 기록과 지휘가 쓴 notes.json을 합쳐 index.html을 만듭니다.
// 사용: node tools/audesq/progress/build.mjs <폴더>   (폴더에 notes.json이 있어야 함. gh 로그인 필요, 읽기만)
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const REPO = "june20516/myungli-diary";
const outDir = process.argv[2];
if (!outDir) {
  console.error("사용: node build.mjs <notes.json이 있는 폴더>");
  process.exit(2);
}

const UNITS = [
  { key: "design", name: "디자인", color: "#e6261f" },
  { key: "server", name: "서버", color: "#0a5cff" },
  { key: "writing", name: "라이팅", color: "#8a3ffc" },
  { key: "web", name: "웹", color: "#00864b" },
  { key: "core", name: "코어", color: "#c77700" },
  { key: "app", name: "앱", color: "#008a99" },
];
const GOAL_STATE = { yes: "확인함", part: "일부 됨", no: "아직" };

// ── 모으기 ──

function gh(...args) {
  return JSON.parse(execFileSync("gh", [...args, "-R", REPO], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
}

function collect(notes) {
  const label = `audesq:${notes.aq}`;
  const issues = gh("issue", "list", "--label", label, "--state", "all", "--limit", "200", "--json", "number,labels,comments");
  const prs = gh("pr", "list", "--label", label, "--state", "all", "--limit", "200", "--json", "title,state,mergedAt,headRefName,url");
  const ledger = issues.find((issue) => issue.number === notes.ledger);
  if (!ledger) throw new Error(`라벨 ${label}에서 Ledger #${notes.ledger}를 찾지 못했습니다.`);
  return {
    startedAt: ledger.comments.find((comment) => comment.body.startsWith("<!-- audesq-h-hour -->"))?.createdAt,
    rulings: ledger.comments.filter((comment) => comment.body.startsWith("<!-- audesq-ruling -->")).map(parseRuling).reverse(),
    steps: Object.fromEntries(UNITS.map(({ key }) => [key, checklist(issues, key)])),
    open: prs.filter((pr) => pr.state === "OPEN"),
    merged: prs.filter((pr) => pr.mergedAt).sort((a, b) => b.mergedAt.localeCompare(a.mergedAt)),
  };
}

function parseRuling({ body, url }) {
  const field = (name) => body.match(new RegExp(`^${name}: (.*)$`, "m"))?.[1] ?? "";
  return { by: field("누가"), what: plain(field("무엇")), why: plain(field("근거")), palate: field("Palate").startsWith("예"), url };
}

/** 단위의 Frago에 적힌 체크 목록을 모읍니다. 같은 글의 항목은 한 번만 세고, 나중에 적힌 상태를 씁니다. */
function checklist(issues, unit) {
  const doneByText = new Map();
  const fragos = issues.filter((issue) => issue.labels.some((label) => label.name === `to:${unit}`)).sort((a, b) => a.number - b.number);
  for (const { body } of fragos.flatMap((frago) => frago.comments)) {
    for (const [, mark, text] of body.matchAll(/^\s*- \[([ xX])\] (.+)$/gm)) doneByText.set(plain(text), mark !== " ");
  }
  return [...doneByText].map(([text, done]) => ({ text, done }));
}

// ── 글자 다듬기 ──

const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
const plain = (text) => text.replace(/·/g, ", ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[`*]/g, "").trim();
const prTitle = (title) => plain(title).replace(/^\w+(\([^)]*\))?: /, "").replace(/\s*\((#|D\d)[^)]*\)\s*$/, "");
const unitName = (key) => UNITS.find((unit) => unit.key === key)?.name ?? "지휘";
const time = (iso) =>
  new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });

// ── 그리기 ──

function turnsView(notes, startedAt) {
  const stateOf = (turn) => {
    if (turn < notes.turn) return { style: "past", text: "끝남" };
    if (turn > notes.turn) return { style: "", text: "앞 결과를 점검해 고침" };
    return { style: "now", text: startedAt ? `${time(startedAt)} 시작` : "준비 중" };
  };
  const items = Array.from({ length: notes.turns }, (_, index) => {
    const { style, text } = stateOf(index + 1);
    return `<li class="${style}">Turn ${index + 1}<br><small>${text}</small></li>`;
  });
  return `<ol class="turns" style="--turns:${notes.turns}">${items.join("")}</ol>`;
}

function unitView({ key, name, color }, note, steps) {
  return `<article style="--c:${color}"><h3>${name}</h3><div><p>${escape(note)}</p>${steps.length ? stepsView(steps) : ""}</div></article>`;
}

function stepsView(steps) {
  const doneCount = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done);
  const summary = `${steps.length}개 가운데 ${doneCount}개 끝남`;
  const styleOf = (step) => (step.done ? "on" : step === next ? "next" : "");
  const stops = steps.map((step) => `<i class="${styleOf(step)}"></i>`).join("");
  const items = steps.map((step) => `<li class="${step.done ? "d" : ""}">${step.done ? "끝남" : "남음"} <span>${escape(step.text)}</span></li>`).join("");
  return `<div class="track" role="img" aria-label="${summary}">${stops}</div><details><summary>할 일 ${summary}</summary><ul>${items}</ul></details>`;
}

const rowView = (head, body, style = "") => `<li><b class="${style}">${head}</b><span>${body}</span></li>`;
const rowsView = (rows) => (rows.length ? `<ul class="rows">${rows.join("")}</ul>` : `<p class="mute">아직 없습니다.</p>`);
const goalView = ([text, state]) => rowView(GOAL_STATE[state], escape(text), state);
const rulingView = (ruling) =>
  rowView(unitName(ruling.by) + (ruling.palate ? "<br>취향" : ""), `${escape(ruling.what)}<small>${escape(ruling.why)} <a href="${escape(ruling.url)}">기록</a></small>`);
const prView = (pr) =>
  rowView(unitName(pr.headRefName.split("/")[0]), `<a href="${escape(pr.url)}">${escape(prTitle(pr.title))}</a><small>${pr.mergedAt ? time(pr.mergedAt) : "검사 중"}</small>`);

function pageView(notes, { startedAt, rulings, steps, open, merged }) {
  const units = UNITS.filter(({ key }) => notes.units[key]);
  const confirmed = notes.goals.filter(([, state]) => state === "yes").length;
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(notes.goalName)} 진행 상황</title>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;800&family=Noto+Sans+KR:wght@400;600;800&display=swap" rel="stylesheet">
<style>
${readFileSync(new URL("style.css", import.meta.url), "utf8")}</style></head><body><main>
<p class="mute">${escape(notes.goalName)}, ${time(new Date().toISOString())}에 갱신</p>
<h1>${escape(notes.headline)}</h1><p>${escape(notes.now)}</p>
${notes.links.map(([text, url]) => `<p><a href="${escape(url)}"><b>${escape(text)}</b></a></p>`).join("")}
${turnsView(notes, startedAt)}
<h2>팀마다 어디까지 왔나</h2>${units.map((unit) => unitView(unit, notes.units[unit.key], steps[unit.key])).join("")}
<h2>완료 조건 ${notes.goals.length}개 가운데 ${confirmed}개 확인</h2>${rowsView(notes.goals.map(goalView))}
<h2>세션들이 정한 것 ${rulings.length}개</h2><p class="mute">"취향"은 보시고 바꾸실 수 있는 것입니다.</p>${rowsView(rulings.map(rulingView))}
<h2>합친 것 ${merged.length}개, 검사 중 ${open.length}개</h2>${rowsView([...open, ...merged].map(prView))}
</main></body></html>`;
}

const notes = JSON.parse(readFileSync(join(outDir, "notes.json"), "utf8"));
const progress = collect(notes);
writeFileSync(join(outDir, "index.html"), pageView(notes, progress));
console.log(`정한 것 ${progress.rulings.length}, 합친 것 ${progress.merged.length}, 검사 중 ${progress.open.length}`);
