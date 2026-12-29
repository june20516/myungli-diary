# 해와 달의 풀이 Implementation Plan

> **agentic worker에게:** REQUIRED SUB-SKILL: 이 plan을 task 단위로 구현하려면 suberpower:subagent-driven-development 또는 suberpower:executing-plans를 사용하세요. Step은 추적을 위해 checkbox(`- [ ]`) 문법을 사용합니다.

**Goal:** 어느 해든 그 해와 열두 달의 풀이를 내는 `GetYearLuck`을 더하고, 월간 달력의 날에 월건, 관계, 신살을 더합니다.

**Architecture:** 순수 규칙(`rules/luck_*.py`)이 값을 정하고, `composers/year_luck.py`가 원국과 모아 view를 만들고, `grpc_api`가 proto로 바꿉니다. 달의 경계는 날의 월건과 같은 함수에서 나옵니다.

**Tech Stack:** Python 3.15, gRPC, pytest

**Spec:** `core/docs/specs/2026-12-29-year-month-reading-design.md`

## Global Constraints
* 기존 호출의 값은 하나도 바뀌지 않습니다. `personal.luck.*` 키와 매개변수도 그대로입니다.
* 엔진 코드와 계약에 상품의 말(리포트, 여행, 2027 같은 특정 해)을 넣지 않습니다. 시험의 입력 연도는 괜찮습니다.
* [해석] 기준은 근거 detail에 넣지 않고 규칙 지도에만 적습니다(D121).
* `lunar_python`은 `calendar_core` 안에서만 import합니다.
* `Any`를 쓰지 않고, 성능보다 읽기 쉬움을 앞세웁니다.
* 명령은 `core/`에서 실행합니다. 반복 중에는 바꾼 패키지의 시험만, 전체는 PR 직전에 한 번 돌립니다.
* 계약 PR은 Task 6의 대조가 끝나기 전에는 내지 않습니다.

## Review Focus
* 출생 시간을 모르는 사람: 오류 없이 시주를 뺀 관계와 개수가 나오고 `TIME_UNKNOWN` 알림이 있음 (Task 4)
* 첫 대운 전인 아기, 마지막 대운에서 10년이 지난 사람: 대운과 겹침이 비고 나머지는 다 나옴 (Task 3, 4)
* 1899년, 2099년처럼 범위 밖의 해와 `year` 없음(0): 각각 `OUT_OF_RANGE`, `INVALID_ARGUMENT` (Task 1, 5)
* 태어나기 전의 해: 대운만 비고 계산됨 (Task 4)
* 다음 해 1월과 2월 초: 앞 해의 대운과 앞 해의 연주를 씀 (Task 4)

## 파일
| 파일 | 맡는 것 |
| --- | --- |
| `calendar_core/lunar_adapter.py` (수정) | `month_pillar`, `year_months` |
| `domain/enums.py` (수정) | `SeasonalState`, `GroupLevel`, `LuckFlow`, `OverlapKind`, `LuckSpan` |
| `rules/luck_group.py` | 십성 묶음의 자리와 수준 |
| `rules/luck_flow.py` | 흐름, 두 방향을 합치는 규칙 |
| `rules/luck_overlap.py` | 겹침 |
| `rules/luck_messages.py` | 위 값의 `Judgment` |
| `chart/luck_cycles.py` (수정) | `period_in_year` |
| `composers/year_luck.py` | `YearLuckView` |
| `composers/month.py` (수정) | 날의 사실 셋 |

---

### Task 1: 달의 경계
**Files:** Modify `src/myungli_engine/calendar_core/lunar_adapter.py`; Test `tests/unit/calendar_core/test_year_months.py`, `tests/golden/test_kasi.py`

**Interfaces — Produces:**
```python
@dataclass(frozen=True, slots=True)
class MonthSpan:
    pillar: Pillar
    start: date
    end: date  # 포함

def month_pillar(civil_date: date) -> Pillar          # 정오 기준 월건
def year_months(year: int) -> tuple[MonthSpan, ...]   # 寅월부터 12개. 범위 밖이면 OutOfRangeError
```

