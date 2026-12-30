"""일, 돈, 사람의 글이 타고난 십성의 개수마다 빠짐없이 있고, 서로 다른 글인지 봅니다(AQ11-R4, R6)."""

from pathlib import Path

import pytest
import yaml

NEW_YEAR = Path(__file__).parents[2] / "content/ko/new_year.yaml"
AGES = ("", ".teen", ".middle", ".senior")

# core가 가능한 모든 사주로 센 2027년의 갈래입니다(#2068). 하나인 사람은 나누지 않은 글을 씁니다.
WORK = {
    "supported.welcome": ("none", "many"),
    "supported.plain": ("none", "many"),
    "supported.heavy": ("many",),
    "neutral.welcome": ("none", "many"),
    "neutral.plain": ("none", "many"),
    "suppressed.welcome": ("none", "many"),
    "suppressed.plain": ("none", "many"),
}
EVERY_PAIR = {
    f"{level}.{role}": ("none", "many")
    for level in ("supported", "neutral", "suppressed")
    for role in ("welcome", "plain", "heavy")
}


@pytest.fixture(scope="module")
def texts() -> dict[str, str]:
    entries = yaml.safe_load(NEW_YEAR.read_text(encoding="utf-8"))
    return {entry["key"]: entry["text"] for entry in entries}


@pytest.mark.parametrize(("topic", "pairs"), [("work", WORK), ("money", EVERY_PAIR), ("people", EVERY_PAIR)])
@pytest.mark.parametrize("age", AGES)
def test_every_count_has_its_own_text(
    texts: dict[str, str], topic: str, pairs: dict[str, tuple[str, ...]], age: str
) -> None:
    keys = [f"new_year.topic.{topic}.{pair}{age}" for pair in pairs]
    keys += [
        f"new_year.topic.{topic}.{pair}.{count}{age}"
        for pair, counts in pairs.items()
        for count in counts
    ]
    assert not [key for key in keys if key not in texts]
    assert len({texts[key] for key in keys}) == len(keys)
