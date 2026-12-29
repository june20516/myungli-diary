"""`mlw` 명령: 앞선 검사를 하나로 묶습니다.

종료 코드: error가 있으면 1, YAML 로드·구조 오류면 2, 그 밖에는 0.
"""

import argparse
import dataclasses
import importlib.metadata
import json
import os
import subprocess
import sys
from collections import Counter
from collections.abc import Callable, Mapping, Sequence
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from functools import partial
from pathlib import Path
from typing import cast

from mlw import paths
from mlw.arb import check_arb
from mlw.bundles import check_days, check_weeks
from mlw.completeness import RULE_MISSING, check_completeness
from mlw.docs import RULE_STALE, render_docs, stale_docs, write_docs
from mlw.endings import ENDING_KINDS, KIND_LABELS, ending_rows, screen_counts
from mlw.evidence import check_evidence
from mlw.glossary import term_ids
from mlw.hanja import HANJA_FILE_NAME, check_hanja, load_hanja
from mlw.ia import check_ia, is_ui_slot, load_ia
from mlw.icu import RULE_PLURAL, expand_entry, parse_plural, plural_problem
from mlw.jev import API_KEY_ENV, http_poster, jev_answers, limit_reason, pair_records, write_shadow
from mlw.judge import DEFAULT_BATCH_SIZE, DEFAULT_MODEL, claude_cli_caller, judge_entries
from mlw.loader import load_content, load_rules, load_slots
from mlw.longest import LangValues, lang_values, longest_param_value
from mlw.markup import check_name_position, check_ui_josa, check_ui_markup, strip_vocative
from mlw.model import LANGS, PARAM_KIND_NUMBER, Entry, Finding, LoadError, ParamKind, RuleSet, Slot
from mlw.placeholders import Placeholder, parse
from mlw.review.apply import Outcome, apply_review
from mlw.review.export import (
    REVIEW_LANGS,
    build_rows,
    bundles_for,
    check_tier_coverage,
    read_guide,
    sheet_name,
)
from mlw.review.sheet import CATEGORIES, SheetError, SheetMeta, read_sheet, write_results, write_sheet
from mlw.sentence import check_sentence
from mlw.social import load_social, social_findings
from mlw.store import is_store_slot
from mlw.terms import check_tokens
from mlw.toss import check_toss, is_toss_slot, load_places
from mlw.web import is_web_slot

GLOSSARY_SLOT = "glossary.value_name"
# 태그 이름 메시지 키의 접두어입니다. 용어 id에 들어갑니다.
TAG_KEY_PREFIX = "tag."
NAME_PARAM = "name"
# 호칭 최대 길이를 채우는 글자입니다. 글자 수만 세므로 무엇이든 됩니다.
NAME_FILLER = "가"
RULE_JSON = "load.json"
RULE_LENGTH_UNKNOWN = "style.length_unknown"
# 호칭 덩어리를 지운 문장에서만 나온 문제의 메시지 앞머리입니다.
VOCATIVE_DROPPED = "호칭 없이: "
# 목록 값(`list:<범주>`)을 잇는 구분자입니다.
LIST_SEPARATOR = ", "
# 목록 값의 최대 원소 수입니다. 유일한 목록 매개변수인 집중 시간 branches의 엔진 상한(MAX_PICKS)과 같습니다.
LIST_MAX_ITEMS = 2
# 고정 자료 하루 항목(DayKeys)의 필드입니다.
REQUIRED_DAY_FIELDS = ("head", "guide", "color", "direction", "number", "focus")
OPTIONAL_DAY_FIELDS = ("tag_sentence", "tag_label")
EXIT_ERROR = 1
EXIT_LOAD_ERROR = 2


def longest_by_category(entries: Sequence[Entry], lang: str) -> dict[str, tuple[str, ...]]:
    """같은 언어의 값 이름 원고를 범주별로 긴 순서대로 모읍니다. 범주는 키 `<범주>.<값>`의 앞부분입니다."""
    by_category: dict[str, list[str]] = {}
    for entry in entries:
        if entry.slot == GLOSSARY_SLOT and entry.lang == lang:
            by_category.setdefault(entry.key.split(".")[0], []).append(entry.text)
    return {category: tuple(sorted(texts, key=len, reverse=True)) for category, texts in by_category.items()}


