# AUDESQ (automatic develop squad)

사용자가 Objective와 Endstate를 정하면, 지휘와 단위 세션이 사람 손 없이 끝까지 가는 작업 방식입니다(D152, 시험 운영).

**결합 최소:** AUDESQ의 규칙, 감시, Debrief는 모두 이 폴더에만 있습니다. 기존 규칙(`CLAUDE.md`, `docs/workflow.md`, 검사)은 고치지 않았고, `audesq:AQn` 라벨이 붙은 항목에서만 이 문서가 기존 규칙보다 앞섭니다. 걷을 때는 이 폴더와 결정 로그 D152 한 줄만 지웁니다. 한 번에 하나의 Sortie만 돌고, 도는 동안 참여 단위는 그 일만 합니다.

## 1. 용어

아래 이름은 고유 명사입니다. 문서, Issue, PR, 코드, 생각할 때 모두 첫 글자를 대문자로 쓰고 이 표의 뜻으로만 씁니다. 평소 말(준비, 결정, 완료 등)과 섞지 않으려고 흔하지 않은 영어를 골랐습니다. 사용자는 채팅에서 독음으로 쓸 수 있습니다.

| 이름 | 독음 | 뜻 |
| --- | --- | --- |
| **Sortie** | 소티 | AUDESQ 한 회차. 번호 `AQ1`, `AQ2` |
| **Turn** | 턴 | 같은 Objective와 Endstate로 이어서 도는 Sortie의 차례. Turn마다 Sortie 번호와 Ledger가 따로 있습니다(§2.2) |
| **Objective** | 오브젝티브 | 사용자가 주는 목표 |
| **Endstate** | 엔드스테이트 | 도달 조건과 그 확인 방법 |
| **Charter** | 차터 | 시작 전에 합의해 고정하는 묶음: Objective, Endstate, 범위, Loadout, 미리 받은 Palate 답. Ledger 본문에 적고 H-hour 뒤에는 고치지 않습니다 |
| **Loadout** | 로드아웃 | H-hour 전에 끝내는 사람 일(콘솔, 승인, 결제, 비밀 값, 외부 계정) |
| **Scrub** | 스크럽 | 진행 중에 사람만 할 수 있는 일이 꼭 필요해 Sortie를 할 수 없다는 판정 |
| **Muster** | 머스터 | 지휘가 단위 세션에 메시지로 보내는 소집 글(§8). 열린 세션이 없으면 사용자가 세션을 열고 붙여 넣습니다 |
| **Mustered** | 머스터드 | 단위 세션이 Muster를 마치고 기다리는 상태 |
| **H-hour** | 에이치아워 | 시작 시각. 모든 참여 단위가 Mustered라고 답하면 지휘가 표지를 남깁니다 |
| **Frago** | 프래고 | 단위 앞으로 내는 일 Issue(`to:<단위>`, `audesq`, `audesq:AQn` 라벨). 지휘가 H-hour 때나 진행 중에 내고, 단위가 Baton으로도 엽니다 |
| **Baton** | 바톤 | 판단 없이 다른 단위에 이어 할 일을 직접 넘기는 것. 받는 단위의 Frago가 있으면 거기에 코멘트하고, 없으면 그 단위 앞으로 Frago를 새로 엽니다. 판단이 필요하면 Baton이 아니라 Uplink |
| **Ruling** | 룰링 | 진행 중 판단 하나. 번호 `AQ1-WB3`. 결정 로그의 D·C·S 결정과 다릅니다 |
| **Field ruling** | 필드 룰링 | 단위가 자기 범위 안에서 스스로 내린 Ruling |
| **Uplink** | 업링크 | 단위가 지휘에게 판단을 넘기는 Ruling(다른 단위에 걸치거나 기존 결정을 넘을 때) |
| **Command ruling** | 커맨드 룰링 | 지휘가 내린 Ruling. Uplink에 답하거나 지휘가 스스로 내립니다 |
| **Deviation** | 디비에이션 | Ruling이 Charter와 다르게 가는 정도. 종류는 아래 셋 |
| **Concession** | 컨세션 | 조건을 낮춘 Deviation(타협) |
| **Upgrade** | 업그레이드 | 더 낫게 바꾼 Deviation(개선) |
| **Sharpening** | 샤프닝 | Charter가 비워 둔 것을 채운 Deviation(구체화) |
| **Palate** | 팔레트 | 사람의 취향이 걸린 Ruling 표시(화면 문구, 모양) |
| **Stall** | 스톨 | 진척이 멈춰 Sortie를 멈추는 판정(§6). 진척은 결과 사건(PR 열림과 병합, Issue 생성과 닫힘, Ruling, Baton)만이고 커밋과 일반 코멘트는 세지 않습니다 |
| **Sitrep** | 싯렙 | Stall 경계에 걸린 단위에게 지휘가 진행 상황과 이유를 묻는 글, 그리고 그 답(§6) |
| **Ledger** | 레저 | Sortie 하나에 하나인 추적 Issue. Charter와 모든 Ruling이 모입니다 |
| **Landed** | 랜디드 | Endstate를 확인해 Sortie가 끝났다는 판정 |
| **Debrief** | 디브리프 | 끝난 뒤(진행 중에도) 게시하는 결과 페이지(§7) |

