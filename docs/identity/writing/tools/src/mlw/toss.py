"""토스 미니앱 화면 문구(#1908, D164): 신년 리포트 토스판에서 web이 가진 글.

슬롯은 `slots/toss/`(화면마다 하나), 원고는 `content/ko/toss.yaml`입니다. 토스판은 한국어만 냅니다.
키는 IA `docs/ia/toss.json`의 자리 id이고, 한 자리에 글이 여럿이면 `자리 id#경우`로 나눕니다.
글자 수 상한과 채움 이름은 design의 글 자리 표(`docs/identity/design/web/toss/slots.json`)를 그대로 읽습니다.
리포트 문장은 여기가 아니라 content 슬롯 `new_year.*`이고 server 시드로 나갑니다.

`mlw gen-docs`가 web이 읽을 `generated/toss/ko.json`(자리 id → 경우 → 글)을 만듭니다. 글이 하나인 자리의
경우 이름은 `text`입니다.
"""

import json
from collections.abc import Mapping, Sequence
from pathlib import Path
from typing import cast

import regex

from mlw.model import Entry, Finding, Slot

TOSS_GROUP = "toss"
TOSS_LANGS = ("ko",)
TOSS_FILE = "toss/ko.json"
CASE_MARK = "#"
ONLY_CASE = "text"

RULE_LENGTH = "toss.length"
RULE_FILL = "toss.fill"
PARAM_PATTERN = regex.compile(r"\{(\w+)\}")


def is_toss_slot(slot: Slot) -> bool:
    return slot.file.parent.name == TOSS_GROUP


def ia_id(key: str) -> str:
    """원고 키에서 경우 이름을 뗀 IA 자리 id입니다."""
    return key.partition(CASE_MARK)[0]


def _case(key: str) -> str:
    return key.partition(CASE_MARK)[2] or ONLY_CASE


def toss_placements(slot: Slot) -> tuple[str, ...]:
    """토스 슬롯이 담는 IA 자리 id입니다. 키에서 나오므로 `ia`를 따로 적지 않습니다."""
    return tuple(dict.fromkeys(ia_id(key) for key in slot.keys))


def load_places(path: Path) -> dict[str, Mapping[str, object]]:
    """design 글 자리 표의 자리 id → 상한(`max`)과 채움(`fill`)입니다."""
    data = json.loads(path.read_text(encoding="utf-8"))
    return {place["slot"]: place for place in data["slots"]}


def check_toss(
    slots: Mapping[str, Slot], entries: Sequence[Entry], places: Mapping[str, Mapping[str, object]]
) -> list[Finding]:
    """토스 원고의 글자 수와 채움 이름을 design 글 자리 표와 견줍니다."""
    findings: list[Finding] = []
    for entry in entries:
        slot = slots.get(entry.slot)
        place = places.get(ia_id(entry.key))
        if slot is None or place is None or not is_toss_slot(slot):
            continue
        fixed_text = PARAM_PATTERN.sub("", entry.text)
        limit = cast(int, place["max"])
        if len(fixed_text) > limit:
            message = f"'{entry.key}'의 고정 글이 {len(fixed_text)}자로 design 상한 {limit}자를 넘습니다"
            findings.append(Finding(entry.file, entry.line, RULE_LENGTH, "error", message))
        fill = cast(Mapping[str, object], place.get("fill", {}))
        unknown = sorted(set(PARAM_PATTERN.findall(entry.text)) - set(fill))
        if unknown:
            message = f"'{entry.key}'의 {', '.join(unknown)}은(는) design 글 자리 표에 없는 채움입니다"
            findings.append(Finding(entry.file, entry.line, RULE_FILL, "error", message))
    return findings


def render_toss_files(slots: Mapping[str, Slot], entries: Sequence[Entry]) -> dict[str, str]:
    """web이 읽는 토스 문구입니다. 순서는 슬롯 명세의 키 순서입니다."""
    texts = {(entry.slot, entry.key): entry.text for entry in entries}
    by_place: dict[str, dict[str, str]] = {}
    for slot in filter(is_toss_slot, slots.values()):
        for key in slot.keys:
            if (slot.id, key) in texts:
                by_place.setdefault(ia_id(key), {})[_case(key)] = texts[(slot.id, key)]
    return {TOSS_FILE: json.dumps(by_place, ensure_ascii=False, indent=2) + "\n"}
