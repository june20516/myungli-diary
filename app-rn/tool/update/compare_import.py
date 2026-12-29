#!/usr/bin/env python3
"""RN 앱이 Flutter 앱의 행을 빠짐없이 이어받았는지 봅니다(계획 3-9-6).

사용: compare_import.py <Flutter DB> <RN DB> <행이 있어야 하는 표>
종료 코드: 0 같음, 1 다름.
"""

import sqlite3
import sys

# src/core/storage/flutter-import.ts의 IMPORTED_TABLES와 같습니다.
TABLES = {
    "diary_drafts": "account_id, date, diary_id, body, guide_message_key, guide_variant, guide_detached, updated_at",
    "onboarding_inputs": "id, json, updated_at",
    "device_flags": "key, value",
}
# 앱마다 따로 쓰는 기기 플래그.
OWN_FLAGS = {"cache.contractVersion", "flutter.importedAt"}


def rows_of(path: str, table: str) -> set[tuple]:
    with sqlite3.connect(path) as database:
        rows = set(database.execute(f"SELECT {TABLES[table]} FROM {table}"))
    return {row for row in rows if row[0] not in OWN_FLAGS}


def main() -> int:
    flutter, rn, required = sys.argv[1:]
    failed = not rows_of(flutter, required)
    if failed:
        print(f"Flutter 앱이 {required}에 아무것도 남기지 않았습니다")
    for table in TABLES:
        before, after = rows_of(flutter, table), rows_of(rn, table)
        # 값은 기록에 남기지 않고 개수만 알립니다.
        print(f"{table}: Flutter {len(before)}행, 이어받지 못한 행 {len(before - after)}")
        failed |= not before <= after
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