## 2. H-hour 전 (지휘와 사용자)

1. 사용자가 Objective를 줍니다. 지휘는 필요한 정보를 파악하고, 모자라면 사용자에게 더 요구합니다.
2. Endstate는 기본이 **staging 반영**까지입니다. prod 배포는 Objective에 적힐 때만 넣습니다.
3. **Loadout:** 지휘는 필요한 사람 일을 모두 뽑습니다.
   * 미리 할 수 있는 것은 H-hour 전에 끝냅니다.
   * 콘솔 작업은 브라우저 조작(Claude in Chrome, 개인용 브라우저)으로 지휘나 단위가 직접 합니다.
   * 진행 중에 사람만 할 수 있는 일이 꼭 필요하면 **Scrub**하고, Objective를 나누는 안을 냅니다.
   * 점검 목록(AQ4에서 처리방침을 Objective에 넣고 사람 확정을 놓침): 법적 문서(초안은 지휘, 확정은 사용자), 스토어 공개 항목과 심사, 콘솔 설정, 사용자가 확정하는 문서, 공지 기간이 있는 변경(시행일), 사용자가 보고 고를 시안. 걸리면 H-hour 전에 받거나 Objective에서 뺍니다.
4. **Palate:** 예상되는 취향 결정은 Endstate를 정할 때 사용자에게 받아 Charter에 적습니다.
5. **참여 단위:** Objective가 바꿀 경로(계약 파일 포함)를 모두 뽑아 `tools/audesq/consumers.sh <경로>...`에 넣습니다. ci-gate와 같은 기준(`tools/drift/units.sh`)으로 그 경로를 고치는 단위(own)와 따라와야 하는 단위(drift)가 나옵니다. 짐작으로 세지 않습니다. drift 단위에는 ci-gate가 drift를 열고, 그 drift는 이 Sortie의 Frago로 편입됩니다(§3.1). 그래서 할 일이 없어 보여도 모두 참여 단위에 넣습니다.
   * Charter에 `## 바꿀 경로와 받는 단위` 표(경로, own 단위, drift 단위, 받는 순서)를 둡니다. 받는 단위가 이어지는 순서도 적습니다(예: IA 글 자리 추가는 IA 병합 → writing 슬롯 틀과 design 문서 → app `ia.g.dart` 재생성, AQ3-R1, R2, R5).
   * Charter의 `## 참여 단위` 다음 줄에 단위 이름을 적습니다. `stall-watch.sh`가 이 줄을 읽습니다.
   * design이 토큰이나 컴포넌트 계약을 바꿀 수 있는 Objective(새 움직임, 새 색, 새 변형)면 그 계약의 drift 단위(web 등)도 뽑아 넣을지 정합니다(AQ4에서 토큰 추가가 비참여 web에 drift를 엶).
