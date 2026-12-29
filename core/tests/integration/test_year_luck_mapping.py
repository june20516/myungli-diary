"""GetYearLuck 응답이 composer가 낸 값과 필드마다 같은지 본다 (#1903).

스냅샷은 proto로 바꾸기 전의 값을 찍으므로, 변환이 틀리면 여기서만 드러난다.
"""

from datetime import date, time

import pytest

from myungli_engine._gen.myungli.engine.v1 import engine_pb2 as pb
from myungli_engine.calendar_core.birth import BirthInput
from myungli_engine.composers.month import compose_month
from myungli_engine.composers.year_luck import (
    LuckReading,
    LuckTenGod,
    MonthLuck,
    YearLuckView,
    compose_year_luck,
)
from myungli_engine.domain.enums import CalendarType, Gender
from myungli_engine.domain.models import Judgment, Pillar
from myungli_engine.grpc_api.mapping import month_to_proto, year_luck_to_proto
from myungli_engine.rules.luck_messages import Overlap


@pytest.fixture
def view() -> YearLuckView:
    """시간을 모르고 2027년에 대운이 바뀌는 사람. 대운과 겹치는 달과 해와 겹치는 달이 서로 다르다."""
    birth = BirthInput(
        CalendarType.SOLAR, False, date(1978, 8, 3), None, Gender.FEMALE, "Asia/Seoul", None
    )
    return compose_year_luck(birth, 2027)


@pytest.fixture
def suppressed_view() -> YearLuckView:
    """합 때문에 풀린 충이 있는 사람."""
    birth = BirthInput(
        CalendarType.SOLAR, False, date(1992, 11, 22), time(8, 0), Gender.FEMALE, "Asia/Seoul", None
    )
    return compose_year_luck(birth, 2027)


def _date(message: pb.LocalDate) -> date:
    return date(message.year, message.month, message.day)


def _assert_pillar(message: pb.Pillar, pillar: Pillar) -> None:
    assert pb.Stem.Name(message.stem) == f"STEM_{pillar.stem.name}"
    assert pb.Branch.Name(message.branch) == f"BRANCH_{pillar.branch.name}"


def _assert_judgment(message: pb.Judgment, judgment: Judgment) -> None:
    assert message.message_key == judgment.message_key
    params = {name: getattr(param, param.WhichOneof("value")) for name, param in message.params.items()}
    assert params == dict(judgment.params)
    assert [(item.rule_id, item.source_ref, dict(item.detail)) for item in message.evidence] == [
        (item.rule_id, item.source_ref, dict(item.detail)) for item in judgment.evidence
    ]


def _assert_ten_god(message: pb.LuckTenGod, value: LuckTenGod) -> None:
    assert pb.TenGod.Name(message.ten_god) == f"TEN_GOD_{value.ten_god.name}"
    assert pb.YongsinRole.Name(message.role) == f"YONGSIN_ROLE_{value.role.name}"
    _assert_judgment(message.judgment, value.judgment)


def _assert_reading(message: pb.LuckReading, reading: LuckReading) -> None:
    _assert_pillar(message.pillar, reading.pillar)
    _assert_ten_god(message.stem, reading.stem)
    _assert_ten_god(message.branch, reading.branch)
    assert pb.TwelveStage.Name(message.twelve_stage) == f"TWELVE_STAGE_{reading.twelve_stage.name}"
    _assert_judgment(message.twelve_stage_judgment, reading.twelve_stage_judgment)
    assert pb.LuckFlow.Name(message.flow) == f"LUCK_FLOW_{reading.flow.name}"
    _assert_judgment(message.flow_judgment, reading.flow_judgment)

    assert len(message.relations) == len(reading.relations)
    for sent, relation in zip(message.relations, reading.relations, strict=True):
        suppressed_by = relation.suppressed_by.name if relation.suppressed_by else "UNSPECIFIED"
        assert pb.RelationKind.Name(sent.kind) == f"RELATION_KIND_{relation.kind.name}"
        assert pb.Position.Name(sent.natal_position) == f"POSITION_{relation.natal_position.name}"
        assert pb.RelationKind.Name(sent.suppressed_by) == f"RELATION_KIND_{suppressed_by}"

    for sent, group in zip(message.groups, reading.groups, strict=True):
        state = group.state
        assert pb.TenGodGroup.Name(sent.group) == f"TEN_GOD_GROUP_{state.group.name}"
        assert pb.GroupLevel.Name(sent.level) == f"GROUP_LEVEL_{state.level.name}"
        assert pb.SeasonalState.Name(sent.stem_state) == f"SEASONAL_STATE_{state.stem_state.name}"
        assert pb.SeasonalState.Name(sent.branch_state) == f"SEASONAL_STATE_{state.branch_state.name}"
        assert sent.natal_count == state.natal_count
        assert sent.lowered_by_natal_absence == state.lowered_by_natal_absence
        assert pb.YongsinRole.Name(sent.role) == f"YONGSIN_ROLE_{group.role.name}"
        _assert_judgment(sent.judgment, group.judgment)


