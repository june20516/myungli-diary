"""IA 대조 검사 테스트."""

import json
from dataclasses import replace
from pathlib import Path

import pytest

from mlw.ia import (
    RULE_EMPTY_KEYS,
    RULE_KEY_NAME,
    RULE_SOURCE,
    RULE_UNCOVERED,
    RULE_UNKNOWN,
    RULE_UNPLACED,
    Ia,
    camel,
    check_ia,
    load_ia,
)
from mlw.model import Finding, LoadError, ParamKind, Slot

UI_ID = "a-b.c.d-e"
CONTENT_ID = "x.y.z"
IA_DATA = {
    "version": 1,
    "components": [{"id": "tag-chip", "role": "칩"}],
    "screens": [
        {"id": "a-b", "slots": [{"id": UI_ID, "source": "ui", "role": "버튼"}]},
        {"id": "x", "slots": [{"id": CONTENT_ID, "source": "content", "role": "문장"}]},
    ],
}


@pytest.fixture
def ia(tmp_path: Path) -> Ia:
    path = tmp_path / "screens.json"
    path.write_text(json.dumps(IA_DATA), encoding="utf-8")
    return load_ia([path])


def make_slot(
    slot_id: str,
    group: str,
    keys: tuple[str, ...] = ("k",),
    ia: tuple[str, ...] = (),
    components: tuple[str, ...] = (),
) -> Slot:
    params: dict[str, dict[str, ParamKind]] = {key: {} for key in keys}
    return Slot(
        id=slot_id,
        where="시험",
        purpose="info",
        types=(),
        variants=1,
        keys=params,
        co_display=(),
        max_length={},
        allowed=frozenset(),
        forbidden=frozenset(),
        examples={},
        line=1,
        file=Path("slots") / group / "test.yaml",
        ia=ia,
        components=components,
    )


def covering_slots(*extra: Slot) -> dict[str, Slot]:
    """IA 두 자리를 모두 담는 슬롯에 `extra`를 더합니다."""
    slots = [make_slot(UI_ID, "ui", ("aBCDE",)), make_slot("x.slot", "content", ia=(CONTENT_ID,)), *extra]
    return {slot.id: slot for slot in slots}


def rule_ids(findings: list[Finding]) -> list[str]:
    return [finding.rule_id for finding in findings]


def test_camel() -> None:
    assert camel("day-sheet.diary.write-cta") == "daySheetDiaryWriteCta"
    assert camel("evidence-sheet.lock.cta") == "evidenceSheetLockCta"


def test_load_ia(ia: Ia) -> None:
    assert ia.slots == {UI_ID: "ui", CONTENT_ID: "content"}
    assert ia.roles[UI_ID] == "버튼"
    assert ia.components == frozenset({"tag-chip"})


def test_load_ia_broken(tmp_path: Path) -> None:
    path = tmp_path / "screens.json"
    path.write_text("{", encoding="utf-8")
    with pytest.raises(LoadError):
        load_ia([path])


SITE_ID = "web-landing.hero.tagline"
SITE_DATA = {
    "version": 1,
    "tabs": [],
    "components": [],
    "screens": [{"id": "web-landing", "slots": [{"id": SITE_ID, "source": "content", "role": "한 줄 소개"}]}],
}


def write_json(path: Path, data: object) -> Path:
    path.write_text(json.dumps(data), encoding="utf-8")
    return path


def test_load_ia_merges_surface_files(tmp_path: Path) -> None:
    """표면별 IA 파일(D146)을 하나로 합치고, 대조 문제는 그 슬롯이 적힌 파일을 가리킵니다."""
    screens = write_json(tmp_path / "screens.json", IA_DATA)
    site = write_json(tmp_path / "site.json", SITE_DATA)
    ia = load_ia([screens, site])
    assert list(ia.slots) == [UI_ID, CONTENT_ID, SITE_ID]
    assert ia.screens[SITE_ID] == "web-landing"
    uncovered = [finding for finding in check_ia(covering_slots(), ia) if finding.rule_id == RULE_UNCOVERED]
    assert [(finding.file, SITE_ID in finding.message) for finding in uncovered] == [(site, True)]
    web_slot = make_slot("web-landing.hero.tagline", "web", ("heroTagline",), ia=(SITE_ID,))
    assert check_ia(covering_slots(web_slot), ia) == []


@pytest.mark.parametrize(
    "site_screen",
    [
        {"id": "other", "slots": [{"id": CONTENT_ID, "source": "content"}]},
        {"id": "x", "slots": []},
    ],
    ids=["slot", "screen"],
)
def test_load_ia_rejects_ids_shared_across_files(tmp_path: Path, site_screen: dict[str, object]) -> None:
    screens = write_json(tmp_path / "screens.json", IA_DATA)
    site = write_json(tmp_path / "site.json", {**SITE_DATA, "screens": [site_screen]})
    with pytest.raises(LoadError) as error:
        load_ia([screens, site])
    assert [finding.file for finding in error.value.findings] == [site]


