"""해와 달 풀이의 메시지와 근거 (#1903, spec 9절)."""

from collections.abc import Callable
from itertools import product

import pytest

from myungli_engine.constants.evidence_rules import RULE_DETAIL_KEYS, RULES_WITHOUT_SOURCE
from myungli_engine.constants.message_keys import KEY_PARAMS
from myungli_engine.domain.enums import (
    Element,
    GroupLevel,
    LuckFlow,
    LuckSpan,
    OverlapKind,
    SeasonalState,
    Stem,
    TenGod,
    TenGodGroup,
    TwelveStage,
    YongsinMethod,
)
from myungli_engine.domain.models import Evidence, Pillar
from myungli_engine.references import loader
from myungli_engine.rules import luck_messages
from myungli_engine.rules.luck_group import GroupState
from myungli_engine.rules.personal import PersonalRole
from myungli_engine.rules.yongsin import YongsinResult

YONGSIN_EVIDENCE = Evidence("yongsin/johu", "gungtong-bogam/johu_evidence#甲.子")


@pytest.fixture
def yongsin() -> YongsinResult:
    """용신 화, 희신 목, 기신 수."""
    return YongsinResult(
        yongsin=Element.FIRE,
        huisin=Element.WOOD,
        gisin=Element.WATER,
        tonggwan=Element.WOOD,
        method=YongsinMethod.JOHU,
        johu_stem=Stem.BYEONG,
        evidence=(YONGSIN_EVIDENCE,),
    )


def _names(enum_type: type) -> list[str]:
    return [member.name.lower() for member in enum_type]  # type: ignore[attr-defined]


def test_declared_keys_and_params() -> None:
    expected = {
        **{f"luck.ten_god.{god}": {"period", "part", "element", "role"} for god in _names(TenGod)},
        **{f"luck.twelve_stage.{stage}": {"period", "element", "role"} for stage in _names(TwelveStage)},
        **{
            f"luck.ten_god_group.{group}.{level}": {"period", "element", "role", "natal_count", "lowered_by_natal_absence"}
            for group, level in product(_names(TenGodGroup), _names(GroupLevel))
        },
        **{f"luck.flow.{flow}": {"period", "stem_role", "branch_role"} for flow in _names(LuckFlow)},
        **{f"luck.overlap.{kind}": {"first", "second"} for kind in _names(OverlapKind)},
    }
    declared = {key: set(params) for key, params in KEY_PARAMS.items() if key.startswith("luck.")}
    assert declared == expected
    assert len(declared) == 43


def test_declared_evidence_details() -> None:
    declared = {rule: keys for rule, keys in RULE_DETAIL_KEYS.items() if rule.startswith("luck/")}
    assert declared == {
        "luck/ten_god": ("element", "part", "period", "role"),
        "luck/twelve_stage": ("element", "period", "role"),
        "luck/ten_god_group": ("branch_state", "group", "level", "natal_count", "period", "stem_state"),
        "luck/flow": ("branch_role", "period", "stem_role"),
        "luck/overlap": ("first", "kind", "second"),
    }
    assert {rule for rule in RULES_WITHOUT_SOURCE if rule.startswith("luck/")} == {"luck/overlap"}


def test_ten_god_judgment(yongsin: YongsinResult) -> None:
    judgment = luck_messages.ten_god_judgment(
        TenGod.SANGGWAN, LuckSpan.YEAR, "STEM", Element.FIRE, yongsin
    )
    params = {"period": "YEAR", "part": "STEM", "element": "FIRE", "role": "YONGSIN"}
    assert judgment.message_key == "luck.ten_god.sanggwan"
    assert judgment.params == params
    assert judgment.evidence == (
        Evidence("luck/ten_god", loader.LUCK_TEN_GOD_REF, params),
        YONGSIN_EVIDENCE,
    )


def test_twelve_stage_judgment(yongsin: YongsinResult) -> None:
    judgment = luck_messages.twelve_stage_judgment(TwelveStage.MYO, LuckSpan.MONTH, Element.EARTH, yongsin)
    params = {"period": "MONTH", "element": "EARTH", "role": "NEUTRAL"}
    assert judgment.message_key == "luck.twelve_stage.myo"
    assert judgment.params == params
    assert judgment.evidence == (
        Evidence("luck/twelve_stage", loader.LUCK_TWELVE_STAGE_REF, params),
        YONGSIN_EVIDENCE,
    )


def test_group_judgment(yongsin: YongsinResult) -> None:
    state = GroupState(
        TenGodGroup.JAESEONG, Element.EARTH, GroupLevel.NEUTRAL, SeasonalState.SANG, SeasonalState.WANG, 0, True
    )
    judgment = luck_messages.group_judgment(state, LuckSpan.YEAR, yongsin)
    assert judgment.message_key == "luck.ten_god_group.jaeseong.neutral"
    assert judgment.params == {
        "period": "YEAR",
        "element": "EARTH",
        "role": "NEUTRAL",
        "natal_count": 0,
        "lowered_by_natal_absence": True,
    }
    detail = {
        "period": "YEAR",
        "group": "JAESEONG",
        "level": "NEUTRAL",
        "stem_state": "SANG",
        "branch_state": "WANG",
        "natal_count": "0",
    }
    assert judgment.evidence == (
        Evidence("luck/ten_god_group", loader.LUCK_SEASON_REF, detail),
        YONGSIN_EVIDENCE,
    )


def test_flow_judgment(yongsin: YongsinResult) -> None:
    judgment = luck_messages.flow_judgment(
        LuckFlow.GOOD, LuckSpan.MONTH, PersonalRole.YONGSIN, PersonalRole.NEUTRAL, yongsin
    )
    params = {"period": "MONTH", "stem_role": "YONGSIN", "branch_role": "NEUTRAL"}
    assert judgment.message_key == "luck.flow.good"
    assert judgment.params == params
    assert judgment.evidence == (Evidence("luck/flow", loader.LUCK_FLOW_REF, params), YONGSIN_EVIDENCE)


@pytest.mark.parametrize(
    ("spans", "second", "kind", "source_ref"),
    [
        ((LuckSpan.DAEUN, LuckSpan.YEAR), "丁未", "PILLAR", loader.LUCK_OVERLAP_REF),
        ((LuckSpan.DAEUN, LuckSpan.MONTH), "丁未", "PILLAR", ""),
        ((LuckSpan.YEAR, LuckSpan.MONTH), "丁未", "PILLAR", ""),
        ((LuckSpan.DAEUN, LuckSpan.YEAR), "丁巳", "STEM", ""),
        ((LuckSpan.DAEUN, LuckSpan.YEAR), "己未", "BRANCH", ""),
    ],
)
def test_overlap_judgment(
    pillar_of: Callable[[str], Pillar],
    spans: tuple[LuckSpan, LuckSpan],
    second: str,
    kind: str,
    source_ref: str,
) -> None:
    first_span, second_span = spans
    overlap = luck_messages.overlap(first_span, pillar_of("丁未"), second_span, pillar_of(second))
    assert overlap is not None
    params = {"first": first_span.name, "second": second_span.name}
    assert overlap.kind.name == kind
    assert overlap.judgment.message_key == f"luck.overlap.{kind.lower()}"
    assert overlap.judgment.params == params
    assert overlap.judgment.evidence == (Evidence("luck/overlap", source_ref, {**params, "kind": kind}),)


def test_no_overlap(pillar_of: Callable[[str], Pillar]) -> None:
    assert luck_messages.overlap(LuckSpan.DAEUN, pillar_of("丁未"), LuckSpan.YEAR, pillar_of("甲子")) is None