- [ ] **Step 1: 실패하는 시험 작성**
```python
def test_2027_months() -> None:
    months = year_months(2027)
    assert [f"{m.pillar.stem.hanja}{m.pillar.branch.hanja}" for m in months] == [
        "壬寅", "癸卯", "甲辰", "乙巳", "丙午", "丁未", "戊申", "己酉", "庚戌", "辛亥", "壬子", "癸丑"]
    assert [m.start for m in months] == [
        date(2027, 2, 4), date(2027, 3, 6), date(2027, 4, 5), date(2027, 5, 6), date(2027, 6, 6), date(2027, 7, 8),
        date(2027, 8, 8), date(2027, 9, 8), date(2027, 10, 9), date(2027, 11, 8), date(2027, 12, 8), date(2028, 1, 6)]
    assert months[-1].end == date(2028, 2, 4)

def test_every_year_is_gapless_and_matches_day_month_pillar() -> None:
    previous_end = None
    for year in range(1900, 2099):
        months = year_months(year)
        assert [m.pillar.branch for m in months] == [*list(Branch)[2:], *list(Branch)[:2]]
        for m in months:
            assert previous_end is None or m.start == previous_end + timedelta(days=1)
            assert month_pillar(m.start) == month_pillar(m.end) == m.pillar
            previous_end = m.end

@pytest.mark.parametrize("year", [1899, 2099])
def test_out_of_range_year(year: int) -> None:
    with pytest.raises(OutOfRangeError):
        year_months(year)

def test_day_month_branch_unchanged() -> None:
    for offset in range(366):
        day = date(2028, 1, 1) + timedelta(days=offset)
        assert day_month_branch(day) is month_pillar(day).branch
```
- [ ] **Step 2:** `uv run pytest -q tests/unit/calendar_core/test_year_months.py` → import 오류로 FAIL
- [ ] **Step 3: 구현.** `day_month_branch`는 `month_pillar(...).branch`를 돌려줍니다. 경계는 절마다 다음 달 초 며칠(4~9일)만 보고 월건이 바뀐 첫날을 찾습니다. 시작일과 끝일은 `birth.py`의 `SUPPORTED_MIN_DATE`, `SUPPORTED_MAX_DATE`로 검사합니다(import가 돌면 상수를 옮기지 말고 검사를 composer로 옮김).
- [ ] **Step 4:** 같은 명령 → PASS
- [ ] **Step 5: KASI 대조 시험 `test_year_months_match_kasi`(`kasi` 표지).** KASI 절(節) 시각이 한국 시각 13:00 이하면 그날, 넘으면 다음 날이 달의 시작일입니다. 알려진 차이 목록(`kasi_known_differences.json`)의 절기는 기존 시험과 같은 방법으로 뺍니다. `uv run pytest -q tests/golden/test_kasi.py -k year_months` → PASS. 13:00 바로 앞뒤 1분 안이라 갈리는 것이 있으면 통과시키려고 범위를 늘리지 말고 목록을 보고합니다.
- [ ] **Step 6: Commit** `feat(core): 해의 열두 달 경계 (#1903)`

### Task 2: 흐름과 십성 묶음 규칙
**Files:** Modify `domain/enums.py`; Create `rules/luck_flow.py`, `rules/luck_group.py`; Test `tests/unit/rules/test_luck_flow.py`, `test_luck_group.py`

