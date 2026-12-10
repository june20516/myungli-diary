## 단위
<!-- root / core / server / app / writing / design -->

## 무엇을 바꿨나

## 관련
Closes #
<!-- 처리한 Issue마다 `Closes #<번호>` 한 줄(병합 때 자동으로 닫힘). 없으면 위 줄을 `처리한 Issue: 없음`으로 바꿉니다. ci-gate가 검사합니다(docs/workflow.md §5.2) -->
- 참고 Issue: #
- 결정: <!-- D·C·S·A·W·V 번호 -->
- 마일스톤: <!-- 예: V0 -->

## 계약
- [ ] 바꾼 계약 없음
- [ ] 계약을 바꿈: <!-- 계약 이름과 버전 -->
- [ ] 이 PR은 **계약만 먼저 병합하는 PR**입니다 (docs/workflow.md §6)
- [ ] 제공 계약을 바꿨으면 `docs/contracts/README.md`의 자기 행 버전·상태도 고침
- [ ] 내 앞 `drift` Issue를 맞췄으면 위 "관련"에 `Closes #<drift Issue>` (docs/workflow.md §6.1)

## 스크린샷·산출물
<!-- artifacts/index.json에 등록한 id, 또는 이미지 -->

## 확인 방법
<!-- 실행한 검사와 결과 -->
- [ ] 조건부로 보이는 것은 켜짐과 꺼짐을 둘 다 검사함 (해당 없으면 지움, docs/workflow.md §3 4번)

## 세션 마무리 체크리스트 (docs/workflow.md §3)
- [ ] `git merge origin/staging`
- [ ] 자기 `CLAUDE.md`의 "현재 상태" 갱신
- [ ] 산출물을 `artifacts/index.json`에 등록
- [ ] 관련 Issue 닫기 (닫는 조건: docs/workflow.md §5.2)
- [ ] 공개 저장소 확인: 가격·수익 수치, 비공개 저장소 경로 링크 없음 (D74)
- [ ] `ci-gate` 통과