def _assert_overlap(message: pb.MonthLuck | pb.YearLuckResponse, field: str, overlap: Overlap | None) -> None:
    assert message.HasField(field) == (overlap is not None)
    if overlap is not None:
        sent: pb.LuckOverlap = getattr(message, field)
        assert pb.OverlapKind.Name(sent.kind) == f"OVERLAP_KIND_{overlap.kind.name}"
        _assert_judgment(sent.judgment, overlap.judgment)


def _assert_month(message: pb.MonthLuck, month: MonthLuck) -> None:
    assert (_date(message.start), _date(message.end)) == (month.start, month.end)
    _assert_reading(message.reading, month.reading)
    _assert_overlap(message, "daeun_overlap", month.daeun_overlap)
    _assert_overlap(message, "year_overlap", month.year_overlap)


@pytest.mark.parametrize("fixture", ["view", "suppressed_view"])
def test_response_carries_every_composed_value(fixture: str, request: pytest.FixtureRequest) -> None:
    view: YearLuckView = request.getfixturevalue(fixture)
    message = year_luck_to_proto(view)

    assert message.year == view.year
    assert (_date(message.start), _date(message.end)) == (view.start, view.end)
    _assert_reading(message.reading, view.reading)
    _assert_overlap(message, "daeun_overlap", view.daeun_overlap)
    for sent, month in zip(message.months, view.months, strict=True):
        _assert_month(sent, month)
    assert message.is_cheoneul_gwiin_year == view.is_cheoneul_gwiin_year
    assert view.daeun is not None
    assert message.daeun.start_year == view.daeun.start_year
    _assert_pillar(message.daeun.pillar, view.daeun.pillar)
    assert [pb.NoticeCode.Name(notice.code) for notice in message.meta.notices] == [
        f"NOTICE_CODE_{notice.code.name}" for notice in view.notices
    ]


def test_samples_cover_the_cases_that_could_be_mixed_up(
    view: YearLuckView, suppressed_view: YearLuckView
) -> None:
    """표본이 서로 다른 값을 담지 않으면 위 비교가 뒤바뀐 필드를 잡지 못한다."""
    assert view.notices
    assert any(month.daeun_overlap and not month.year_overlap for month in view.months)
    assert any(month.year_overlap and not month.daeun_overlap for month in view.months)
    groups = [group for month in view.months for group in month.reading.groups]
    assert any(group.state.stem_state is not group.state.branch_state for group in groups)
    assert {group.state.lowered_by_natal_absence for group in groups} == {True, False}
    assert len({group.role for group in groups}) == 4
    relations = [relation for month in suppressed_view.months for relation in month.reading.relations]
    assert any(relation.suppressed_by for relation in relations)


def test_month_day_carries_ten_gods_triple_hap_and_cheonsa() -> None:
    """2027년의 모든 날. 삼합이 있는 날과 없는 날, 해가 채운 것과 아닌 것이 모두 들어 있다 (AQ9)."""
    # 원국 지지: 亥午戌(시간 모름, 날이 寅이면 火국, 해의 未와 卯이면 木국)
    birth = BirthInput(CalendarType.SOLAR, False, date(1995, 6, 12), None, Gender.FEMALE, "Asia/Seoul", None)
    seen: set[bool | None] = set()
    for month in range(1, 13):
        view = compose_month(birth, 2027, month, "Asia/Seoul")
        for sent, day in zip(month_to_proto(view).days, view.days, strict=True):
            for message, value in ((sent.stem_ten_god, day.stem), (sent.branch_ten_god, day.branch)):
                assert pb.TenGod.Name(message.ten_god) == f"TEN_GOD_{value.ten_god.name}"
                assert pb.YongsinRole.Name(message.role) == f"YONGSIN_ROLE_{value.role.name}"
            assert sent.is_cheonsa_day == day.is_cheonsa_day
            assert sent.HasField("triple_hap") == (day.triple_hap is not None)
            seen.add(day.triple_hap.hap.with_year if day.triple_hap else None)
            if day.triple_hap is not None:
                hap = day.triple_hap.hap
                assert pb.Element.Name(sent.triple_hap.element) == f"ELEMENT_{hap.element.name}"
                assert pb.YongsinRole.Name(sent.triple_hap.role) == f"YONGSIN_ROLE_{day.triple_hap.role.name}"
                assert [pb.Position.Name(p) for p in sent.triple_hap.natal_positions] == [
                    f"POSITION_{p.name}" for p in hap.natal_positions
                ]
                assert sent.triple_hap.with_year == hap.with_year
    assert seen == {None, False, True}
