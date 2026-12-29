"""제품 지도 데이터 생성: 저장소를 읽어 data.json과 이미지 사본을 만듭니다.

실행: python3 -I tools/product-map/build_map_data.py <저장소 루트> <출력 디렉터리>
설계: docs/specs/2026-10-10-collab-workflow-design.md §7 (D45)
"""

import json
import posixpath
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

INTERNAL_PREFIX = "internal/"
SKIPPED_DIRS = {".git", ".suberpowers", ".venv", "node_modules"}
DECISION_LOGS = (
    "docs/decisions.md",
    "core/docs/decisions.md",
    "server/docs/decisions.md",
    "app/docs/decisions.md",
    "docs/identity/writing/decisions.md",
    "docs/identity/design/decisions.md",
)
IA_PATH = "docs/ia/screens.json"
# app E2E가 IA 경로·상태·결정을 얼마나 덮는지 내는 보고서입니다(app 결정 A13, #87).
E2E_COVERAGE_PATH = "app/docs/artifacts/e2e-coverage.json"
E2E_KINDS = ("exits", "states", "decisions")
RULES_MAP_PATH = "core/rules_map.json"
RULES_MAP_KEYS = ("meta", "framework", "groups", "items", "background", "inconsistencies")
# 아이디어 함은 비공개 내부 저장소(myungli-diary-internal)의 ideas.md에 있습니다(D74). 지휘가 로컬에서 세 번째 인자로 넘깁니다.
# 표 파싱 규칙은 tools/docs-check/docs_check.py와 같습니다. 바꾸면 그쪽도 바꿉니다.
IDEAS_PATH = "docs/ideas.md"
INTERNAL_IDEAS_PATH = "ideas.md"
IDEA_COLUMNS = ("id", "날짜", "아이디어", "출처", "범위", "수익", "상태", "메모")
IDEA_KEYS = ("id", "date", "idea", "source", "scope", "revenue", "status", "memo")
IDEA_STATUS_PATTERN = re.compile(r"대기|보류|기각|채택 (D\d+)|검토 (\S+)")
IDEA_STATES = {"대기": "waiting", "보류": "held", "기각": "rejected"}
UNESCAPED_PIPE = re.compile(r"(?<!\\)\|")
TABLE_SEPARATOR = re.compile(r"\|(\s*:?-+:?\s*\|)+")
ARTIFACT_UNITS = (
    ("docs/identity/design/", "design"),
    ("docs/identity/writing/", "writing"),
    ("app/", "app"),
    ("app-rn/", "app"),  # RN 이전 동안(D161)의 RN 앱도 app 단위
    ("docs/", "root"),
)
# IA 파일이 없거나 깨졌을 때 쓰는 MVP 임시 화면 목록 (04 MVP 명세, D16·D18·D22·D36)
PROVISIONAL_SCREENS = (
    ("onboarding", "온보딩", "생년월일시·음력·시간 모름·성별·호칭 입력, 소셜 로그인"),
    ("daily", "데일리", "날의 성격, 총운 문장, 행운 색·방향·숫자·집중 시간, 해시태그"),
    ("my-saju", "나의 사주", "일간 소개·용신(surface), 원국표·대운·세운(evidence)"),
    ("calendar", "캘린더", "월간 길흉 점, 음력 날짜, 절기"),
    ("diary", "일기", "가이드 질문, 작성, 해시태그 칩"),
    ("settings", "설정", "알림, 언어, 계산 기준 안내"),
)


def _table_rows(text: str) -> list[list[str]]:
    rows = []
    for line in text.splitlines():
        if not line.startswith("|") or set(line.replace("|", "").strip()) <= {"-", " "}:
            continue
        rows.append([cell.strip() for cell in line.strip().strip("|").split("|")])
    return rows


def _plain(text: str) -> str:
    return re.sub(r"\*\*(.+?)\*\*", r"\1", text).strip()


def _section(text: str, heading_prefix: str) -> str:
    match = re.search(rf"^## {re.escape(heading_prefix)}.*?$(.*?)(?=^## |\Z)", text, re.M | re.S)
    return match.group(1) if match else ""


def _state(status: str) -> str:
    if "완료" in status:
        return "done"
    if "진행" in status:
        return "doing"
    return "todo"