def _longest_value(
    placeholder: Placeholder,
    kind: ParamKind,
    by_category: Mapping[str, Sequence[str]],
    measure: Callable[[str], str | None] | None,
) -> str | None:
    """값 종류 규칙으로 가장 긴 렌더 값을 구합니다. 범주를 해석할 수 없으면 ValueError, 값이 없으면 None입니다.

    숫자와 자유 글은 `measure`(매개변수 이름 -> 가장 긴 값, `mlw.longest`)로 구합니다.
    """
    if kind.kind == "glossary":
        category = placeholder.category or kind.default_category
        if category is None or category not in kind.categories:
            raise ValueError(placeholder.key)
        values = by_category.get(category, ())
        return values[0] if values else None
    if placeholder.category is not None or kind.kind == "none":
        raise ValueError(placeholder.key)
    if kind.kind == "list":
        values = by_category.get(kind.categories[0], ())
        return LIST_SEPARATOR.join(values[:LIST_MAX_ITEMS]) if values else None
    # number, text: 표(W85)에 값이 없으면 값을 두지 않습니다.
    return measure(placeholder.name) if measure is not None else None


def longest_values_for(
    entry: Entry,
    params: Mapping[str, ParamKind],
    by_category: Mapping[str, Sequence[str]],
    name_max: int | None,
    measure: Callable[[str], str | None] | None = None,
) -> tuple[dict[str, str], list[str]]:
    """원고 하나의 글자 수 검사에 쓸 값과, 범주를 해석할 수 없는 자리표시자 목록입니다.

    값은 자리표시자 키(`name` 또는 `name:category`) -> 가장 긴 렌더 값입니다. 값이 없는 범주, 숫자,
    상한이 없는 호칭, `measure`가 값을 정하지 못한 숫자와 자유 글은 넣지 않습니다. 그러면 그 원고의 글자 수 검사는
    건너뜁니다(Ruling 2, W85).
    """
    try:
        placeholders = parse(entry.text)
    except ValueError:
        # 문법 오류는 문장 단위 검사가 보고합니다.
        return {}, []
    values: dict[str, str] = {}
    unresolved: list[str] = []
    for placeholder in placeholders:
        if placeholder.name == NAME_PARAM and placeholder.category is None:
            if name_max is not None:
                values[NAME_PARAM] = NAME_FILLER * name_max
            continue
        kind = params.get(placeholder.name)
        if kind is None:
            unresolved.append(placeholder.key)
            continue
        try:
            value = _longest_value(placeholder, kind, by_category, measure)
        except ValueError:
            unresolved.append(placeholder.key)
            continue
        if value is not None:
            values[placeholder.key] = value
    return values, unresolved


ByLang = Mapping[str, tuple[Mapping[str, Sequence[str]], LangValues]]


def _entry_sentence_findings(entry: Entry, slot: Slot, rules: RuleSet, by_lang: ByLang) -> list[Finding]:
    max_length = slot.length_limit(entry.lang, entry.key)
    name_max = rules.josa.name_rules.max_length.get(entry.lang)
    params = slot.keys.get(entry.key, {})
    by_category, lang_texts = by_lang[entry.lang]
    measure = partial(_measure_param, slot.id, lang_texts)
    values, unresolved = longest_values_for(entry, params, by_category, name_max, measure)
    findings: list[Finding] = []
    if max_length is not None and unresolved:
        message = f"자리표시자 {', '.join(unresolved)}의 범주를 해석할 수 없어 글자 수를 계산하지 못했습니다"
        findings.append(Finding(entry.file, entry.line, RULE_LENGTH_UNKNOWN, "warn", message))
    findings.extend(
        check_sentence(
            entry,
            slot.purpose,
            rules,
            max_length,
            values,
            allowed=slot.allowed,
            forbidden=slot.forbidden,
            max_lines=slot.max_lines,
            length_unit=slot.length_unit,
        )
    )
    return findings


def _plural_forms(entry: Entry) -> list[Entry]:
    """문장 검사에 넘길 원고입니다. plural은 형태마다 펼치고, plural 문법이 틀리면 `icu.plural`만 내도록 빼냅니다."""
    try:
        parse_plural(entry.text)
    except ValueError:
        return []
    return expand_entry(entry)


def _unique(findings: Sequence[Finding]) -> list[Finding]:
    """같은 원고에서 같은 규칙·같은 메시지는 한 번만 냅니다(plural 형태마다 같은 문제가 날 수 있음)."""
    seen: set[tuple[str, str]] = set()
    unique: list[Finding] = []
    for finding in findings:
        if (finding.rule_id, finding.message) not in seen:
            seen.add((finding.rule_id, finding.message))
            unique.append(finding)
    return unique


def _measure_param(slot_id: str, values: LangValues, param: str) -> str | None:
    return longest_param_value(slot_id, param, values)


