# core — 명리 엔진 (Python)

이 디렉터리에서 시작한 세션은 **core 세션**입니다. 루트 `CLAUDE.md`와 [`docs/workflow.md`](../docs/workflow.md)의 공통 규약을 함께 따릅니다.

## 범위
출생 정보로 원국을 세우고, 일진 × 원국(D13)으로 데일리·월간 판정을 계산해 gRPC로 반환하는 **상태 없는** 엔진입니다. 문장은 만들지 않습니다(D27). 메시지 키, 매개변수, 근거만 반환합니다.

구현된 것: 달력 계산(`calendar_core`, 한국 음력 KST 계산 포함), 원국(사주팔자·십성·지장간·12운성·대운·세운·신살), 신강·신약과 용신, 데일리 규칙(날의 성격·컬러·방향·숫자·집중 시간·합충형·태그·총운·가이드), 월간 캘린더, 원국 개인 해석(`personal_readings`, D60), 출생 시진 RPC(`GetBirthHour`, D58), 엔진 정보 RPC(`GetInfo`), 음력 변환 RPC(`ConvertLunarDate`, #164), 해와 달의 풀이 RPC(`GetYearLuck`, #1903), gRPC 서버(`uv run python -m myungli_engine`, 포트는 `--port` → `PORT` → 50051, gRPC health checking 포함), 컨테이너 이미지(`core/Dockerfile`, #34).

알려진 한계는 결정 로그 C5(대운 시작 나이 sect=1), C17(KASI 대조 범위 밖은 미검증), C18(1900년 1월 월간은 `OUT_OF_RANGE`)과 엔진 spec §15(Phase 2로 미룬 것)에 있습니다. 판정별 근거 원전 배치는 C8, C28, C35, C36입니다.

## 고칠 수 있는 곳
`core/`, `proto/myungli/engine/`, `proto/buf.yaml`, `.github/workflows/core.yml`, GitHub Issues(요청·보고 작성, `gh issue list --label to:core`).
그 밖은 읽기만 합니다. 바꿔야 하면 `from:core` Issue로 요청합니다. 세션을 끝낼 때는 `docs/workflow.md` §3의 마무리 체크리스트를 따릅니다.

## 계약을 바꿀 때
공개 저장소(D74)·세션 시작 시 drift 우선·병합 주체는 루트 `CLAUDE.md` 공통 규칙을 따릅니다. core에 해당하는 것만 적습니다.
* core는 계약을 **주는 쪽**입니다(`ci-gate`의 core 검사는 받는 계약이 없어 `own`(또는 `ci-gate.yml`만 바뀐 PR에서 `gate`)으로만 돌고, `drift`는 없습니다). 계약만 바꾼 PR은 받는 쪽(server·writing) 검사가 실패해도 경고로 병합되고, `ci-gate`가 받는 쪽 앞으로 `drift` Issue를 엽니다(D73, `docs/workflow.md` §6.1). 하위 호환을 깨는 변경은 `kind:notice`로 따로 알립니다.
* 계약 버전과 상태는 [`docs/contracts/README.md`](../docs/contracts/README.md)에만 적습니다. 아래 계약을 바꾸거나 `ruleset_version`·`engine_version`을 올리는 PR에서 그 표의 core 행(엔진 gRPC API, 메시지 키 목록, `source_ref`, 엔진 버전 표기, 메시지 키별 매개변수, 근거 규칙 목록, 근거 원전 목록, 계산 규칙 지도, 만세력 대조 정답)의 버전과 상태 한 줄을 직접 고치고, 바뀐 내용은 [`docs/contracts/CHANGELOG.md`](../docs/contracts/CHANGELOG.md)의 그 계약 절 맨 위에 적습니다(D131 ③).

## 계약
| 계약 | 역할 | 사용하는 쪽 |
| --- | --- | --- |
| `proto/myungli/engine/v1/engine.proto` (gRPC) | **제공** | server |
| `core/message_keys.json` (메시지 키 목록) | **제공** | server (콘텐츠 모듈), writing |
| `core/message_params.json` (메시지 키별 매개변수 이름) | **제공** | server, writing |
| `source_ref` 형식 (spec §11) | **제공** | server, app (`evidence` 깊이의 근거 표시) |
| 엔진 버전 표기 (`engine_version`, `ruleset_version`, spec §12) | **제공** | server (일기 태그 기록, 캐시 키) |
| `core/evidence_rules.json` (`rule_id`별 `detail` 키) | **제공** | writing (`basis.<rule_id>`·`reason.<rule_id>` 키), server |
| `core/evidence_sources.json` (`source_ref`별 원전 이름·원문) | **제공** | writing (`source.<source_ref>` 키), server |
| `core/rules_map.json` (계산 규칙 지도, 원본 `core/docs/rules-map/rules_map.toml`) | **제공** | root (제품 지도 "계산 규칙" 탭) |
| `core/manseryeok_cases.json` (만세력 대조 정답, 생성 `core/tools/manseryeok_cases.py`, 기준 `core/docs/manseryeok-cases.md`) | **제공** | web (브라우저 만세력 계산 대조, #1414) |

## 문서
| 문서 | 위치 |
| --- | --- |
| 엔진 위키 (v1.10) | `core/docs/engine-logic-wiki.md` |
| 엔진 spec (승인됨, D34) | `core/docs/specs/2026-10-10-myungli-engine-design.md` |
| 구현 계획 (20 task) | `core/docs/plans/2026-10-10-myungli-engine.md` |
| 원국 개인 해석·출생 시진·엔진 정보 spec | `core/docs/specs/2026-10-11-personal-reading-design.md` |
| 원국 개인 해석 구현 계획 | `core/docs/plans/2026-10-11-personal-reading.md` |
| 태그 근거 다시 세우기 계획 (#804) | `core/docs/plans/2026-11-05-tag-evidence.md` |
| 신살 도입 D124 계획 (#1028) | `core/docs/plans/2026-11-12-shinsal-d124.md` |
| 해와 달의 풀이 spec과 계획 (#1903) | `core/docs/specs/2026-12-29-year-month-reading-design.md`, `core/docs/plans/2026-12-29-year-month-reading.md` |
| 날의 십성, 삼합, 천사일과 해의 귀인 spec (AQ9) | `core/docs/specs/2026-12-29-day-facts-design.md` |
| 원전 근거 자료 | `core/docs/references/` |
| 만세력 대조 정답 기준 (#1413) | `core/docs/manseryeok-cases.md` |
| 계산 규칙 지도 (#988, 규칙을 바꾸면 함께 고침) | `core/docs/rules-map/rules_map.toml` → `core/rules_map.json` |
| core 내부 결정 로그 | `core/docs/decisions.md` (현재 C1~C51, 번호 `C1`부터) |
| 대체된 core 결정의 원문 | `core/docs/decisions-history.md` |
| 위키 검토 이력 | `core/docs/engine-logic-wiki-review.md` |
| 관련 루트 결정 | `docs/decisions.md`의 D5~D10, D13~D14, D19~D21, D24~D27, D29~D32, D34, D41, D56, D58, D60, D63, D65, D71, D73, D74, D78, D108, D124, D125, D130, D136, D141, D144, D147, D164 |

## 검사 방법
* **테스트 층:** 단위, 통합(gRPC), 불변 조건, 회귀 스냅샷(원국 10개 x 데일리 30일, 원국 4개의 원국·대운·세운과 월간), KASI 천문 골든, 기준 앱 만세력 골든, 분포 보정 확인. 기본은 `uv run pytest -q -m "not slow"`이고 slow는 보정 확인(`calibration`)과 KASI 골든(`kasi`) 두 묶음입니다. CI는 `.github/workflows/core.yml`이고, 범위(`mode`)와 시점은 `README.md` "테스트와 검사" 절에 있습니다(D81).
* **반복 중 빠른 경로(로컬):** 바꾼 패키지의 테스트만 돌리고, PR 전에 기본 테스트 전체를 한 번 돌립니다. `tests/unit/`은 `src/myungli_engine/`의 패키지 구조를 따릅니다.
  ```bash
  uv run pytest -q -m "not slow" tests/unit/<패키지>   # 예: tests/unit/rules
  uv run pytest -q --lf -m "not slow"                # 직전에 실패한 테스트만
  uv run pytest -q -m contract                       # 계약 파일을 다시 만든 뒤
  uv run pytest -q tests/snapshots                   # 판정 출력이 바뀌는 변경(규칙·상수·근거 데이터)
  git diff --name-only $(git merge-base origin/staging HEAD) | python3 -I tools/slow_scope.py   # 커밋하지 않은 변경까지 보고 돌릴 slow 묶음의 표지 식을 냄
  ```

## 현재 상태
진행 중인 일(브랜치, 열린 PR, 막힌 것)만 적고, 병합하면 지웁니다(D131 ③).
* AUDESQ AQ9(#1986) 참여 중: 특별한 날의 엔진 값(C51)과 따로 센 값(#1987). 엔진 값 PR(`core/aq9-day-facts`)은 server가 ruleset `2026.12.1`을 받아들여 배포한 뒤에 병합합니다.

## 다음 할 일
1. 새 작업은 `docs/workflow.md` §6대로 `origin/staging`에서 새 브랜치로 시작하고, PR은 기본 브랜치 `staging`으로 냅니다(D141).
2. 남은 요청은 `gh issue list --label to:core`로 봅니다.
   * **회귀 스냅샷 분할(#59, 닫음):** 분할은 #804에서도 하지 않았습니다(2026-11-05 사용자 결정). 하게 되면 값 변경 없는 이동만 담은 단독 PR로 하고, 규칙 변경 PR은 스냅샷 변경을 필드 경로별 개수로 요약합니다.
   * 엔진 배포 workflow(`deploy-engine.yml`)는 server가 맡습니다(D65). core는 이미지(`core/Dockerfile`)와 실행 조건(`README.md` "컨테이너" 절, #79)을 맡고, 바꿀 때는 `to:server` Issue로 알립니다.
3. server가 실제 엔진을 호출하며 발견하는 계약 문제는 `to:core` Issue로 받아 처리합니다. 출력이 달라지는 변경은 `ruleset_version`을, 응답 표면(proto, 메시지 키, 매개변수, 근거 detail 키)이 바뀌는 변경은 `engine_version`을 올립니다(`README.md`의 절차, C45).
4. Phase 2 항목은 지휘 세션과 우선순위를 정한 뒤 별도 spec으로 진행합니다.