def parse_roadmap(text: str, heading: str = "마일스톤") -> list[dict[str, str]]:
    """[heading]으로 시작하는 절의 마일스톤 표를 읽습니다. 끝난 단계는 roadmap-history.md로 옮겨 둡니다(D131)."""
    milestones = []
    for row in _table_rows(_section(text, heading))[1:]:
        if len(row) < 6:
            continue
        status = _plain(row[5])
        milestones.append({
            "id": row[0], "title": _plain(row[1]), "owner": row[2],
            "requires": row[3], "unlocks": row[4], "status": status, "state": _state(status),
        })
    return milestones


def parse_current_order(text: str) -> list[dict[str, str]]:
    order = []
    for row in _table_rows(_section(text, "현재 진행 순서"))[1:]:
        if len(row) >= 4:
            order.append({"step": row[0], "owner": row[1], "task": _plain(row[2]), "blocks": row[3]})
    return order


def parse_decisions(text: str, source: str) -> list[dict[str, str]]:
    decisions = []
    for row in _table_rows(text):
        if len(row) >= 4 and re.fullmatch(r"[DCSAWV]\d+", row[0]):
            decisions.append({
                "id": row[0], "date": row[1], "area": row[2],
                "text": _plain(row[3]), "source": source,
            })
    return decisions


def parse_identity(text: str) -> dict[str, object]:
    sections = {
        match.group(1).strip(): match.group(2).strip()
        for match in re.finditer(r"^## (.+?)$(.*?)(?=^## |\Z)", text, re.M | re.S)
    }
    concept = re.search(r"^> (.+)$", sections.get("컨셉과 포지셔닝", ""), re.M)
    return {"concept": concept.group(1).strip() if concept else "", "sections": sections}


def _unit_of(relative: str) -> str:
    return next((unit for prefix, unit in ARTIFACT_UNITS if relative.startswith(prefix)), "root")


def _artifact_path(directory: str, file: object) -> str | None:
    """index.json 기준 상대 경로를 저장소 루트 기준으로 바꿉니다. 저장소 밖을 가리키면 None입니다."""
    if not isinstance(file, str) or not file:
        return None
    path = posixpath.normpath(f"{directory}/{file}")
    return None if path == ".." or path.startswith("../") or path.startswith("/") else path