**Interfaces**
* Consumes: `element_role`, `PersonalRole`(`rules/personal.py`), `natal_group_count`
* Produces:
```python
class SeasonalState(Enum): WANG, SANG, HYU, SU, SA
class GroupLevel(Enum): SUPPORTED, NEUTRAL, SUPPRESSED
class LuckFlow(Enum): GOOD, NEUTRAL, CAUTION
class LuckSpan(Enum): DAEUN, YEAR, MONTH
class OverlapKind(Enum): PILLAR, STEM, BRANCH

# rules/luck_flow.py
def agreed_direction(stem: int, branch: int) -> int            # 1, 0, -1
def luck_flow(stem: PersonalRole, branch: PersonalRole) -> LuckFlow

# rules/luck_group.py
@dataclass(frozen=True, slots=True)
class GroupState:
    group: TenGodGroup; element: Element; level: GroupLevel
    stem_state: SeasonalState; branch_state: SeasonalState; natal_count: int
def seasonal_state(element: Element, ruling: Element) -> SeasonalState
def group_states(natal: FourPillars, pillar: Pillar, span: LuckSpan) -> tuple[GroupState, ...]  # TenGodGroup 순서
```

- [ ] **Step 1: 실패하는 시험 작성**
```python
# 『三命通會』 문장 그대로: 때의 오행 → (旺, 相, 休, 囚, 死)
SEASONS = {"木": "木火水金土", "火": "火土木水金", "土": "土金火木水", "金": "金水土火木", "水": "水木金土火"}

def test_seasonal_state_follows_source() -> None:
    for ruling, elements in SEASONS.items():
        for element, state in zip(elements, SeasonalState, strict=True):
            assert seasonal_state(ELEMENT[element], ELEMENT[ruling]) is state

@pytest.mark.parametrize(("stem", "branch", "expected"), [
    (1, 1, 1), (1, 0, 1), (1, -1, 0), (0, 1, 1), (0, 0, 0), (0, -1, -1), (-1, 1, 0), (-1, 0, -1), (-1, -1, -1)])
def test_agreed_direction(stem: int, branch: int, expected: int) -> None:
    assert agreed_direction(stem, branch) == expected
```
  * `luck_flow`: 역할 4 x 4 = 16칸을 표로 모두 단언(YONGSIN과 HUISIN은 같은 결과).
  * `group_states`: 甲 일간, 원국에 土가 있는 경우와 없는 경우의 丁未년. 비겁부터 `SUPPRESSED, SUPPORTED, SUPPORTED(없으면 NEUTRAL), NEUTRAL, SUPPRESSED`.
  * 예외 켜짐과 꺼짐: 원국에 火가 없는 甲 일간에서 丁未년의 식상은 `YEAR`이면 `SUPPORTED`. 원국에 土가 없는 甲 일간에서 丁未의 재성은 `YEAR`이면 `NEUTRAL`, `MONTH`이면 `SUPPORTED`.
  * 전수: 간지 60 x 일간 10 x span 2에서, 원국에 없으면 `SUPPORTED`는 예외 자리에서만 나옴.
- [ ] **Step 2:** `uv run pytest -q tests/unit/rules/test_luck_flow.py tests/unit/rules/test_luck_group.py` → FAIL
- [ ] **Step 3: 구현.** 방향은 旺相 1, 休 0, 囚死 -1. `YEAR`의 예외 자리는 천간, `MONTH`는 지지. `DAEUN`을 넘기면 `ValueError`.
- [ ] **Step 4:** 같은 명령 → PASS
- [ ] **Step 5: Commit** `feat(core): 해와 달의 흐름, 십성 묶음 수준 규칙 (#1903)`

### Task 3: 겹침과 현재 대운
**Files:** Create `rules/luck_overlap.py`; Modify `chart/luck_cycles.py`; Test `tests/unit/rules/test_luck_overlap.py`, `tests/unit/chart/test_luck_cycles.py`

**Interfaces — Produces:**
```python
def overlap_kind(first: Pillar, second: Pillar) -> OverlapKind | None
def period_in_year(periods: tuple[LuckPeriod, ...], year: int) -> LuckPeriod | None
```

- [ ] **Step 1: 실패하는 시험 작성.** 丁未와 丁未는 `PILLAR`, 丁未와 丁巳는 `STEM`, 丁未와 己未는 `BRANCH`, 丁未와 甲子는 `None`. `period_in_year`는 첫 `start_year - 1`이면 `None`, `start_year`면 그 대운, 다음 대운 `start_year - 1`이면 앞 대운, 마지막 `start_year + 9`면 마지막, `+ 10`이면 `None`.
- [ ] **Step 2:** `uv run pytest -q tests/unit/rules/test_luck_overlap.py tests/unit/chart/test_luck_cycles.py` → FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4:** 같은 명령 → PASS
- [ ] **Step 5: Commit** `feat(core): 대운, 해, 달의 겹침 (#1903)`