def _vocative_sentence_findings(entry: Entry, slot: Slot, rules: RuleSet, by_lang: ByLang) -> list[Finding]:
    """원고 하나의 문장 검사입니다. 호칭 자리 슬롯은 호칭 덩어리를 지운 문장도 검사합니다."""
    full = _entry_sentence_findings(entry, slot, rules, by_lang)
    stripped = strip_vocative(entry.text, entry.lang) if slot.vocative else None
    if stripped is None:
        return full
    findings = list(full)
    seen = {(finding.rule_id, finding.message) for finding in full}
    for finding in _entry_sentence_findings(dataclasses.replace(entry, text=stripped), slot, rules, by_lang):
        if (finding.rule_id, finding.message) not in seen:
            findings.append(dataclasses.replace(finding, message=f"{VOCATIVE_DROPPED}{finding.message}"))
    return findings


def sentence_findings(slots: Mapping[str, Slot], entries: Sequence[Entry], rules: RuleSet) -> list[Finding]:
    """원고마다 문장 단위 검사를 합니다. 호칭 자리 슬롯은 호칭 덩어리를 지운 문장도 검사합니다.

    지운 문장에서만 나온 문제는 메시지 앞에 `호칭 없이: `를 붙이고, 같은 규칙·같은 메시지는 한 번만 냅니다.
    plural 원고는 형태마다 펼친 문장을 검사합니다.
    """
    by_lang = {lang: (longest_by_category(entries, lang), lang_values(entries, lang)) for lang in LANGS}
    findings: list[Finding] = []
    for entry in entries:
        slot = slots.get(entry.slot)
        if slot is None:
            continue
        per_form = [f for form in _plural_forms(entry) for f in _vocative_sentence_findings(form, slot, rules, by_lang)]
        findings.extend(_unique(per_form))
    return findings


def markup_findings(slots: Mapping[str, Slot], entries: Sequence[Entry]) -> list[Finding]:
    """호칭 덩어리 위치와 ui 원고 표기를 봅니다. plural 원고는 형태마다 펼친 문장을 봅니다."""
    findings: list[Finding] = []
    for entry in entries:
        slot = slots.get(entry.slot)
        if slot is None:
            continue
        per_form: list[Finding] = []
        for form in _plural_forms(entry):
            # 토스 화면 문구는 이름을 제목에 부르는 말로 쓰고, 이름은 늘 있습니다(#1908).
            if not is_toss_slot(slot):
                per_form.extend(check_name_position(form, slot))
            if is_ui_slot(slot):
                per_form.extend(check_ui_markup(form))
                per_form.extend(check_ui_josa(form, slot.keys.get(entry.key, {})))
        findings.extend(_unique(per_form))
    return findings


def _plural_problem_for(entry: Entry, slot: Slot) -> str | None:
    problem = plural_problem(entry.text, entry.lang)
    plural = parse_plural(entry.text) if problem is None else None
    if problem is not None or plural is None:
        return problem
    if not is_ui_slot(slot):
        return "plural은 ui 원고에만 씁니다(content 원고는 server가 렌더하며 ICU를 읽지 않음)"
    kind = slot.keys.get(entry.key, {}).get(plural.variable)
    if kind is None or kind.kind != PARAM_KIND_NUMBER:
        return f"plural 변수 '{plural.variable}'는 키 '{entry.key}'의 number 매개변수여야 합니다"
    return None


def plural_findings(slots: Mapping[str, Slot], entries: Sequence[Entry]) -> list[Finding]:
    """plural 문법, 언어별 형태, 변수 값 종류, ui 원고 여부를 봅니다(`icu.plural`)."""
    findings: list[Finding] = []
    for entry in entries:
        slot = slots.get(entry.slot)
        if slot is None:
            continue
        problem = _plural_problem_for(entry, slot)
        if problem is not None:
            findings.append(Finding(entry.file, entry.line, RULE_PLURAL, "error", problem))
    return findings


def _sorted(findings: Sequence[Finding]) -> list[Finding]:
    return sorted(findings, key=lambda finding: (str(finding.file), finding.line))


def _print_findings(findings: Sequence[Finding]) -> int:
    for finding in _sorted(findings):
        print(finding.format())
    return EXIT_ERROR if any(finding.severity == "error" for finding in findings) else 0


def _json_error(path: Path, line: int, message: str) -> LoadError:
    return LoadError([Finding(path, line, RULE_JSON, "error", message)])


def _read_json(path: Path) -> object:
    """JSON 파일을 읽습니다. 없거나 깨졌으면 `LoadError`입니다."""
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except UnicodeDecodeError as error:
        raise _json_error(path, 1, "UTF-8 파일이 아닙니다") from error
    except OSError as error:
        raise _json_error(path, 1, f"파일을 읽을 수 없습니다: {error.strerror or error}") from error
    except json.JSONDecodeError as error:
        raise _json_error(path, error.lineno, f"JSON 오류입니다: {error.msg}") from error


