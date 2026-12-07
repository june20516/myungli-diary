"""WB2 신년 목표 시안(b1.html)에 writing 확정 원고를 모두 얹어 글 자리를 실측한다.

시안의 `data-slot`(자리 이름)과 `data-lines`(줄 상한)이 붙은 요소마다 실제 글꼴로 그려 줄 수를 세고,
쪽지(포스트잇 9칸 그림)의 위 접착띠와 오른쪽 아래 말린 귀퉁이에 글이 닿는지도 본다.
원고의 모든 값(결과 49, 같이 하기 42, 축하 7, 갈린 이유 49, 일간 10, 문항 20)을 한 번씩 그린다.

사용(저장소 루트, 글꼴을 Google Fonts에서 받으므로 인터넷 필요):
  uv run --with playwright python docs/identity/design/tools/self_test_fit.py [--width 360 --width 390] [--json 결과.json]
넘친 자리가 있으면 종료 코드 1.
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import sys
import threading
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
PAGE = "docs/identity/design/artifacts/2026-12-02-wb2-resolution/b1.html"
SHARE = "docs/identity/design/artifacts/2026-12-02-wb2-resolution/share.html"
PORT = 47391  # 흔한 포트(8080, 8081)는 다른 개발 서버와 부딪혀 피함

# 쪽지 그림(border-image 폭 64px)의 위 접착띠와 오른쪽 아래 말린 귀퉁이(README "공통")
# 참여 숫자(D148)의 가장 긴 경우. 문구는 writing #1504 전이라 메모 3절의 말로 자리 채움
STATS_WORST = {"ratio": "이 결과는 참여자의 1% 미만", "total": "지금까지 123,456명이 참여했어요"}
NOTE_BORDER = 64
TAPE_BAND = 36
CURL = 56

MEASURE_JS = """
({ band, curl, border }) => {
  const out = [];
  for (const el of document.querySelectorAll('[data-slot]')) {
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
    const tops = new Set(), rects = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim() || n.parentElement.closest('svg')) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width > 0) { tops.add(Math.round(q.top / 4)); rects.push(q); }
    }
    let hit = '';
    const note = el.closest('.seal') ? null : el.closest('.note');  // 도장은 쪽지 위에 덧붙는 스티커
    if (note && getComputedStyle(note).borderImageSource !== 'none') {
      const b = note.getBoundingClientRect(), k = parseFloat(getComputedStyle(note).borderImageWidth) / border || 1;
      for (const q of rects) {
        if (q.top < b.top + band * k - 1) hit = '접착띠';
        if (q.right > b.right - curl * k + 1 && q.bottom > b.bottom - curl * k + 1) hit = '귀퉁이';
      }
    }
    // 한 줄 자리가 칸 밖으로 넘치는지(줄바꿈 없는 글)
    const over = el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible' ? '가로 넘침' : '';
    out.push({ slot: el.dataset.slot, max: +el.dataset.lines, lines: tops.size, text: el.textContent.trim(), hit, over,
      box: Math.round(el.getBoundingClientRect().width) });
  }
  return out;
}
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args: object) -> None:  # 요청마다 찍히는 줄을 끔
        pass


SHARE_JS = """
frame => {
  const f = document.getElementById(frame), q = s => f.querySelector(s);
  const lines = el => { const t = new Set(); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim() || n.parentElement.closest('svg')) continue;
      const r = document.createRange(); r.selectNodeContents(n); for (const x of r.getClientRects()) if (x.width > 0) t.add(Math.round(x.top / 6)); } return t.size; };
  const ln = q('.ln'), note = q('.note').getBoundingClientRect(), by = q('.by').getBoundingClientRect(), fr = f.getBoundingClientRect();
  return { name: lines(q('.nm')), sceneClipped: ln.scrollHeight > ln.clientHeight + 1,
    gap: Math.round(by.top - note.bottom), byInside: by.right <= fr.right && by.left >= fr.left, text: q('.nm').textContent };
}
"""


class QuietServer(http.server.ThreadingHTTPServer):
    def handle_error(self, request: object, client_address: object) -> None:  # 페이지를 바꿀 때 끊긴 연결은 무시
        pass