### Task 4: 메시지, 근거, 조합
**Files:** Modify `constants/message_keys.py`, `constants/evidence_rules.py`, `references/loader.py`, `docs/references/tools/build_quoted_sources.py`, `docs/rules-map/rules_map.toml`; Create `rules/luck_messages.py`, `composers/year_luck.py`; Test `tests/unit/rules/test_luck_messages.py`, `tests/unit/composers/test_year_luck.py`, `tests/snapshots/test_evidence_catalog.py`, `tests/snapshots/test_year_luck_snapshots.py`

**Interfaces**
* Consumes: Task 1~3의 함수, `find_relations`, `prepare_natal`, `build_luck_cycles`
* Produces:
```python
@dataclass(frozen=True, slots=True)
class LuckTenGod: god: TenGod; role: PersonalRole; judgment: Judgment
@dataclass(frozen=True, slots=True)
class Overlap: kind: OverlapKind; judgment: Judgment
@dataclass(frozen=True, slots=True)
class LuckReading:
    pillar: Pillar; stem: LuckTenGod; branch: LuckTenGod
    twelve_stage: TwelveStage; twelve_stage_judgment: Judgment
    relations: tuple[Relation, ...]
    groups: tuple[tuple[GroupState, PersonalRole, Judgment], ...]
    flow: LuckFlow; flow_judgment: Judgment
@dataclass(frozen=True, slots=True)
class MonthLuck: start: date; end: date; reading: LuckReading; daeun_overlap: Overlap | None; year_overlap: Overlap | None
@dataclass(frozen=True, slots=True)
class YearLuckView:
    year: int; start: date; end: date; reading: LuckReading
    daeun: LuckPeriod | None; daeun_overlap: Overlap | None
    months: tuple[MonthLuck, ...]; notices: tuple[Notice, ...]
def compose_year_luck(birth: BirthInput, year: int) -> YearLuckView
```

- [ ] **Step 1: 원전 셋을 생성기에 더함.** 모두 `sammyeong-tonghoe/skqs-vol02.wikitext`이고 `source_ref`는 `sammyeong-tonghoe/personal#<키>`입니다. 문단이 대운의 말이라는 것을 `luck.flow`의 note에 적습니다.

  | 키 | 조목 | 인용 시작 ~ 끝 |
  | --- | --- | --- |
  | `luck.season` | 論五行旺相休囚死並寄生十二宫 | `盛徳乘時曰旺` ~ `春木尅土則死` |
  | `luck.flow` | 論大運 | `損用神者欲運制之` ~ `益用神者欲運生之` |
  | `luck.overlap` | 論太嵗 | `又如甲子流年` ~ `財官印綬亦吉` |

- [ ] **Step 2: 실패하는 시험 작성**
  * 키는 spec 9절의 43개, 매개변수와 detail은 같은 절의 표와 같음. `luck/overlap`은 `RULES_WITHOUT_SOURCE`에 들고, `source_ref`는 (DAEUN, YEAR, PILLAR)일 때만 `luck.overlap`, 나머지 조합은 빈 문자열.
  * 예시 인물(1997-04-12 14:30 여성, 서울)의 2027년: 대운 丁未 `start_year` 2025, `daeun_overlap` PILLAR, 천간 상관, 지지 정재, 未와 연지 丑의 `CHUNG`, 丁未월의 `year_overlap` PILLAR.
  * 묶음 다섯과 달 열둘이 늘 나옴. 시간 모름이면 시 자리 관계가 없고 `TIME_UNKNOWN`과 `DAYUN_START_APPROXIMATE` 알림이 있음. 첫 대운 전, 마지막 대운 뒤, 태어나기 전의 해는 `daeun`과 대운 겹침이 모두 `None`.
  * 앞 해의 1월: `compose_year_luck(b, 2027).months[11]`은 2028년 1월을 덮고, 대운은 2027년 기준.
  * `relations`는 같은 간지의 `find_relations` 결과와 같고 풀린 충도 들어 있음.
  * 성별이 없으면 `InvalidInputError`.
  * 근거 목록 시험(`test_evidence_catalog`)의 표본에 2027년 풀이를 더함. 새 스냅샷은 표본 원국 10개 x 2027년.