def _read_message_keys(path: Path) -> list[str]:
    data = _read_json(path)
    if not isinstance(data, list) or not all(isinstance(key, str) for key in data):
        raise _json_error(path, 1, "메시지 키 파일은 문자열 목록이어야 합니다")
    return [str(key) for key in data]


def _read_message_params(path: Path) -> dict[str, list[str]]:
    data = _read_json(path)
    if not isinstance(data, dict) or not all(
        isinstance(params, list) and all(isinstance(param, str) for param in params) for params in data.values()
    ):
        raise _json_error(path, 1, "매개변수 파일은 키 → 문자열 목록인 객체여야 합니다")
    return {str(key): [str(param) for param in params] for key, params in data.items()}


def _read_evidence_sources(path: Path) -> list[str]:
    """원전 목록(source_ref → 원전 정보 객체)에서 source_ref만 돌려줍니다."""
    data = _read_json(path)
    if not isinstance(data, dict) or not all(isinstance(source, dict) for source in data.values()):
        raise _json_error(path, 1, "원전 목록 파일은 source_ref → 객체인 객체여야 합니다")
    return [str(ref) for ref in data]


def _fixture_problem(data: object) -> str | None:
    """고정 자료 구조가 `check_weeks`의 기대와 어긋나면 이유를, 맞으면 None을 돌려줍니다."""
    if not isinstance(data, dict):
        return "고정 자료는 JSON 객체여야 합니다"
    start = data.get("start")
    try:
        date.fromisoformat(start if isinstance(start, str) else "")
    except ValueError:
        return f"'start'는 ISO 날짜(YYYY-MM-DD) 문자열이어야 합니다: {start!r}"
    samples = data.get("samples")
    if not isinstance(samples, list):
        return "'samples'는 목록이어야 합니다"
    for index, sample in enumerate(samples):
        where = f"samples[{index}]"
        if not isinstance(sample, dict):
            return f"{where}는 객체여야 합니다"
        if not isinstance(sample.get("birth_id"), str):
            return f"{where}.birth_id는 문자열이어야 합니다"
        days = sample.get("days")
        if not isinstance(days, list):
            return f"{where}.days는 목록이어야 합니다"
        for day_index, day in enumerate(days):
            problem = _day_problem(day, f"{where}.days[{day_index}]")
            if problem is not None:
                return problem
    return None


def _day_problem(day: object, where: str) -> str | None:
    if not isinstance(day, dict):
        return f"{where}는 객체여야 합니다"
    for name in REQUIRED_DAY_FIELDS:
        if not isinstance(day.get(name), str):
            return f"{where}.{name}은(는) 문자열이어야 합니다"
    for name in OPTIONAL_DAY_FIELDS:
        if name not in day or not (day[name] is None or isinstance(day[name], str)):
            return f"{where}.{name}은(는) 문자열 또는 null이어야 합니다"
    return None


def _read_fixture(path: Path) -> dict[str, object]:
    data = _read_json(path)
    problem = _fixture_problem(data)
    if problem is not None:
        raise _json_error(path, 1, problem)
    return cast(dict[str, object], data)


@dataclasses.dataclass(frozen=True)
class CheckInputs:
    """원고 밖에서 `mlw check`가 읽는 입력(규칙, 슬롯, 계약 파일) 경로입니다."""

    rules_dir: Path
    slots_dir: Path
    message_keys: Path
    message_params: Path
    evidence_rules: Path
    evidence_sources: Path
    fixture: Path
    ia: Sequence[Path]
    social_dir: Path = paths.SOCIAL_DIR

    @classmethod
    def from_args(cls, args: argparse.Namespace) -> "CheckInputs":
        return cls(
            rules_dir=args.rules_dir,
            slots_dir=args.slots_dir,
            message_keys=args.message_keys,
            message_params=args.message_params,
            evidence_rules=args.evidence_rules,
            evidence_sources=args.evidence_sources,
            fixture=args.fixture,
            ia=tuple(args.ia),
            social_dir=args.social_dir,
        )


def default_check_inputs() -> CheckInputs:
    return CheckInputs(
        rules_dir=paths.RULES_DIR,
        slots_dir=paths.SLOTS_DIR,
        message_keys=paths.MESSAGE_KEYS_FILE,
        message_params=paths.MESSAGE_PARAMS_FILE,
        evidence_rules=paths.EVIDENCE_RULES_FILE,
        evidence_sources=paths.EVIDENCE_SOURCES_FILE,
        fixture=paths.FIXTURE_FILE,
        ia=paths.IA_FILES,
    )