def serve() -> http.server.ThreadingHTTPServer:
    handler = functools.partial(QuietHandler, directory=str(REPO))
    server = QuietServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def states(copy: dict) -> list[tuple[str, dict]]:
    """원고 값을 모두 한 번 이상 지나는 결과지 상태 목록."""
    targets = [t["id"] for t in copy["targets"]]
    by_target = {r["target"]: r["id"] for r in copy["results"] if r["way"] == "routine"}
    stems = list(copy["year"])
    out: list[tuple[str, dict]] = []
    for r in copy["results"]:  # 결과 이름, 장면, 첫 주, 실천 스타일, 메이트, 나도 해 보기
        out.append((f"basic {r['id']}", {"st": "basic", "id": r["id"], "stats": STATS_WORST}))
        out.append((f"friend {r['id']}", {"st": "friend", "id": r["id"], "stats": STATS_WORST}))
    for i, w in enumerate(copy["weave"]):  # 같이 하기 42와 갈린 이유 두 경우
        case = "answer" if i % 2 == 0 else "luck"
        goals = [[w["main"], case == "luck"], [w["side"], case == "answer"]]
        answer, luck = (w["main"], w["side"]) if case == "answer" else (w["side"], w["main"])
        for c in ("answer", "luck"):
            out.append((f"{c} {w['main']}-{w['side']}", {
                "st": "mine", "id": by_target[w["main"]], "goals": goals, "luck": stems[i % len(stems)],
                "bars": [[answer, "barAnswer", .5, 0, "#ffe58a"], [luck, "barLuck", .4, .1, "#b9ebc8"]],
                "why": [c, {"answer": answer, "luck": luck}]}))
    for i, t in enumerate(targets):  # 일치 축하 줄과 갈린 이유
        out.append((f"match {t}", {"st": "mine", "id": by_target[t], "match": t, "luck": stems[i],
                                   "bars": [[t, None, .6, 0, "#ffe58a"]], "why": ["match", {"goal": t}]}))
    for s in stems:  # 정미년과 나 10
        out.append((f"year {s}", {"st": "mine", "id": by_target["body"], "goals": [["body", False], ["money", True]],
                                  "luck": s, "bars": [["body", "barAnswer", .5, 0, "#ffe58a"]], "why": ["answer", {"answer": "body", "luck": "money"}]}))
    out.append(("skip", {"st": "mine", "id": by_target["body"], "goals": [["body", False], ["study", False]], "lock": True}))
    for qi, q in enumerate(copy["questions"]):  # 근거 답 카드: 문항과 선택지 모두
        for o in range(0, len(q["options"]), 3):
            answers = [[qi, oi] for oi in range(o, min(o + 3, len(q["options"])))]
            out.append((f"answers Q{qi + 1}", {"st": "mine", "id": by_target["body"], "goals": [["body", False], ["money", True]],
                                               "luck": "ren", "bars": [["body", "barAnswer", .5, 0, "#ffe58a"]],
                                               "why": ["answer", {"answer": "body", "luck": "money"}], "answers": answers}))
    return out


def run(widths: list[int]) -> list[dict]:
    from playwright.sync_api import sync_playwright

    copy = json.loads((REPO / "docs/identity/writing/generated/social/new-year-resolution/ko.json").read_text())
    rows: list[dict] = []
    server = serve()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            for width in widths:
                page = browser.new_page(viewport={"width": width, "height": 844}, reduced_motion="reduce")
                for view in ("start", "wait"):
                    page.goto(f"http://127.0.0.1:{PORT}/{PAGE}#{view}")
                    page.wait_for_selector("html[data-ready]", state="attached")
                    page.evaluate("t => { const c = document.querySelector('#start-count'); if (c) c.textContent = t; }", STATS_WORST["total"])
                    page.evaluate("document.fonts.ready")
                    for m in page.evaluate(MEASURE_JS, {"band": TAPE_BAND, "curl": CURL, "border": NOTE_BORDER}):
                        rows.append({"width": width, "state": view, **m})
                page.goto(f"http://127.0.0.1:{PORT}/{PAGE}#result")
                page.wait_for_selector("html[data-ready]", state="attached")
                for name, state in states(copy):
                    page.evaluate("s => window.renderState(s)", state)
                    page.evaluate("document.fonts.ready")
                    for m in page.evaluate(MEASURE_JS, {"band": TAPE_BAND, "curl": CURL, "border": NOTE_BORDER}):
                        rows.append({"width": width, "state": name, **m})
                page.close()
            # 공유 그림(이미지 저장 1080x1920, OG 1200x630): 이름 두 줄, 장면 두 줄(잘리지 않음), 저장 그림은 쪽지가 출처 위에서 멈춤
            page = browser.new_page(viewport={"width": 1200, "height": 1920})
            page.goto(f"http://127.0.0.1:{PORT}/{SHARE}#save")
            page.wait_for_selector("html[data-ready]", state="attached")
            for r in copy["results"]:
                for frame in ("save", "og"):
                    page.evaluate("([f, i]) => window.renderShare(f, i)", [frame, r["id"]])
                    page.evaluate("document.fonts.ready")
                    m = page.evaluate(SHARE_JS, frame)
                    rows.append({"width": 1080 if frame == "save" else 1200, "state": f"share {frame} {r['id']}", "slot": "share.name",
                                 "max": 2, "lines": m["name"], "text": m["text"], "box": 0,
                                 "hit": "장면 잘림" if m["sceneClipped"] else ("출처와 겹침" if frame == "save" and m["gap"] < 0 else ""),
                                 "over": "" if m["byInside"] else "출처 넘침"})
            page.close()
            browser.close()
    finally:
        server.shutdown()
    return rows


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--width", type=int, action="append")
    ap.add_argument("--json")
    args = ap.parse_args()
    rows = run(args.width or [360, 390])
    bad = [r for r in rows if r["lines"] > r["max"] or r["hit"] or r["over"]]
    seen = set()
    for r in bad:
        key = (r["width"], r["slot"], r["text"])
        if key in seen:
            continue
        seen.add(key)
        why = ", ".join(x for x in (f"{r['lines']}줄 > {r['max']}줄" if r["lines"] > r["max"] else "", r["hit"], r["over"]) if x)
        print(f"{r['width']}폭  {r['slot']:<18} {r['box']:>3}px  {why:<14} {r['text']}")
    # 자리마다 가장 많이 쓴 줄 수
    worst: dict[tuple[int, str], int] = {}
    for r in rows:
        k = (r["width"], r["slot"])
        worst[k] = max(worst.get(k, 0), r["lines"])
    print(f"\n자리 {len({r['slot'] for r in rows})}개, 측정 {len(rows)}건, 넘침 {len(seen)}건")
    if args.json:
        Path(args.json).write_text(json.dumps({"rows": rows, "worst": [[w, s, n] for (w, s), n in sorted(worst.items())]},
                                              ensure_ascii=False, indent=1))
    return 1 if seen else 0


if __name__ == "__main__":
    sys.exit(main())
