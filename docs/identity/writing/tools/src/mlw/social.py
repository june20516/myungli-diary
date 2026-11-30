"""WB2 셀프 테스트 원고(#1416): `social.myungli-diary.app`에 올라가는 테스트의 문장.

원고는 `social/<테스트>.<lang>.yaml`(결과, 문항, 사주 문구, 화면 문구)이고, 슬롯 체계 밖에 둡니다.
테스트마다 모양이 달라 슬롯으로 나누지 않고, 공통으로 지킬 것만 검사합니다. 사용자에게 보이는 글의
금지 문자(D93), 결과 id와 친구 짝 대상, 성향 줄 수(2~3)입니다. `mlw gen-docs`가 web이 읽을
`generated/social/<테스트>/<lang>.json`을 만듭니다. 문항 선택지의 `map`은 검토용 표시라 빼고,
판정 원본은 신년 취미 메모입니다.
"""

import json
import re
from collections.abc import Iterator, Mapping
from pathlib import Path

import yaml

from mlw.model import LANGS, Finding

RULE_PUNCT = "social.punct"
RULE_WHY_COUNT = "social.why_count"
RULE_FRIEND = "social.friend"
RULE_BAD_NAME = "social.bad_name"
RULE_UNKNOWN_KEY = "social.unknown_key"

SOCIAL_OUT_DIR = "social"
FORBIDDEN = re.compile("[—–·]")
WHY_RANGE = range(2, 4)
REVIEW_ONLY_KEYS = frozenset({"map"})
# 항목마다 쓸 수 있는 키. flow mapping(`{text: 가, 나}`)의 쉼표가 값을 끊으면 모르는 키가 생겨 여기서 잡힙니다.
RESULT_KEYS = frozenset({"id", "category", "name", "scene", "why", "step", "friends"})
FRIEND_KEYS = frozenset({"with", "line"})
QUESTION_KEYS = frozenset({"text", "options"})
OPTION_KEYS = frozenset({"text", "map"})


def load_social(social_dir: Path) -> dict[Path, object]:
    """원고 경로 → YAML 내용입니다. 디렉터리가 없으면 빈 사전입니다."""
    if not social_dir.is_dir():
        return {}
    return {path: yaml.safe_load(path.read_text(encoding="utf-8")) for path in sorted(social_dir.glob("*.yaml"))}


def split_name(path: Path) -> tuple[str, str] | None:
    """`<테스트>.<lang>.yaml` → (테스트, lang). 꼴이 다르면 None입니다."""
    parts = path.name.split(".")
    if len(parts) != 3 or parts[2] != "yaml" or parts[1] not in LANGS or not parts[0]:
        return None
    return parts[0], parts[1]


def _strings(value: object, where: str) -> Iterator[tuple[str, str]]:
    if isinstance(value, str):
        yield where, value
    elif isinstance(value, Mapping):
        for key, item in value.items():
            yield from _strings(item, f"{where}.{key}" if where else str(key))
    elif isinstance(value, list):
        for index, item in enumerate(value):
            yield from _strings(item, f"{where}[{index}]")


def _results(data: object) -> list[Mapping[str, object]]:
    results = data.get("results") if isinstance(data, Mapping) else None
    return [item for item in results if isinstance(item, Mapping)] if isinstance(results, list) else []


def _items(data: object, key: str) -> list[object]:
    value = data.get(key) if isinstance(data, Mapping) else None
    return value if isinstance(value, list) else []


def _key_problems(data: object) -> Iterator[str]:
    """정해진 키 밖의 키나 빈 값이 있는 항목입니다."""
    levels: list[tuple[str, object, frozenset[str]]] = []
    for index, item in enumerate(_items(data, "results")):
        levels.append((f"results[{index}]", item, RESULT_KEYS))
        for friend_index, friend in enumerate(_items(item, "friends")):
            levels.append((f"results[{index}].friends[{friend_index}]", friend, FRIEND_KEYS))
    for index, question in enumerate(_items(data, "questions")):
        levels.append((f"questions[{index}]", question, QUESTION_KEYS))
        for option_index, option in enumerate(_items(question, "options")):
            levels.append((f"questions[{index}].options[{option_index}]", option, OPTION_KEYS))
    for where, item, allowed in levels:
        if not isinstance(item, Mapping):
            continue
        extra = [str(key) for key in item if key not in allowed]
        empty = [str(key) for key, value in item.items() if key in allowed and value is None]
        if extra or empty:
            detail = ", ".join([*(f"모르는 키 `{key}`" for key in extra), *(f"빈 값 `{key}`" for key in empty)])
            yield f"{where}: {detail}. 값 안의 쉼표가 flow mapping을 끊었을 수 있습니다(따옴표로 감쌈)"


def social_findings(path: Path, data: object) -> list[Finding]:
    def error(rule: str, message: str) -> Finding:
        return Finding(path, 1, rule, "error", message)

    if split_name(path) is None:
        return [error(RULE_BAD_NAME, f"원고 이름은 `<테스트>.<언어>.yaml`이고 언어는 {', '.join(LANGS)} 가운데 하나입니다")]
    findings = [
        error(RULE_PUNCT, f"{where}: 긴 대시, 범위 대시, 가운뎃점은 쓰지 않습니다(D93)")
        for where, text in _strings(data, "")
        if FORBIDDEN.search(text)
    ]
    findings.extend(error(RULE_UNKNOWN_KEY, problem) for problem in _key_problems(data))
    results = _results(data)
    ids = [item.get("id") for item in results]
    for index, item in enumerate(results):
        why = item.get("why")
        if isinstance(why, list) and len(why) not in WHY_RANGE:
            findings.append(error(RULE_WHY_COUNT, f"results[{index}].why: 성향은 2~3줄입니다(지금 {len(why)}줄)"))
        friends = item.get("friends")
        for friend_index, friend in enumerate(friends if isinstance(friends, list) else []):
            other = friend.get("with") if isinstance(friend, Mapping) else None
            if other == item.get("id") or other not in ids:
                findings.append(
                    error(RULE_FRIEND, f"results[{index}].friends[{friend_index}]: 짝 `{other}`은 다른 결과의 id여야 합니다")
                )
    return findings


def _without_review_keys(value: object) -> object:
    if isinstance(value, Mapping):
        return {key: _without_review_keys(item) for key, item in value.items() if key not in REVIEW_ONLY_KEYS}
    if isinstance(value, list):
        return [_without_review_keys(item) for item in value]
    return value


def render_social(data: object) -> str:
    """web이 읽는 JSON입니다. 순서는 원고 그대로이고 검토용 `map`만 뺍니다."""
    return json.dumps(_without_review_keys(data), ensure_ascii=False, indent=2) + "\n"


def render_social_files(docs: Mapping[Path, object]) -> dict[str, str]:
    """생성 디렉터리 기준 `social/<테스트>/<lang>.json` → 내용. 이름이 틀린 원고는 건너뜁니다."""
    files: dict[str, str] = {}
    for path, data in docs.items():
        name = split_name(path)
        if name is not None:
            files[f"{SOCIAL_OUT_DIR}/{name[0]}/{name[1]}.json"] = render_social(data)
    return files