6. 지휘가 Ledger를 만들고(라벨 `audesq`, `audesq:ledger`, `audesq:AQn`, 본문은 Charter), 참여 단위마다 Muster를 메시지로 보냅니다(§8). 세션이 없는 단위는 사용자에게 열어 달라고 합니다.
7. 모든 참여 단위가 Mustered라고 답하면 지휘가 Ledger에 H-hour 표지(§5)를 남기고 단위별 첫 Frago를 엽니다.
   * H-hour 전에는 지휘 PR(결정, IA, 계약)을 병합하기 전에, 그 경로를 받는 단위의 열린 PR이 있는지 봅니다. 있으면 그 PR을 먼저 끝냅니다. 지휘 PR을 먼저 넣으면 열린 단위 PR이 drift로 실패해 다시 작업합니다(AQ4 #1661).

### 2.1 진행 중에 단위 더하기

참여 단위가 아닌 단위 앞으로 Frago가 생기면(편입된 drift 등, `stall-watch.sh`가 "맡을 세션 없음"으로 알림) 아래 순서로 합니다. AQ3에서 design drift를 범위 밖으로 뺐다가 편입 규칙과 어긋나 되돌린 일에서 나온 순서입니다.

1. 그 단위 세션에 **Muster를 먼저** 보내고(§8), 더하는 이유를 사용자에게 한 줄로 알립니다. 범위 밖으로 빼는 것은 편입 규칙(§3.1)과 어긋나므로 사용자가 고를 때만 합니다.
2. Command ruling을 남기고 `참여 단위: <전체 목록>` 줄을 둡니다(§5). `stall-watch.sh`는 이 줄을 Charter보다 앞서 읽습니다.
3. 그 단위가 Mustered라고 답하면, 이미 열린 그 단위의 Frago에 시작 신호 코멘트를 남깁니다. `unit-watch.sh`는 처음 띄울 때 지금 상태를 알리지 않고 저장만 하므로, 코멘트가 있어야 새 변화로 알아챕니다.

### 2.2 Turn

사용자가 Turn 수를 정하면, Sortie가 Landed된 뒤 같은 목표의 다음 Sortie를 사용자에게 묻지 않고 이어서 돌립니다. 앞 Turn의 결과를 처음부터 다시 만들지 않고 그 위에서 낫게 합니다. **Turn은 일을 나눈 단계가 아닙니다.** Turn마다 Objective 전체를 끝내고 Endstate를 모두 확인합니다. "이번 Turn은 리서치, 다음 Turn은 구조"처럼 나누거나 할 일을 다음 Turn으로 미루지 않습니다.

1. **번호:** Turn마다 새 Sortie 번호와 Ledger를 씁니다(예: AQ8이 1번째, AQ9가 2번째). Ledger 제목에 `Turn 2/3`처럼 적고, 본문에 앞 Turn의 Ledger를 링크합니다.
2. **그대로인 것:** Objective, Endstate, 범위, 사용자가 이미 정한 것. 앞 Ledger에서 그대로 옮깁니다. Endstate는 Turn마다 처음부터 다시 확인합니다.
3. **달라지는 것:** Charter의 `## 이번 Turn에서 고칠 것`. 지휘가 Landed 뒤에 **Turn 점검**으로 뽑습니다. 결과물만 받고 경과를 모르는 새 subagent 여럿이 서로 다른 자리(처음 보는 사용자, 그 분야를 아는 사람, 심사하는 쪽 등)에서 실제로 써 보고, 고칠 것을 심한 순서로 냅니다. 지휘는 재현한 것만 넣고, 버린 것은 이유와 함께 Ledger에 남깁니다.
   * **글이 결과물에 들어가면 글을 가장 무겁게 봅니다.** 서로 많이 다른 가상 인물 여럿의 결과를 통째로 읽습니다. 경과를 모르는 새 subagent 둘 이상과 지휘가 따로 읽고, 걸리는 문장을 그대로 옮겨 짚습니다. 점수로 갈음하지 않습니다. 둘 이상이 짚은 문장은 고치고, 짚인 문장과 고친 문장을 Debrief에 나란히 둡니다. 마지막 읽기는 조립본이 아니라 시험 환경에서 받은 결과물(내려받는 파일이 있으면 그 파일)로 합니다. 화면과 파일이 보이는 양이 다르면 글의 조건은 더 많이 보이는 쪽에 맞춥니다.
   * 되풀이나 쏠림은 표본 몇 명이 아니라 나올 수 있는 결과 전체에서 뽑은 큰 모집단으로 잽니다. 잰 비율은 어디를 고칠지 찾는 데만 쓰고, 글의 합격 기준으로 정하지 않습니다. 합격은 읽어서 판단합니다.
   * 확인할 가상 인물은 결과를 가르는 갈래(예: 용신 다섯)마다 한 명 이상 두고, 입력이 빠진 사람과 나이의 양 끝을 넣습니다.
4. **앞 Turn의 Ruling:** 더 나은 근거가 있으면 뒤집을 수 있습니다. Ruling의 원인에 앞 Ruling 번호를 적습니다. 사용자가 정한 것은 뒤집지 않습니다.
5. **사이:** 지휘는 앞 Ledger에 Landed를 남기고 Debrief를 만들고 사용자에게 결과를 알린 뒤, 답을 기다리지 않고 다음 Turn의 Muster를 보냅니다. 사용자가 그 사이 말한 것은 다음 Turn의 Charter에 넣습니다.
6. **멈춤:** Stall이면 다음 Turn으로 넘어가지 않습니다. 고칠 것이 없으면 남은 Turn을 돌리지 않고 이유를 보고합니다.
7. **마지막 Turn:** Debrief에서 사용자가 정할 것을 결과 화면의 순서대로 짚습니다.

## 3. 역할

* **시험용 브라우저(모든 세션):** 로컬 시험은 바깥 요청을 막고 돌립니다(Chromium은 `--host-resolver-rules=MAP * ^NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1`). 새 브라우저가 자꾸 바깥에 요청하면 사용자의 방화벽에서 공격과 구분되지 않습니다. staging은 지휘만 브라우저 하나로 열고, 열기 직전에 주소와 이유를 사용자에게 알립니다. 단위가 staging 화면을 봐야 하면 지휘에게 부탁합니다.

### 3.1 지휘
* 감시: `tools/repo-watch/watch.sh <상태 폴더>`와 함께 `tools/audesq/stall-watch.sh AQn <상태 폴더>`를 Monitor로 띄웁니다(만료마다 다시).
* drift 편입: 계약을 바꾼 AQ PR 때문에 ci-gate가 자동으로 연 drift Issue는 `stall-watch.sh`가 `audesq`, `audesq:AQn` 라벨과 머리 줄을 붙여 Frago로 편입합니다(원인 PR에서 정해지는 자동 Baton). 맞춘 PR은 drift 규칙대로 `Closes`가 아니라 `참고 #<drift>`를 적고, drift는 자동으로 닫힙니다. 같은 일을 맡은 Frago를 지휘가 따로 냈으면 그 Frago는 `Closes`, drift는 `참고`로 같은 PR에 적습니다.
* Frago: 단위별 일을 `to:<단위>`, `kind:request`, `audesq`, `audesq:AQn` 라벨 Issue로 냅니다. H-hour 때 한 번에 정하지 않아도 되고, 진행 중 새 일이 생기면 그때 냅니다. 다른 단위가 이어 받을 것(후보, 원고, 계약 변경 등)이 있는 Frago에는 받는 곳(받는 단위의 Frago 번호, 없으면 "Baton으로 새 Frago")을 적습니다.
* Baton 확인: 코멘트 감시로 모든 Frago를 보고, Baton이 Charter 범위를 넘거나 판단이 섞였으면 Command ruling으로 바로잡습니다.
* Uplink 답: `stall-watch.sh`가 답 없는 Uplink(10분)를 알리면, 하던 곁일보다 먼저 Command ruling으로 답합니다. 답은 `답하는 Uplink` 칸에 번호를 적어야 답한 것으로 셉니다.
* Command ruling: Uplink, 둘 이상 단위에 걸친 판단, 기존 결정(D·C·S·A·W·V)을 넘는 판단을 내리고 Ruling으로 남깁니다. 기존 결정을 바꾸면 결정 로그에도 반영합니다.
* 사용자에게 묻지 않음: H-hour 뒤에 생긴 문제(병합 순서 꼬임, 범위 조정)는 사용자에게 묻지 않고 Command ruling으로 정합니다(AQ4에서 두 번 물어 실패). 예외는 사용자가 먼저 묻거나 지시할 때와 §2.1(범위 밖으로 빼기)입니다. 사용자가 진행 중에 취향을 더하면 Command ruling(Deviation Upgrade, Palate 예)으로 남깁니다.
* 시안을 보여도 멈추지 않음: 모습이나 문구를 사용자께 보일 때는 지휘가 추천안을 Command ruling으로 먼저 정해 단위에 넘기고, 시안과 함께 "이 안으로 진행 중이고, 다른 안을 고르시면 바꾼다"고 알립니다. 바뀔 수 있는 부분은 나누어 만들게 합니다. 단위의 일이 사용자의 답을 기다리게 되면 그 자리에서 추천안으로 정합니다. 예외는 사용자가 멈추라고 했을 때와, 사용자만 할 수 있는 일(콘솔, 결제, 약관 동의, 밖으로 나가는 게시)입니다. 이때는 그 대기를 Ledger에 적고 끝나면 `<!-- audesq-hold -->`(§5)를 남깁니다.
* Sitrep: `stall-watch.sh`가 Stall 경계를 알리면 §6대로 Sitrep을 보내고 판단합니다.
* 병합: `audesq:AQn` 라벨이 붙은 단위 PR은 지휘가 검토하고 병합합니다(D100 ②의 예외). 검토에서 확인하지 못한 항목이 남으면 병합하지 않습니다. 화면 이동이나 입력을 바꾸는 수정은 지휘가 요청한 것이라도 그 흐름을 기기에서 다시 돌린 기록을 보고 병합합니다.
  * 새 글 자리를 넣는 IA PR과 그 원고 PR은 잇달아 병합합니다. 사이에 다른 PR을 넣지 않습니다.
  * 견본이나 계약을 바꾸는 PR과 그것에 기대는 시험을 더하는 PR이 함께 열려 있으면, 둘을 합친 상태에서 시험을 돌린 뒤 병합합니다.
  * 병합해도 되는지는 PR의 검사와 리뷰로 판단합니다. drift Issue는 그 계약으로 돌린 시험이 실패할 때만 열리므로, 열리지 않은 것을 받는 단위가 맞춘 증거로 쓰지 않습니다.
* 배포 확인: 화면이나 응답을 바꾼 PR이 staging에 배포되면 다음 화면 PR을 병합하기 전에 지휘가 staging에서 처음부터 끝까지 한 번 지나갑니다. 결과를 만든 뒤 첫 화면과 목록으로 돌아오는 것, 새로 고침, 지우기까지 봅니다.
* 확인용 빌드: 시험 도구를 다른 세션의 worktree에서 빌려 쓰면 `node_modules`를 링크로만 읽고, 그 안에서 패키지 관리자(`pnpm` 등)를 부르지 않습니다. 화면을 볼 때는 최신 staging으로 다시 빌드해 새로 찍습니다.
* 끝: Charter의 "이번 Turn에서 고칠 것"을 한 줄씩 결과와 대조하고, Endstate를 확인 방법대로 확인해 Landed를 남기고(Sortie PR 병합 커밋의 staging workflow가 모두 성공했는지도 봄, 실패가 남으면 원인을 Landed에 적음), Debrief를 게시하고, Ledger를 닫습니다.
  * 시험 결과는 돌린 묶음 수와 전체 묶음 수를 함께 적습니다. 둘이 같을 때만 "전체 통과"라고 씁니다.
  * 결과 보기와 비교 페이지는 작업 과정을 모르는 사람이 읽고 바로 알 말로 씁니다. 차이마다 결과물이 실제로 다른 것인지, 찍은 조건만 다른 것인지를 먼저 적습니다. 찍은 조건만 다르면 조건을 맞춰 다시 찍습니다.
  * 사용자에게 결과를 보고할 때 레슨런을 함께 적고, 규칙이 될 것은 이 문서에 지침으로 넣습니다.
  * 이어지는 일은 받는 단위가 Issue에 시작을 남긴 것을 확인한 뒤 사용자에게 진행 중이라고 알립니다.

### 3.2 단위 세션
* Muster대로 이 문서와 Ledger를 읽고, `tools/audesq/unit-watch.sh <단위> AQn`을 Monitor로 띄웁니다(만료마다 다시). 맥락이 요약되면 §9 순서로 되살립니다.
* 로컬 확인은 CI(기기 E2E는 Test Lab, D155)와 같은 조합(API 레벨, iOS 버전, 에뮬레이터 빌드 등)으로 하고, 보고와 체크 목록에 그 조합을 적습니다. 다른 조합에서의 통과로 CI 통과를 대신하지 않습니다(AQ3에서 로컬 API 36 통과를 "API 33+"로 적었고 CI API 34는 실패).
* 로컬 확인의 통과는 명령의 종료 코드로 판단합니다. 출력을 `| tail`이나 `| grep`으로 줄이면 `set -o pipefail`을 켜거나 종료 코드를 따로 봅니다(AQ4에서 `| tail -2`가 실패를 가려 CI 실패 3회). 기계 부하로 시간 초과가 나면 변경 탓으로 단정하지 않고 그 파일만 다시 돌려 가립니다.
* 자기 Frago를 처리하고 PR을 올립니다. 진행 보고와 체크 목록은 자기 Frago에만 둡니다. PR에는 `audesq`, `audesq:AQn` 라벨과 머리 줄(§4)을 붙입니다. 병합은 지휘가 합니다.
* 자기 단위 안에서 끝나는 판단은 **Field ruling**으로 직접 내리고 Ledger에 남깁니다.
* 다른 단위가 이어 할 일은 **Baton**으로 넘깁니다. 할 일이 이미 정해져 있고 판단이 필요 없을 때만입니다(예: 계약을 바꿨으니 server 재생성, 원고가 병합됐으니 페이지 반영). 받는 단위의 Frago가 있으면 거기에 첫 줄 `<!-- audesq-baton -->`(§5, 진척으로 셈)를 둔 코멘트(무엇을, 어디서: PR이나 코멘트 링크)를 남기고, 없으면 그 단위 앞으로 `to:<받는 단위>`, `from:<자기 단위>`, `kind:request`, `audesq`, `audesq:AQn` 라벨과 머리 줄(§4)을 붙인 Frago를 엽니다. Ledger에는 남기지 않습니다. 받은 단위는 Baton의 할 일을 자기 체크 목록에 줄로 옮깁니다.
* 시험의 가짜 응답은 계약 파일의 schema로 검사합니다. 손으로 만든 모양이 계약과 다르면 시험은 통과하고 실제 화면은 깨집니다.
* 지휘가 자기 Frago에 Sitrep을 보내면 30분 안에 같은 Frago에 답합니다(§5, §6). 긴 명령을 돌리는 중이면 끝나기를 기다리지 않고 먼저 답합니다.
* 누가, 어떤 순서로, 어디까지 할지 판단이 필요하거나(병합 순서 충돌, 범위 밖), 다른 단위에 걸치는 판단이거나, 기존 결정을 넘는 판단은 **Uplink**로 남기고 Command ruling을 따릅니다. 기다리는 동안 막히지 않은 다른 일을 합니다.

## 4. 표시

* 라벨: `audesq`(모든 Sortie 항목), `audesq:AQn`(그 Sortie), `audesq:ledger`(Ledger).
* Issue와 PR 본문 첫 줄:
  ```
  > **AUDESQ AQn** Sortie 항목입니다. Ledger #<번호>
  ```
* PR 본문의 처리한 Issue 표기(`Closes`, `참고`, `처리한 Issue: 없음`)는 평소와 같습니다.

## 5. Ledger 코멘트 형식

Debrief가 읽으므로 표지와 칸 이름을 그대로 씁니다.

**H-hour와 Landed 표지:** 코멘트 첫 줄에 `<!-- audesq-h-hour -->` 또는 `<!-- audesq-landed -->`. 코멘트 시각이 그 시각입니다. Landed에는 맨 앞에 `## 결과 보기`(사용자가 결과를 직접 열어 볼 주소 표: 새로 생긴 화면, 결과 예시, 비교용 기존 화면, API와, 무엇을 보면 되는지 확인 방법 목록)를 두고, 이어서 Endstate 확인 결과를 적습니다. Debrief는 이 절을 첫 화면 바로 아래에 보입니다.

**Ruling:** 코멘트 하나가 Ruling 하나입니다.

```
<!-- audesq-ruling -->
번호: AQn-<단위 약자><차례>      예: AQ1-WB3 (root R, core C, server S, app A, web WB, writing WR, design DS)
누가: <단위 또는 root>
종류: Field ruling | Uplink | Command ruling
답하는 Uplink: <Uplink 번호, 그에 답하는 Command ruling일 때만>
참여 단위: <단위를 쉼표로, 진행 중에 단위를 더하거나 빼는 Command ruling일 때만(§2.1)>
Deviation: 없음 | Concession | Upgrade | Sharpening
Palate: 예 | 아니오
원인: <앞선 Ruling 번호, Issue, PR 번호를 쉼표로. 없으면 없음>
무엇: <한두 문장>
근거: <왜. 웹 리서치면 출처 링크>
관련: <PR, Issue 번호>
```

* **Deviation:** Charter를 건드리지 않으면 없음.
* **Palate:** 예이면 기존 결정, IA, 정체성 기준(`docs/identity/`), 기존 화면을 최대한 따르고, 참고할 것이 없으면 웹 리서치(한국 시장, 명리와 운세와 일기 앱 분야, AI slop 금지, slop 판별에도 웹 사례를 씀) 결과를 근거에 적습니다. Palate만 따로 모아 보고하지 않고 흐름 안에서 표시만 합니다.

**그 밖의 표지:** 코멘트 **첫 줄**에 둡니다. 본문 중간의 표지 글자는 `stall-watch.sh`가 세지 않습니다.

| 표지 | 누가, 어디에 | 뜻 |
| --- | --- | --- |
| `<!-- audesq-baton -->` | 넘기는 단위, 받는 단위의 Frago | Baton(결과 사건) |
| `<!-- audesq-sitrep -->` | 지휘, 진척 없는 단위의 Frago | Sitrep 물음(지금 하는 일, 끝난 것과 남은 것, 막힌 것과 시도한 것, PR을 열 예상 시각) |
| `<!-- audesq-sitrep-reply -->` | 그 단위, 같은 Frago | Sitrep 답 |
| `<!-- audesq-grace -->` | 지휘, Ledger | Sitrep 답에 수긍해 유예를 줌(근거 한 줄) |
| `<!-- audesq-hold -->` | 지휘, Ledger | 사람 대기나 외부 중단이 끝남(대기 시작과 끝 시각, 결과 사건으로 셈) |

## 6. 감시와 Stall

* 지휘: `tools/repo-watch/watch.sh`(1분)와 `tools/audesq/stall-watch.sh AQn <상태 폴더>`(5분마다 Stall 판정, drift 편입, 참여 단위가 아닌 단위 앞 Frago, 10분 넘게 답 없는 Uplink, Sortie PR 병합 커밋에서 실패한 staging workflow(ci-gate 밖 단위 workflow 포함). 알릴 것마다 한 줄. 판정 함수 시험은 `tools/audesq/test_stall_watch.sh`).
* **Stall 판정**(사용자 결정, AQ4): 헛수고 중에도 커밋과 코멘트는 생기므로 결과 사건만 진척으로 셉니다(§1). 대신 경계에 걸리면 바로 멈추지 않고 묻습니다.
  1. 마지막 결과 사건 뒤 **2시간**이면 경계입니다. `stall-watch.sh`가 "Stall 경계"를 알리면, 지휘가 진척 없는 단위의 Frago에 Sitrep(§5 표지)을 보냅니다.
  2. **30분** 안에 답이 없으면 Stall입니다. 지휘는 원인을 정리해 사용자에게 보고하고 Sortie를 멈춥니다.
  3. 답이 오면 지휘가 판단합니다. 헛수고가 아니라고 수긍하면 Ledger에 `<!-- audesq-grace -->`로 유예를 줍니다. 유예 중 경계는 **1시간**이고 다음 결과 사건에서 끝납니다. 수긍하지 않으면 Stall입니다.
  4. 유예 중 경계에 다시 걸리면 한 번 더 Sitrep을 보냅니다. 이때는 앞 답에 없던 새 사실이 있을 때만 수긍합니다.
  5. 사람 대기(사용자만 할 수 있는 일)와 외부 중단은 경계에서 뺍니다. 대기가 끝나면 지휘가 Ledger에 `<!-- audesq-hold -->`를 남겨 결과 사건으로 셉니다.
* 단위: `tools/audesq/unit-watch.sh <단위> AQn`(3분, 띄울 때마다 되살리기 안내). 자기 Frago(Baton으로 온 코멘트와 새 Frago 포함), 자기 PR의 검사와 리뷰, Ledger의 새 코멘트만 알립니다.
* 모든 세션이 `gh` 토큰 하나의 한도를 나눠 씁니다. 간격을 줄이지 않습니다.

## 7. 진행 페이지와 Debrief

**진행 페이지**(`progress/README.md`)는 도는 동안 사용자가 보는 상황판입니다. H-hour와 Landed 때, 그 사이에는 다른 일을 미루지 않는 만큼만 갱신합니다.

**Debrief**는 끝난 뒤의 결과입니다. `report/`가 Ledger와 GitHub 기록을 모아 비공개 아티팩트로 게시합니다(`report/README.md`). 진행 중에도 다시 게시할 수 있습니다. 담는 것:

1. 결과 보기: 결과를 직접 열어 볼 주소와 확인 방법(Landed 코멘트, 첫 화면 바로 아래)
2. Charter와 Endstate 확인 방법
3. Deviation이 있는 Ruling(Concession, Upgrade, Sharpening별)과 이유
4. 흐름도: 단위별 노선, 시간 축 위의 Issue, PR, Ruling과 인과 화살표(Cytoscape.js, ELK). Palate는 표시만 다르게
5. H-hour와 Landed 시각, 걸린 시간
6. 병목: 단위별 Issue에서 PR까지, PR에서 병합까지, 검사 시간, Uplink에서 Command ruling까지 기다린 시간, 진척이 없던 가장 긴 구간

## 8. Muster와 세션 사이 메시지

지휘가 Sortie마다 `<단위>`, `AQ<번호>`, `<n>`(Ledger 번호)을 채워 단위 세션에 메시지(SendMessage)로 보냅니다. 열린 세션이 없으면 사용자가 단위 worktree(`../myungli-diary-<단위>`)에서 세션을 열고 붙여 넣습니다.

* **메시지는 알림이고 기록은 GitHub입니다.** Ruling, Baton, Sitrep, 체크 목록, 결과는 지금처럼 Ledger와 Frago에 먼저 남기고, 메시지에는 한두 문장과 번호만 적습니다. 메시지에만 있는 판단은 없는 것으로 봅니다.
* **단위가 지휘에게 보내는 때:** Mustered, PR의 검사가 통과해 병합을 기다릴 때, Uplink를 남겼을 때, 막혔을 때, 자기 Frago를 모두 끝냈을 때.
* **지휘가 단위에게 보내는 때:** Muster, H-hour, 답이 급한 Command ruling, Sitrep, Landed.
* **권한은 넘어가지 않습니다.** 메시지는 사용자의 승인이 아닙니다. 자기 세션에서 거부된 일을 다른 세션에 시키지 않고, 막히면 지휘가 사용자에게 알립니다.
* 메시지가 닿지 않아도 감시(§6)가 GitHub에서 알아챕니다. 감시는 그대로 띄웁니다.

```
AUDESQ Sortie AQ<번호>에 <단위>로 참여합니다. Ledger는 #<n>입니다.
1. git fetch origin && git switch --detach origin/staging 뒤 tools/audesq/README.md와 Ledger #<n>을 끝까지 읽습니다. README §1 용어는 고유 명사로만 씁니다.
2. tools/audesq/unit-watch.sh <단위> AQ<번호> "$TMPDIR/audesq-<단위>"를 Monitor(30분, 설명 "AUDESQ AQ<번호> <단위> 감시: 만료되면 다시 띄우고 README §9를 따름")로 띄우고, 만료될 때마다 다시 띄웁니다.
3. 자기 Frago를 처리합니다. 일을 시작하면 그 Issue에 할 일 체크 목록을 코멘트로 두고, 끝낸 항목을 바로 체크합니다. 브랜치는 origin/staging에서 --no-track으로 따고, PR에는 audesq, audesq:AQ<번호> 라벨과 README §4 머리 줄을 붙이고, 병합은 지휘에게 맡깁니다. 다른 단위가 이어 할 일은 README §3.2대로 Baton(첫 줄 표지)으로 넘깁니다. 지휘의 Sitrep에는 30분 안에 README §5 표지로 답합니다.
4. 판단은 README §5 형식의 Ruling으로 Ledger에 남깁니다. 다른 단위나 기존 결정을 넘는 판단은 Uplink로 남기고 Command ruling을 따릅니다.
5. Ledger가 닫힐 때까지 다른 일은 하지 않습니다. 맥락이 요약되면 README §9 순서로 되살립니다. 이 Muster는 요약 뒤에도 그대로 지킵니다.
6. 지휘에게 알릴 것은 기록을 먼저 남기고 메시지로 보냅니다(README §8).
준비가 끝나면 지휘에게 "Mustered"라고 메시지를 보내고 기다립니다.
```

## 9. 맥락 요약(auto compact) 뒤 되살리기

Sortie 중 세션 맥락이 요약돼도 Sortie는 그대로 갑니다. 상태는 대화가 아니라 GitHub에 있으므로, 요약 뒤에는 기억 대신 아래를 다시 읽고 이어 갑니다.

1. 이 README(특히 §1 용어, §5 형식).
2. Ledger: Charter와 모든 Ruling. 자기에게 온 Command ruling이 있는지.
3. 자기 Frago(`gh issue list --label audesq:AQ<번호> --label to:<단위> --state all`)와 그 체크 목록 코멘트: 어디까지 했는지.
4. 자기 PR(`gh pr list --label audesq:AQ<번호> --state all`)의 검사와 리뷰.
5. 감시가 떠 있는지 보고, 없으면 §8의 2번대로 다시 띄웁니다.

* 단위 감시는 띄울 때마다(약 30분마다) 되살리기 안내 줄을 내므로, 요약으로 Sortie 참여 사실을 잃어도 그 줄에서 다시 시작할 수 있습니다.
* 지휘도 같습니다: Ledger, 열린 Frago와 PR, `stall-watch.sh`를 다시 확인합니다.