def collect_artifacts(root: Path, private: bool = False) -> list[dict[str, object]]:
    """artifacts/index.json을 모읍니다. 항목은 file(그림, 원고)과 url(비공개 페이지) 중 하나 이상을 가져야 합니다.

    private=True는 비공개 내부 저장소(D74)이고, 단위는 internal, 경로는 INTERNAL_PREFIX로 시작합니다.
    """
    artifacts = []
    for index in sorted(root.rglob("artifacts/index.json")):
        if SKIPPED_DIRS.intersection(index.relative_to(root).parts):
            continue
        directory = index.parent.relative_to(root).as_posix()
        try:
            entries = json.loads(index.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            print(f"건너뜀: {directory}/index.json JSON 형식 오류", file=sys.stderr)
            continue
        for entry in entries if isinstance(entries, list) else []:
            if not isinstance(entry, dict):
                continue
            path = _artifact_path(directory, entry.get("file"))
            url = entry.get("url")
            url = url if isinstance(url, str) and url.startswith("https://") else ""
            if path is None and not url:
                print(f"건너뜀: {directory}/index.json의 file, url 없는 항목", file=sys.stderr)
                continue
            item = dict(entry)
            item["url"] = url
            item["unit"] = "internal" if private else _unit_of(directory + "/")
            item["path"] = "" if path is None else (INTERNAL_PREFIX + path if private else path)
            artifacts.append(item)
    return artifacts


def artifact_source(root: Path, internal: Path | None, path: str) -> Path | None:
    """data.json의 산출물 경로를 실제 파일 위치로 바꿉니다."""
    if not path:
        return None
    if path.startswith(INTERNAL_PREFIX):
        return internal / path[len(INTERNAL_PREFIX):] if internal else None
    return root / path


def collect_e2e(root: Path) -> dict[str, object] | None:
    """app E2E 커버리지 보고서를 지도용으로 줄입니다. 없거나 형식이 틀리면 None입니다."""
    path = root / E2E_COVERAGE_PATH
    if not path.exists():
        return None
    try:
        report = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        print(f"건너뜀: {E2E_COVERAGE_PATH} JSON 형식 오류", file=sys.stderr)
        return None
    if not isinstance(report, dict) or not all(isinstance(report.get(kind), dict) for kind in E2E_KINDS):
        print(f"건너뜀: {E2E_COVERAGE_PATH}에 {', '.join(E2E_KINDS)}가 없음", file=sys.stderr)
        return None
    by_screen = report.get("byScreen")
    return {
        "generated_at": report.get("generatedAt", ""),
        "totals": {kind: {"covered": report[kind].get("covered", 0), "total": report[kind].get("total", 0)} for kind in E2E_KINDS},
        "uncovered": {kind: list(report[kind].get("uncovered", [])) for kind in E2E_KINDS},
        "by_screen": by_screen if isinstance(by_screen, dict) else {},
    }


def collect_rules_map(root: Path) -> dict[str, object] | None:
    """core 계산 규칙 지도(#988)를 그대로 넘깁니다. 없거나 형식이 틀리면 None이고 탭은 안내만 보입니다."""
    path = root / RULES_MAP_PATH
    if not path.exists():
        return None
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        print(f"건너뜀: {RULES_MAP_PATH} JSON 형식 오류", file=sys.stderr)
        return None
    if not isinstance(data, dict) or any(key not in data for key in RULES_MAP_KEYS):
        print(f"건너뜀: {RULES_MAP_PATH}에 {', '.join(RULES_MAP_KEYS)} 중 빠진 것이 있음", file=sys.stderr)
        return None
    return {key: data[key] for key in RULES_MAP_KEYS}


def collect_issues(root: Path) -> list[dict[str, object]] | None:
    """열린 Issue 목록. gh가 없거나 실패하면 None(0건과 구분)."""
    command = ["gh", "issue", "list", "--state", "open", "--limit", "200",
               "--json", "number,title,labels,milestone,url"]
    try:
        result = subprocess.run(command, cwd=root, capture_output=True, text=True, check=True)
    except (OSError, subprocess.CalledProcessError):
        return None
    return [
        {
            "number": issue["number"], "title": issue["title"], "url": issue.get("url", ""),
            "labels": [label["name"] for label in issue.get("labels", [])],
            "milestone": (issue.get("milestone") or {}).get("title", ""),
        }
        for issue in json.loads(result.stdout or "[]")
    ]


def _load_ia(root: Path) -> dict[str, object] | None:
    """IA 계약을 읽습니다. 없으면 None, 깨졌으면 stderr에 알리고 None."""
    ia = root / IA_PATH
    if not ia.exists():
        return None
    try:
        doc = json.loads(ia.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, UnicodeDecodeError):
        doc = None
    if isinstance(doc, dict) and isinstance(doc.get("screens"), list):
        return doc
    print(f"건너뜀: {IA_PATH} 형식 오류, 임시 화면 목록을 씁니다", file=sys.stderr)
    return None


def collect_screens(root: Path) -> list[dict[str, object]]:
    ia = _load_ia(root)
    if ia is not None:
        return list(ia["screens"])
    return [
        {"id": sid, "title": title, "summary": summary, "provisional": True}
        for sid, title, summary in PROVISIONAL_SCREENS
    ]


def collect_screen_tabs(root: Path) -> list[dict[str, object]]:
    ia = _load_ia(root)
    tabs = ia.get("tabs") if ia is not None else None
    return list(tabs) if isinstance(tabs, list) else []


def _idea_cells(line: str) -> list[str]:
    body = line.strip()
    body = body[1:] if body.startswith("|") else body
    body = body[:-1] if body.endswith("|") and not body.endswith("\\|") else body
    cells = UNESCAPED_PIPE.split(body)
    return [cell.strip().replace("\\|", "|") for cell in cells]


def _idea_rows(text: str) -> list[list[str]] | None:
    """머리가 IDEA_COLUMNS인 첫 표의 데이터 행. 표가 없으면 None."""
    lines = text.splitlines()
    for index, line in enumerate(lines):
        if line.startswith("|") and tuple(_idea_cells(line)) == IDEA_COLUMNS:
            separator = lines[index + 1].strip() if index + 1 < len(lines) else ""
            if not TABLE_SEPARATOR.fullmatch(separator):
                continue
            rows = []
            for row in lines[index + 2:]:
                if not row.startswith("|"):
                    break
                rows.append(_idea_cells(row))
            return rows
    return None


def _idea(cells: list[str]) -> dict[str, str]:
    idea = dict(zip(IDEA_KEYS, cells + [""] * (len(IDEA_KEYS) - len(cells))))
    match = IDEA_STATUS_PATTERN.fullmatch(idea["status"])
    idea["decision"] = (match.group(1) or "") if match else ""
    idea["review"] = (match.group(2) or "") if match else ""
    if not match:
        idea["state"] = "unknown"
    elif idea["decision"]:
        idea["state"] = "adopted"
    elif idea["review"]:
        idea["state"] = "review"
    else:
        idea["state"] = IDEA_STATES[idea["status"]]
    return idea


def _review_doc(root: Path, relative: str) -> dict[str, str]:
    path = (root / relative).resolve()
    inside = not Path(relative).is_absolute() and path.is_relative_to(root.resolve())
    try:
        text = path.read_text(encoding="utf-8") if inside and path.is_file() else ""
    except UnicodeDecodeError:
        text = ""
    title = re.search(r"^# (.+)$", text, re.M)
    status = re.search(r"^\* 상태: (.+)$", text, re.M)
    return {
        "path": relative,
        "title": title.group(1).strip() if title else relative,
        "status": status.group(1).strip() if status else "",
    }


def collect_ideas(root: Path, ideas_path: str = IDEAS_PATH) -> tuple[list[dict[str, str]], list[dict[str, str]]]:
    """아이디어 함의 행과, 검토 중인 문서(처음 나온 순서, 한 번씩). 경로는 root 기준입니다."""
    path = root / ideas_path
    if not path.exists():
        return [], []
    try:
        rows = _idea_rows(path.read_text(encoding="utf-8"))
    except UnicodeDecodeError:
        rows = None
    if rows is None:
        print(f"건너뜀: {ideas_path} 아이디어 표를 찾지 못했습니다", file=sys.stderr)
        return [], []
    ideas = [_idea(cells) for cells in rows]
    review_paths = list(dict.fromkeys(idea["review"] for idea in ideas if idea["review"]))
    return ideas, [_review_doc(root, relative) for relative in review_paths]


def _read(root: Path, relative: str) -> str:
    path = root / relative
    return path.read_text(encoding="utf-8") if path.exists() else ""


def build(root: Path, internal: Path | None = None) -> dict[str, object]:
    roadmap = _read(root, "docs/roadmap.md")
    roadmap_history = _read(root, "docs/roadmap-history.md")
    issues = collect_issues(root)
    # 공개 저장소에는 아이디어 함이 없습니다. 내부 저장소를 받으면 거기서 읽습니다(D74).
    ideas, idea_reviews = collect_ideas(internal, INTERNAL_IDEAS_PATH) if internal else collect_ideas(root)
    decisions = [
        decision
        for log in DECISION_LOGS
        for decision in parse_decisions(_read(root, log), log)
    ]
    return {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "milestones": parse_roadmap(roadmap_history, "끝난 마일스톤 행") + parse_roadmap(roadmap),
        "current_order": parse_current_order(roadmap),
        "identity": parse_identity(_read(root, "docs/identity/README.md")),
        "screens": collect_screens(root),
        "screen_tabs": collect_screen_tabs(root),
        "ideas": ideas,
        "idea_reviews": idea_reviews,
        "artifacts": collect_artifacts(root) + (collect_artifacts(internal, private=True) if internal else []),
        "e2e": collect_e2e(root),
        "rules_map": collect_rules_map(root),
        "decisions": decisions,
        "issues": issues or [],
        "issues_available": issues is not None,
    }


def main(argv: list[str]) -> int:
    if len(argv) not in (3, 4):
        print("사용법: build_map_data.py <저장소 루트> <출력 디렉터리> [내부 저장소 루트]")
        return 2
    root, out = Path(argv[1]), Path(argv[2])
    internal = Path(argv[3]) if len(argv) == 4 else None
    data = build(root, internal)
    out.mkdir(parents=True, exist_ok=True)
    (out / "data.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    for artifact in data["artifacts"]:
        source = artifact_source(root, internal, str(artifact["path"]))
        if source is not None and source.is_file():
            target = out / "images" / str(artifact["path"])
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
    print(f"data.json: 마일스톤 {len(data['milestones'])}, 산출물 {len(data['artifacts'])}, "
          f"결정 {len(data['decisions'])}, Issue {len(data['issues'])}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