- [ ] **Step 3:** `uv run pytest -q tests/unit/rules/test_luck_messages.py tests/unit/composers/test_year_luck.py` → FAIL
- [ ] **Step 4: 구현.** 역할이 든 판정에는 `personal.py`처럼 용신 근거를 뒤에 붙입니다. 규칙 지도에 새 그룹 "해와 달" 항목 다섯(ten_god와 twelve_stage, group, flow, overlap, 달의 경계)을 더하고 [원전]과 [해석]을 줄마다 나눕니다. 한국 시각 오후 1시 기준도 적습니다.
- [ ] **Step 5: 계약 파일을 다시 만듦.** `python3 -I docs/references/tools/build_quoted_sources.py`(저장소 루트에서), `uv run python -m myungli_engine.constants.message_keys`(와 `params`), `evidence_rules`, `references.sources`, `tools/rules_map.py`의 출력을 각 JSON에 씁니다(README의 명령대로).
- [ ] **Step 6:** `uv run pytest -q tests/unit tests/snapshots -m "not slow"` → 새 스냅샷을 만든 뒤 PASS. 기존 스냅샷 파일의 diff는 없어야 합니다.
- [ ] **Step 7: Commit** `feat(core): 해와 달의 풀이 조합과 근거 (#1903)`

### Task 5: 날의 사실과 gRPC
**Files:** Modify `composers/month.py`, `proto/myungli/engine/v1/engine.proto`, `grpc_api/mapping.py`, `grpc_api/server.py`, `version.py`, `pyproject.toml`, `uv.lock`; Test `tests/unit/composers/test_month.py`, `tests/integration/test_grpc_server.py`

**Interfaces — Produces:** `MonthDay.month_pillar: Pillar`, `MonthDay.relations: tuple[Relation, ...]`, `MonthDay.shinsal: tuple[Shinsal, ...]`. proto는 spec 9절 그대로, `MonthDay`에는 `month_pillar = 14`, `relations = 15`, `shinsal = 16`.

- [ ] **Step 1: 실패하는 시험 작성**
```python
def test_month_day_facts_match_daily_and_year(spring_birth: BirthInput) -> None:
    months = compose_year_luck(spring_birth, 2027).months
    for day in compose_month(spring_birth, 2027, 7, SEOUL).days:
        assert day.relations == compose_daily(spring_birth, day.info.date, SEOUL).relations
        span = next(m for m in months if m.start <= day.info.date <= m.end)
        assert day.month_pillar == span.reading.pillar
```
  * 신살: 양인이 드는 날과 안 드는 날을 모두 단언하고, 양인이 태그에는 없음을 확인.
  * gRPC: 정상 응답의 달 12개와 묶음 5개, `year` 0과 `birth` 없음과 성별 없음은 `INVALID_ARGUMENT`, 1899년과 2099년은 `OUT_OF_RANGE`, 겹침이 없으면 `HasField`가 거짓, 2026년과 2028년도 성공.
- [ ] **Step 2:** `uv run pytest -q tests/unit/composers/test_month.py tests/integration/test_grpc_server.py` → FAIL
- [ ] **Step 3: 구현.** `bash tools/gen_proto.sh`로 생성 코드를 다시 만듭니다. `engine_version` 0.3.0, `ruleset_version` 2026.12.0.
- [ ] **Step 4: 기존 값이 그대로인지 먼저 확인.** 스냅샷을 갱신하기 전에, `MonthDay`의 새 필드 셋을 뺀 월간 결과가 지금 스냅샷과 같음을 임시 스크립트로 확인하고 결과를 PR 본문에 적습니다. 그 뒤 README 순서대로 스냅샷과 두 해시 기록을 갱신합니다.
- [ ] **Step 5:** 같은 명령과 `uv run pytest -q -m contract`, `(cd ../proto && buf lint)` → PASS
- [ ] **Step 6: Commit** `feat(core): GetYearLuck 호출과 달력 날의 사실 (#1903)`