def test_web_slot_cannot_hold_ui_ia_slot(ia: Ia) -> None:
    web_slot = make_slot("web.x", "web", ("x",), ia=(UI_ID,))
    assert rule_ids(check_ia(covering_slots(web_slot), ia)) == [RULE_SOURCE]


def test_clean_mapping_has_no_findings(ia: Ia) -> None:
    assert check_ia(covering_slots(), ia) == []


@pytest.mark.parametrize("key", ["aBCDE", "aBCDE2", "aBCDESaved"])
def test_key_name_ok(ia: Ia, key: str) -> None:
    slots = covering_slots()
    slots[UI_ID] = make_slot(UI_ID, "ui", (key,))
    assert check_ia(slots, ia) == []


@pytest.mark.parametrize("key", ["aBCDEsaved", "other"])
def test_key_name_error(ia: Ia, key: str) -> None:
    slots = covering_slots()
    slots[UI_ID] = make_slot(UI_ID, "ui", (key,))
    findings = check_ia(slots, ia)
    assert rule_ids(findings) == [RULE_KEY_NAME]
    assert key in findings[0].message


def test_unknown_ia_and_component(ia: Ia) -> None:
    slots = covering_slots(
        make_slot("p.one", "content", ia=("nope",)),
        make_slot("p.two", "content", components=("nope",)),
    )
    assert rule_ids(check_ia(slots, ia)) == [RULE_UNKNOWN, RULE_UNKNOWN]


def test_unknown_ui_slot_id_without_components(ia: Ia) -> None:
    slots = covering_slots(make_slot("zz.unknown.slot", "ui", ("zzUnknownSlot",)))
    assert RULE_UNPLACED in rule_ids(check_ia(slots, ia))


def test_source_mismatch(ia: Ia) -> None:
    slots = covering_slots(
        make_slot("p.one", "content", ia=(UI_ID,)),
        make_slot("p.two", "ui", ("pTwo",), ia=(CONTENT_ID,), components=("tag-chip",)),
    )
    assert rule_ids(check_ia(slots, ia)) == [RULE_SOURCE, RULE_SOURCE]


def test_uncovered(ia: Ia) -> None:
    findings = check_ia({}, ia)
    assert rule_ids(findings) == [RULE_UNCOVERED, RULE_UNCOVERED]
    assert all(finding.severity == "error" for finding in findings)
    assert UI_ID in findings[0].message


def test_unplaced_content(ia: Ia) -> None:
    slots = covering_slots(make_slot("p.one", "content"))
    assert rule_ids(check_ia(slots, ia)) == [RULE_UNPLACED]


def test_unplaced_is_warn_only_while_every_text_is_pending(ia: Ia) -> None:
    waiting = {"ko": "대기", "en": "대기", "ja": "대기"}
    slot = make_slot("p.one", "content", ("k1", "k2"))
    all_pending = replace(slot, pending={"k1": waiting, "k2": waiting})
    one_written = replace(slot, pending={"k1": waiting, "k2": {"en": "대기", "ja": "대기"}})

    def severities(target: Slot) -> list[tuple[str, str]]:
        return [(finding.rule_id, finding.severity) for finding in check_ia(covering_slots(target), ia)]

    assert severities(all_pending) == [(RULE_UNPLACED, "warn")]
    assert severities(one_written) == [(RULE_UNPLACED, "error")]


def test_unplaced_ui_outside_ia(ia: Ia) -> None:
    slots = covering_slots(make_slot("ui.depth.x", "ui", ("depthX",)))
    assert rule_ids(check_ia(slots, ia)) == [RULE_UNPLACED]


def test_ui_outside_ia_key_name_free(ia: Ia) -> None:
    slots = covering_slots(make_slot("ui.depth.x", "ui", ("depthX",), components=("tag-chip",)))
    assert check_ia(slots, ia) == []


def test_empty_keys_warn(ia: Ia) -> None:
    slots = covering_slots(make_slot("p.one", "content", (), ia=(CONTENT_ID,)))
    findings = check_ia(slots, ia)
    assert rule_ids(findings) == [RULE_EMPTY_KEYS]
    assert findings[0].severity == "warn"


def test_store_slot_needs_no_ia_place(ia: Ia) -> None:
    """스토어 슬롯은 앱 화면 밖(스토어 등록정보)이라 IA 자리를 묻지 않습니다(#1201)."""
    slots = covering_slots(make_slot("store.subtitle", "store", ("subtitle",)))
    assert check_ia(slots, ia) == []