def collect_findings(inputs: CheckInputs, content_dir: Path, *, partial: bool = False) -> list[Finding]:
    """`mlw check`의 모든 검사 결과입니다(정렬 전)."""
    rules = load_rules(inputs.rules_dir)
    all_slots = load_slots(inputs.slots_dir, rules)
    # 하루·한 주 묶음 검사는 콘텐츠 슬롯만 봅니다. ui, store, web, toss 원고는 완결성·문장·표기 검사만 받습니다.
    content_slots = {
        slot_id: slot
        for slot_id, slot in all_slots.items()
        if not any(is_group(slot) for is_group in (is_ui_slot, is_store_slot, is_web_slot, is_toss_slot))
    }
    entries = load_content(content_dir)
    message_keys = _read_message_keys(inputs.message_keys)
    message_params = _read_message_params(inputs.message_params)
    evidence_rules = _read_message_params(inputs.evidence_rules)
    evidence_sources = _read_evidence_sources(inputs.evidence_sources)
    fixture = _read_fixture(inputs.fixture)
    ia = load_ia(list(inputs.ia))
    tag_keys = [key for key in message_keys if key.startswith(TAG_KEY_PREFIX)]
    hanja = load_hanja(content_dir / HANJA_FILE_NAME)

    completeness = check_completeness(all_slots, entries, message_keys, LANGS, message_params)
    if partial:
        completeness = [finding for finding in completeness if finding.rule_id != RULE_MISSING]
    social = load_social(inputs.social_dir)
    return [
        *(finding for path, data in social.items() for finding in social_findings(path, data)),
        *check_ia(all_slots, ia),
        *completeness,
        *check_evidence(all_slots, evidence_rules, evidence_sources),
        *sentence_findings(all_slots, entries, rules),
        *markup_findings(all_slots, entries),
        *check_toss(all_slots, entries, load_places(paths.TOSS_PLACES_FILE)),
        *plural_findings(all_slots, entries),
        *check_tokens(entries, all_slots, tag_keys),
        *check_hanja(hanja, term_ids(tag_keys)),
        *check_days(content_slots, entries, rules.limits.values(), LANGS, rules),
        *check_weeks(
            content_slots, entries, rules.limits.values(), LANGS, rules, fixture, message_keys, fixture_path=inputs.fixture
        ),
    ]


def _check(args: argparse.Namespace) -> int:
    return _print_findings(collect_findings(CheckInputs.from_args(args), args.content, partial=args.partial))


def _check_arb(args: argparse.Namespace) -> int:
    rules = load_rules(args.rules_dir)
    slots = load_slots(args.slots_dir, rules)
    return _print_findings(check_arb(args.arb_files, slots, rules))


def _gen_docs(args: argparse.Namespace) -> int:
    rules = load_rules(args.rules_dir)
    docs = render_docs(
        rules, load_slots(args.slots_dir, rules), load_ia(args.ia), load_content(args.content), load_social(args.social_dir)
    )
    if not args.check:
        write_docs(args.out_dir, docs)
        return 0
    stale = stale_docs(args.out_dir, docs)
    findings = [
        Finding(Path(args.out_dir.name) / name, 1, RULE_STALE, "error", "생성 문서가 오래됐습니다. `mlw gen-docs`를 실행하세요")
        for name in stale
    ]
    return _print_findings(findings)


def _endings(args: argparse.Namespace) -> int:
    """맺음 현황(W43). 보고만 하고 늘 0으로 끝납니다(막지 않음)."""
    rules = load_rules(args.rules_dir)
    rows = ending_rows(load_content(args.content), load_slots(args.slots_dir, rules), load_ia(args.ia))
    if args.screen:
        for row in rows:
            if row.screen == args.screen:
                print(f"[{KIND_LABELS[row.kind]}] {row.slot} {row.key}: {row.sentence}")
        return 0
    print("\t".join(["화면", *(KIND_LABELS[kind] for kind in ENDING_KINDS)]))
    for screen, counts in screen_counts(rows).items():
        print("\t".join([screen, *(str(counts[kind]) for kind in ENDING_KINDS)]))
    return 0


def _positive_int(text: str) -> int:
    value = int(text)
    if value < 1:
        raise argparse.ArgumentTypeError("1 이상의 정수여야 합니다")
    return value