### Task 6: 실제 값으로 계약 대조
**Files:** 고칠 것이 나오면 spec과 앞 task의 파일

- [ ] **Step 1: 실제 gRPC 응답만으로 준비 메모의 자리를 채움.** 임시 스크립트로 예시 인물, 시간 모름, 첫 대운 전 세 사람의 2027년을 받아 설계 1의 아홉 항목, 설계 2의 특별한 날 네 가지와 희소성, 설계 4의 문장 자리를 채웁니다. 명리 계산을 스크립트에서 다시 해야 하는 자리가 하나라도 있으면 계약의 빈칸입니다.
- [ ] **Step 2: 메모의 잰 값과 대조.** 예시 인물의 등급별 날 수 42, 36, 215, 73과 약속의 날 여섯(2/19, 4/20, 6/19, 8/18, 10/17, 12/16), 달 경계가 메모와 같아야 합니다.
- [ ] **Step 3: 1만 명(시간 모름 포함)에서 오류가 없고** 분포가 spec 5절, 6절의 값과 1%포인트 안에서 같습니다. 여러 프로세스로 나눠 1분 안에 끝냅니다.
- [ ] **Step 4:** 빈칸이 있으면 spec과 구현을 고치고 Step 1부터 다시 합니다. spec이 바뀌면 사용자에게 알립니다.
- [ ] **Step 5: 전체 검사.** `uv run pytest -q -m "not slow"`와 `tools/slow_scope.py`가 고른 slow 묶음, lint와 타입 검사(`.github/workflows/core.yml`과 같은 명령) → PASS
- [ ] **Step 6: 브랜치 전체를 새 reviewer가 검토**하고 지적을 모두 고칩니다.

### Task 7: 계약 PR, 구현 PR
**Files:** `docs/contracts/README.md`(core 행), `docs/contracts/CHANGELOG.md`, `core/docs/decisions.md`(C50), `core/CLAUDE.md`, `core/README.md`

- [ ] **Step 1: 계약 브랜치 `core/1903-year-luck-contract`를 `origin/staging`에서 `--no-track`으로 만들고** 같은 이름으로 push합니다. 담는 것: proto와 생성 코드, enum, 메시지 키와 근거 규칙 선언, 원전, 규칙 지도, JSON 계약 파일, `engine_version` 0.3.0과 표면 해시, 계약 표와 CHANGELOG, spec과 plan. `test_evidence_catalog`의 `RULES_NOT_IN_SAMPLES`에 새 규칙 다섯을 잠시 넣고 구현 PR에서 뺍니다. 규칙 지도가 아직 없는 모듈을 가리키면 그 줄은 구현 PR로 미룹니다.
- [ ] **Step 2:** 계약 브랜치에서 `uv run pytest -q -m "not slow"` → PASS, 기존 스냅샷 diff 없음, `ruleset_version` 그대로, `GetYearLuck`은 `UNIMPLEMENTED`
- [ ] **Step 3: 계약 PR 생성**(`참고 #1903`). 본문에 server와 writing이 할 일, 새 키 43개는 `pending`으로 둘 수 있음, Task 6의 대조 결과를 적습니다. 병합은 사용자가 합니다.
- [ ] **Step 4: 병합 뒤** 구현 브랜치에 `origin/staging`을 병합하고 구현 PR을 올립니다(`Closes #1903`). C50에 규칙과 [해석] 기준, `사용자 영향: D164`를 적습니다. 배포는 server가 `SupportedRulesetVersion`을 올린 뒤라고 적습니다.
