"""해와 달 풀이의 Judgment(메시지 키 + 매개변수 + 근거) (#1903, spec 9절).

값은 luck_group, luck_flow, luck_overlap이 정하고, 여기서는 키와 근거로 옮기기만 한다.
"""

from __future__ import annotations

from dataclasses import dataclass

from myungli_engine.constants.message_keys import require
from myungli_engine.domain.enums import Element, LuckFlow, LuckSpan, OverlapKind, TenGod, TwelveStage
from myungli_engine.domain.models import Evidence, Judgment, Pillar
from myungli_engine.references import loader
from myungli_engine.rules.luck_group import GroupState
from myungli_engine.rules.luck_overlap import overlap_kind
from myungli_engine.rules.personal import PersonalRole, PillarPart, element_role
from myungli_engine.rules.yongsin import YongsinResult


@dataclass(frozen=True, slots=True)
class Overlap:
    kind: OverlapKind
    judgment: Judgment


def ten_god_judgment(
    god: TenGod, span: LuckSpan, part: PillarPart, element: Element, yongsin: YongsinResult
) -> Judgment:
    params = {
        "period": span.name,
        "part": part,
        "element": element.name,
        "role": element_role(element, yongsin).name,
    }
    evidence = Evidence("luck/ten_god", loader.LUCK_TEN_GOD_REF, params)
    return _with_yongsin(f"luck.ten_god.{god.name.lower()}", params, evidence, yongsin)


def twelve_stage_judgment(
    stage: TwelveStage, span: LuckSpan, element: Element, yongsin: YongsinResult
) -> Judgment:
    params = {
        "period": span.name,
        "element": element.name,
        "role": element_role(element, yongsin).name,
    }
    evidence = Evidence("luck/twelve_stage", loader.LUCK_TWELVE_STAGE_REF, params)
    return _with_yongsin(f"luck.twelve_stage.{stage.name.lower()}", params, evidence, yongsin)


def group_judgment(state: GroupState, span: LuckSpan, yongsin: YongsinResult) -> Judgment:
    params: dict[str, str | int | bool] = {
        "period": span.name,
        "element": state.element.name,
        "role": element_role(state.element, yongsin).name,
        "natal_count": state.natal_count,
        "lowered_by_natal_absence": state.lowered_by_natal_absence,
    }
    detail = {
        "period": span.name,
        "group": state.group.name,
        "level": state.level.name,
        "stem_state": state.stem_state.name,
        "branch_state": state.branch_state.name,
        "natal_count": str(state.natal_count),
    }
    key = f"luck.ten_god_group.{state.group.name.lower()}.{state.level.name.lower()}"
    evidence = Evidence("luck/ten_god_group", loader.LUCK_SEASON_REF, detail)
    return _with_yongsin(key, params, evidence, yongsin)


def flow_judgment(
    flow: LuckFlow, span: LuckSpan, stem: PersonalRole, branch: PersonalRole, yongsin: YongsinResult
) -> Judgment:
    params = {"period": span.name, "stem_role": stem.name, "branch_role": branch.name}
    evidence = Evidence("luck/flow", loader.LUCK_FLOW_REF, params)
    return _with_yongsin(f"luck.flow.{flow.name.lower()}", params, evidence, yongsin)


def overlap(first_span: LuckSpan, first: Pillar, second_span: LuckSpan, second: Pillar) -> Overlap | None:
    """두 운이 겹치지 않으면 None. 긴 운을 first로 넘긴다."""
    kind = overlap_kind(first, second)
    if kind is None:
        return None
    params = {"first": first_span.name, "second": second_span.name}
    evidence = Evidence(
        "luck/overlap", _overlap_ref(first_span, second_span, kind), {**params, "kind": kind.name}
    )
    key = require(f"luck.overlap.{kind.name.lower()}", params)
    return Overlap(kind, Judgment(key, params, (evidence,)))


def _overlap_ref(first: LuckSpan, second: LuckSpan, kind: OverlapKind) -> str:
    """원문(歲運并臨)은 대운과 해의 간지가 같은 경우만 말한다."""
    is_described = (first, second, kind) == (LuckSpan.DAEUN, LuckSpan.YEAR, OverlapKind.PILLAR)
    return loader.LUCK_OVERLAP_REF if is_described else ""


def _with_yongsin(
    key: str, params: dict[str, str] | dict[str, str | int], evidence: Evidence, yongsin: YongsinResult
) -> Judgment:
    """역할이 든 판정에는 용신 근거를 함께 붙인다."""
    return Judgment(require(key, params), params, (evidence, *yongsin.evidence))