def _judge(args: argparse.Namespace) -> int:
    """LLM 판정(결정 W1). 의심은 모두 warn이라 늘 0으로 끝납니다(막지 않음)."""
    api_key = os.environ.get(API_KEY_ENV) if args.shadow == "jev" else None
    if args.shadow == "jev" and not api_key:
        print(f"--shadow jev에는 환경 변수 {API_KEY_ENV}가 필요합니다. 모델을 부르지 않고 멈춥니다.", file=sys.stderr)
        return EXIT_LOAD_ERROR
    if api_key is not None and args.shadow_out.exists():
        print(f"shadow 기록 {args.shadow_out}이(가) 이미 있습니다. 모델을 부르지 않고 멈춥니다.", file=sys.stderr)
        return EXIT_LOAD_ERROR
    rules = load_rules(args.rules_dir)
    slots = load_slots(args.slots_dir, rules)
    entries = load_content(args.content)
    selection = {"lang": args.lang, "slot_id": args.slot}
    caller = claude_cli_caller(args.model)
    if api_key is None:
        return _print_findings(judge_entries(slots, entries, rules, caller, batch_size=args.batch_size, **selection))
    # 본 판정과 jev shadow를 함께 돌립니다. shadow는 본 판정의 출력과 종료 코드를 바꾸지 않습니다.
    with ThreadPoolExecutor(max_workers=2) as pool:
        main_run = pool.submit(judge_entries, slots, entries, rules, caller, batch_size=args.batch_size, **selection)
        shadow_run = pool.submit(jev_answers, slots, entries, rules, http_poster(api_key), **selection)
        code = _print_findings(main_run.result())
        try:
            answers = shadow_run.result()
        except Exception as error:  # noqa: BLE001 — shadow는 어떤 실패로도 본 판정을 막지 않습니다(W30).
            print(f"jev shadow: 실패해 기록하지 않았습니다({type(error).__name__}: {error})", file=sys.stderr)
            return code
    findings = main_run.result()
    records = pair_records(answers, findings)
    write_shadow(records, args.shadow_out)
    counts = Counter(record.status for record in records)
    sentences = len({(record.file, record.line, record.text) for record in records})
    print(
        f"jev shadow: 문장 {sentences}개, 규칙 판정 {len(records)}개"
        f"(ok {counts['ok']}, limit {counts['limit']}, error {counts['error']}"
        + (f", 한도 사유 {reason}" if (reason := limit_reason(answers)) else "")
        + f") → {args.shadow_out}"
    )
    return code


def _gen_week_fixture(args: argparse.Namespace) -> int:
    # grpc 의존 모듈은 이 하위 명령에서만 불러옵니다.
    from mlw import week_fixture

    return week_fixture.main(["--engine", args.engine])


RULE_TIER_COVERAGE = "review.tier_coverage"
PACKAGE_NAME = "myungli-writing"


UNKNOWN_COMMIT = "unknown"
DIRTY_MARK = "+dirty"


def head_commit(cwd: Path) -> str:
    """시트 `_meta`에 적는 commit입니다. git이 없으면 `unknown`, 원고에 commit 안 된 변경이 있으면 끝에 `+dirty`."""
    try:
        head = subprocess.run(["git", "rev-parse", "HEAD"], cwd=cwd, check=True, capture_output=True, text=True)
        status = subprocess.run(
            ["git", "status", "--porcelain", "--", "."], cwd=cwd, check=True, capture_output=True, text=True
        )
    except (OSError, subprocess.CalledProcessError):
        return UNKNOWN_COMMIT
    return head.stdout.strip() + (DIRTY_MARK if status.stdout.strip() else "")


def _review_export(args: argparse.Namespace) -> int:
    lang: str = args.lang
    uncovered = check_tier_coverage(args.content, lang)
    if uncovered:
        findings = [
            Finding(args.content / lang / f"{bundle}.yaml", 1, RULE_TIER_COVERAGE, "error", "검수 차수 표와 원고 파일이 어긋납니다")
            for bundle in uncovered
        ]
        return _print_findings(findings)
    bundle_list = [bundle.strip() for bundle in args.bundle.split(",")] if args.bundle is not None else None
    try:
        bundles = bundles_for(args.tier, bundle_list)
    except ValueError as error:
        print(error, file=sys.stderr)
        return EXIT_ERROR
    rules = load_rules(args.rules_dir)
    rows = build_rows(load_content(args.content), load_slots(args.slots_dir, rules), lang, bundles)
    meta = SheetMeta(
        lang=lang,
        commit=head_commit(args.content),
        exported=date.today().isoformat(),
        tool_version=importlib.metadata.version(PACKAGE_NAME),
    )
    out: Path = args.out or paths.REVIEW_DIR / lang / sheet_name(args.tier, bundles)
    write_sheet(out, meta, read_guide(paths.REVIEW_DIR / f"guide-{lang}.md"), rows)
    print(out)
    return 0


TERM_CATEGORY_MARK = "(용어)"
RESULT_SUFFIX = "-result"


def _review_summary(outcomes: Sequence[Outcome], term_rows: int) -> list[str]:
    """반영 수, 반영 안 한 수와 이유 종류별 수, 용어 분류 행 수입니다."""
    applied = sum(1 for outcome in outcomes if outcome.applied)
    skipped = [outcome for outcome in outcomes if not outcome.applied]
    kinds = Counter(outcome.reason.split(":")[0] for outcome in skipped)
    lines = [f"반영 {applied}", f"반영 안 함 {len(skipped)}"]
    lines += [f"  {kind}: {count}" for kind, count in sorted(kinds.items())]
    lines.append(f"용어 분류 {term_rows}")
    return lines


def _review_import(args: argparse.Namespace) -> int:
    sheet: Path = args.sheet
    # 저장소 루트(docs/identity/writing의 세 단계 위) 안이면 경고합니다.
    if sheet.resolve().is_relative_to(paths.WRITING_DIR.resolve().parents[2]):
        print(f"경고: 저장소 안 시트입니다. 감수자 정보가 섞일 수 있으니 저장소 밖에 두세요: {sheet}", file=sys.stderr)
    skipped: list[str] = []
    try:
        meta, rows = read_sheet(sheet, skipped)
    except SheetError as error:
        print(f"시트를 읽지 못했습니다: {error}", file=sys.stderr)
        return EXIT_LOAD_ERROR
    for title in skipped:
        print(f"경고: 칸 머리가 없는 탭을 건너뜁니다: {title}", file=sys.stderr)
    if meta.lang not in CATEGORIES:
        print(f"시트 언어가 검수 대상이 아닙니다: {meta.lang}", file=sys.stderr)
        return EXIT_LOAD_ERROR
    inputs = dataclasses.replace(
        default_check_inputs(), rules_dir=args.rules_dir, slots_dir=args.slots_dir, ia=tuple(args.ia)
    )
    outcomes = apply_review(
        args.content, rows, meta.lang, lambda content: collect_findings(inputs, content), dry_run=args.dry_run
    )
    write_results(sheet, sheet.with_name(f"{sheet.stem}{RESULT_SUFFIX}{sheet.suffix}"), {o.row_id: o.text for o in outcomes})
    term_rows = sum(1 for row in rows if row.suggestion and row.category.endswith(TERM_CATEGORY_MARK))
    for line in _review_summary(outcomes, term_rows):
        print(line)
    if args.dry_run:
        return 0
    rules = load_rules(args.rules_dir)
    docs = render_docs(
        rules, load_slots(args.slots_dir, rules), load_ia(args.ia), load_content(args.content), load_social(args.social_dir)
    )
    write_docs(args.out_dir, docs)
    return _print_findings(collect_findings(inputs, args.content))


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="mlw", description="명리일기 라이팅 검사기")
    commands = parser.add_subparsers(dest="command", required=True)

    def add_dirs(command: argparse.ArgumentParser) -> None:
        command.add_argument("--rules-dir", type=Path, default=paths.RULES_DIR, help="규칙 디렉터리")
        command.add_argument("--slots-dir", type=Path, default=paths.SLOTS_DIR, help="슬롯 명세 디렉터리")

    def add_social(command: argparse.ArgumentParser) -> None:
        command.add_argument("--social-dir", type=Path, default=paths.SOCIAL_DIR, help="셀프 테스트 원고 디렉터리(social/)")

    def add_ia(command: argparse.ArgumentParser) -> None:
        command.add_argument(
            "--ia", type=Path, nargs="+", default=list(paths.IA_FILES), help="IA 계약 파일(screens.json, site.json)"
        )

    check = commands.add_parser("check", help="원고를 검사합니다")
    check.add_argument("content", nargs="?", type=Path, default=paths.CONTENT_DIR, help="원고 디렉터리")
    check.add_argument("--partial", action="store_true", help="없는 원고(complete.missing)를 보고하지 않습니다")
    check.add_argument("--message-keys", type=Path, default=paths.MESSAGE_KEYS_FILE, help="메시지 키 파일")
    check.add_argument(
        "--message-params", type=Path, default=paths.MESSAGE_PARAMS_FILE, help="메시지 키별 매개변수 파일"
    )
    check.add_argument(
        "--evidence-rules", type=Path, default=paths.EVIDENCE_RULES_FILE, help="근거 규칙 목록(rule_id → detail 키)"
    )
    check.add_argument(
        "--evidence-sources", type=Path, default=paths.EVIDENCE_SOURCES_FILE, help="근거 원전 목록(source_ref → 원전)"
    )
    check.add_argument("--fixture", type=Path, default=paths.FIXTURE_FILE, help="한 주 검사 고정 자료")
    add_dirs(check)
    add_ia(check)
    add_social(check)
    check.set_defaults(handler=_check)

    check_arb_command = commands.add_parser("check-arb", help="ARB 파일을 검사합니다")
    check_arb_command.add_argument("arb_files", nargs="+", type=Path, metavar="arb", help="ARB 파일")
    add_dirs(check_arb_command)
    check_arb_command.set_defaults(handler=_check_arb)

    gen_docs = commands.add_parser("gen-docs", help="규칙·슬롯 YAML에서 문서를 생성합니다")
    gen_docs.add_argument("--check", action="store_true", help="쓰지 않고 오래된 문서가 있으면 종료 코드 1입니다")
    gen_docs.add_argument("--out-dir", type=Path, default=paths.GENERATED_DIR, help="생성 문서 디렉터리")
    gen_docs.add_argument("--content", type=Path, default=paths.CONTENT_DIR, help="원고 디렉터리(ui ARB 생성용)")
    add_dirs(gen_docs)
    add_ia(gen_docs)
    add_social(gen_docs)
    gen_docs.set_defaults(handler=_gen_docs)

    endings = commands.add_parser("endings", help="ko 원고의 맺음(해요체·합니다체) 현황을 화면별로 보여 줍니다(막지 않음)")
    endings.add_argument("content", nargs="?", type=Path, default=paths.CONTENT_DIR, help="원고 디렉터리")
    endings.add_argument("--screen", help="이 화면의 문장을 맺음과 함께 모두 보여 줍니다")
    add_dirs(endings)
    add_ia(endings)
    endings.set_defaults(handler=_endings)

    judge = commands.add_parser("judge", help="judge: llm slop 규칙으로 원고를 모델에 물어 의심 문장을 표시합니다(로컬, 막지 않음)")
    judge.add_argument("content", nargs="?", type=Path, default=paths.CONTENT_DIR, help="원고 디렉터리")
    judge.add_argument("--lang", choices=LANGS, help="이 언어 원고만 봅니다")
    judge.add_argument("--slot", help="이 슬롯 원고만 봅니다")
    judge.add_argument("--model", default=DEFAULT_MODEL, help=f"claude -p 모델(기본 {DEFAULT_MODEL})")
    judge.add_argument(
        "--batch-size", type=_positive_int, default=DEFAULT_BATCH_SIZE, help=f"한 번에 묻는 문장 수(기본 {DEFAULT_BATCH_SIZE})"
    )
    judge.add_argument("--shadow", choices=["jev"], help="같은 문장을 jev에도 물어 판정 쌍을 기록합니다(본 판정은 그대로)")
    judge.add_argument("--shadow-out", type=Path, help="shadow 기록 JSONL 경로(--shadow에 필수, 이미 있으면 멈춤)")
    add_dirs(judge)
    judge.set_defaults(handler=_judge)

    review_export = commands.add_parser("review-export", help="원어민 검수 시트(xlsx)를 내보냅니다(#1283)")
    review_export.add_argument("content", nargs="?", type=Path, default=paths.CONTENT_DIR, help="원고 디렉터리")
    review_export.add_argument("--lang", required=True, choices=REVIEW_LANGS, help="검수할 언어")
    scope = review_export.add_mutually_exclusive_group(required=True)
    scope.add_argument("--tier", type=int, help="차수(1, 2, 3)")
    scope.add_argument("--bundle", help="쉼표로 이은 묶음(원고 파일 이름), 예: store,ui")
    review_export.add_argument("--out", type=Path, help="시트 경로(기본: review/<언어>/<차수 또는 묶음>.xlsx)")
    add_dirs(review_export)
    review_export.set_defaults(handler=_review_export)

    review_import = commands.add_parser("review-import", help="돌아온 검수 시트의 수정안을 원고에 반영합니다(#1283)")
    review_import.add_argument("content", type=Path, help="원고 디렉터리")
    review_import.add_argument("sheet", type=Path, help="감수자가 채운 시트(xlsx, 저장소 밖)")
    review_import.add_argument("--dry-run", action="store_true", help="원고와 생성 문서를 쓰지 않고 결과 시트만 만듭니다")
    review_import.add_argument("--out-dir", type=Path, default=paths.GENERATED_DIR, help="생성 문서 디렉터리")
    add_dirs(review_import)
    add_ia(review_import)
    add_social(review_import)
    review_import.set_defaults(handler=_review_import)

    fixture = commands.add_parser("gen-week-fixture", help="엔진으로 한 주 검사 고정 자료를 만듭니다")
    fixture.add_argument("--engine", required=True, help="엔진 주소, 예: localhost:50051")
    fixture.set_defaults(handler=_gen_week_fixture)
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    parser = _build_parser()
    args = parser.parse_args(argv)
    if getattr(args, "shadow", None) and args.shadow_out is None:
        parser.error("--shadow에는 --shadow-out이 필요합니다")
    if getattr(args, "shadow_out", None) is not None and not args.shadow:
        parser.error("--shadow-out은 --shadow와 함께 씁니다")
    try:
        return int(args.handler(args))
    except LoadError as error:
        for finding in _sorted(error.findings):
            print(finding.format())
        return EXIT_LOAD_ERROR


if __name__ == "__main__":
    sys.exit(main())
