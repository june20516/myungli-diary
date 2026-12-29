# 해와 달의 풀이 spec (#1903)

* 상태: 승인(사용자, 2026-12-29)
* 근거 결정: D164, D13, D27, D121, #1903. 준비 메모 `docs/specs/2026-12-29-new-year-report-2027-design.md` 설계 3, 5
* 표시: **[원전]** 원문이 직접 말함, **[해석]** 원문을 넓히거나 빈칸을 채운 명리일기 기준(앱 근거에 드러내지 않음, D121)

## 1. 목표
어느 해든 넣으면 그 해와 열두 달이 내 사주와 어떻게 만나는지를 날의 풀이만큼 자세히 냅니다. 월간 달력의 날에는 이미 계산하던 사실을 더합니다.

* **안 하는 것:** 문장, 상품의 말(엔진 코드와 계약 어디에도), 길흉 점수, 해와 달의 신살, 대운과 해의 합충(원전에는 있으나 요청 밖), 대운이 바뀌는 날짜
* **실패로 보는 것:** 기존 호출의 값이 하나라도 바뀌는 것, 계약을 낸 뒤 구현하면서 계약을 고치는 것

## 2. 접근 방식
| 방법 | 맞바꾸는 것 |
| --- | --- |
| **새 호출 `GetYearLuck` 하나** (선택) | 해, 열두 달, 겹침을 한 번에 계산해 서로 어긋나지 않음. 기존 응답은 그대로 |
| `GetChart`의 `seun`에 더하기 | 나의 사주를 열 때마다 10년 x 12달을 계산하고 응답이 커짐 |
| 해와 달을 두 호출로 나누기 | 겹침과 현재 대운을 양쪽에서 다시 계산하고, server가 열세 번 부름 |

날의 사실은 이미 계산하고 버리던 값이라 `MonthDay`에 필드로 더합니다.

## 3. 해와 달의 범위
* 월건은 지금 날의 월건과 같은 **정오 기준**(`_lunar_at_noon`)입니다. 달은 정오의 월건이 바뀐 날부터 다음에 바뀌기 전날까지입니다.
* 해 Y는 Y년 寅월 첫날부터 Y+1년 寅월 전날까지이고, 달은 寅월부터 丑월까지 늘 열둘입니다. 2027년은 2027-02-04 ~ 2028-02-04, 丁未월은 07-08부터입니다.
* 끝일은 그날을 포함합니다.
* 시작일이나 끝일이 지원 범위 밖이면 `OUT_OF_RANGE`입니다(되는 해는 1900 ~ 2098).
* 날의 월건이 현재 시간대를 쓰지 않으므로 요청에도 시간대를 받지 않습니다.

## 4. 해와 달마다 내는 값
해와 달이 같은 메시지 `LuckReading`을 씁니다.

| 값 | 규칙 |
| --- | --- |
| 간지 | 연주, 월건 |
| 천간 십성, 지지 십성 | 지지는 정기 기준(대운 표와 같음) |
| 12운성 | 일간이 그 지지에서 놓인 단계 |
| 천간과 지지의 용신 역할 | 용신, 희신, 기신, 그 밖(개인 해석과 같은 `element_role`) |
| 원국과의 관계 | 데일리의 `Relation`과 같은 모양(종류, 자리, 무효로 만든 관계). 풀린 충도 표시해서 냄. 데일리처럼 문장 키와 근거는 없음 |
| 십성 묶음 다섯의 상태 | 5절 |

달에는 시작일, 끝일, 달의 흐름(6절)이 더 있습니다.

## 5. 십성 묶음이 힘을 받는 수준
**① 왕상휴수사 [원전]** 『三命通會』 卷二 「論五行旺相休囚死」. 때를 맡은 오행에서 본 묶음 오행의 자리입니다.

| 자리 | 묶음 오행이 | 방향 [해석] |
| --- | --- | --- |
| 旺 | 때의 오행과 같음 | 받음 |
| 相 | 때의 오행이 생함 | 받음 |
| 休 | 때의 오행을 생함("休然無事") | 보통 |
| 囚 | 때의 오행을 극함 | 눌림 |
| 死 | 때의 오행에게 극을 당함 | 눌림 |

**② 천간과 지지를 함께 봄 [원전]** 『滴天髓』 「歲運論」 "太歲…故重天干，未嘗無地支". 방향이 같으면 그 방향, 한쪽이 보통이면 다른 쪽, **서로 반대면 보통 [해석]**입니다. 달도 같은 방법으로 봅니다 [해석]. 辰戌丑未는 土입니다(『協紀辨方書』 卷三十三 "四墓於四季之下各旺一十八日").

**③ 원국에 있는지 [원전]** 『三命通會』 「論大運」 "更看四柱…原有原無…原有財，行財運發財". 결과가 받음인데 원국에 그 묶음이 없으면 보통으로 내립니다. 개수는 지금 쓰는 `natal_group_count`(일간을 뺀 천간과 지지 정기)입니다.
* **예외:** 해의 천간이 바로 그 묶음이면 원국에 없어도 받음입니다. 「總論嵗運」 "當生天元或支中原無官星…運遇天元官星，亦可發福" [원전]. 달은 월지가 바로 그 묶음일 때입니다(월령을 무겁게 봄) [해석].

수준은 "힘"만 말하고 반가운지는 말하지 않습니다. 반가움은 묶음 오행의 용신 역할로 따로 냅니다.

응답에는 수준과 함께 천간에서 본 자리, 지지에서 본 자리(각각 旺相休囚死), 원국 개수, 역할을 냅니다. 받는 쪽은 이것으로 이유를 나눌 수 있습니다.

**잰 값(1960~2007년생 1만 명, 2027년):** 받음 38%, 보통 22%, 눌림 40%. 다섯 묶음의 답 조합은 10가지, 가장 흔한 조합이 19%. 달은 받음 33%, 보통 31%, 눌림 37%입니다.

## 6. 달의 흐름
월건 천간과 지지의 용신 역할로 봅니다. 『滴天髓』 「歲運論」 "日主喜金則吉，日主喜木則不吉" [원전: 반기는 기운이면 길함], 셋으로 나누는 법은 [해석].

* 용신과 희신은 좋음, 기신은 조심, 그 밖은 보통
* 둘이 같으면 그대로, 하나가 보통이면 다른 쪽, 서로 반대면 보통
* 충, 형, 원국 관계는 넣지 않습니다. 4절의 관계로 따로 냅니다.

**잰 값:** 좋음 41%, 보통 38%, 조심 21%. 누구나 좋은 달 4~6번, 조심할 달 2~3번입니다.

이름은 `LuckFlow`이고 날의 길흉 수준(`LuckLevel`)과 다른 enum입니다. 날의 등급과 섞이지 않게 하기 위해서입니다.

## 7. 겹침
* **대상:** 대운과 해, 대운과 달, 해와 달
* **종류:** 간지가 같음, 천간만 같음, 지지만 같음. 겹치지 않으면 비웁니다.
* **현재 대운:** 지금 기준 그대로, 대운이 시작하는 양력 연도가 그해면 새 대운입니다. 열두 달 모두 해 Y의 대운을 씁니다(1월과 2월 초도 같음). 첫 대운 전이거나 마지막 대운에서 10년이 지났으면 대운이 없고 겹침도 비웁니다.
* **응답:** 현재 대운을 `LuckPeriod`로 함께 내서 server가 "올해 바뀜"을 `start_year`로 알 수 있습니다.
* **원전:** 간지가 같은 것은 『三命通會』 「論太嵗」 "甲子流年又是甲子運謂之嵗運并臨…財官印綬亦吉" [원전]. 나머지는 [해석]. 원문이 양인과 칠살의 흉을 함께 말하므로 엔진은 길흉을 붙이지 않습니다.

## 8. 날의 사실 (`MonthDay`에 더함)
* `month_pillar`: 그날의 월건(정오 기준, 7절까지의 달과 같은 값)
* `relations`: 데일리의 `relations`와 같은 값
* `shinsal`: 그날 드는 신살(오늘 신살 9종, `activated`). 양인도 듭니다. 태그에는 양인이 없으므로 태그 목록과 다릅니다.

점수, 등급, 성격, 대표 태그는 바뀌지 않습니다.

## 9. 계약
```proto
rpc GetYearLuck(YearLuckRequest) returns (YearLuckResponse);

message YearLuckRequest { BirthInfo birth = 1; int32 year = 2; }   // 둘 다 필수. 성별 필요(대운)

message YearLuckResponse {
  int32 year = 1;
  LocalDate start = 2;            // 포함
  LocalDate end = 3;              // 포함
  LuckReading reading = 4;
  LuckPeriod daeun = 5;           // 현재 대운. 없으면 비어 있음
  LuckOverlap daeun_overlap = 6;  // 대운과 해. 없으면 비어 있음
  repeated MonthLuck months = 7;  // 寅월부터 12개
  ResponseMeta meta = 8;
}

message MonthLuck {
  LocalDate start = 1; LocalDate end = 2;
  LuckReading reading = 3;
  LuckFlow flow = 4; Judgment flow_judgment = 5;
  LuckOverlap daeun_overlap = 6;  // 대운과 달
  LuckOverlap year_overlap = 7;   // 해와 달
}

message LuckReading {
  Pillar pillar = 1;
  LuckTenGod stem = 2; LuckTenGod branch = 3;
  TwelveStage twelve_stage = 4; Judgment twelve_stage_judgment = 5;
  repeated Relation relations = 6;
  repeated LuckGroupState groups = 7;  // 비겁, 식상, 재성, 관성, 인성 순서로 늘 5개
}

message LuckTenGod { TenGod ten_god = 1; YongsinRole role = 2; Judgment judgment = 3; }

message LuckGroupState {
  TenGodGroup group = 1; GroupLevel level = 2;
  SeasonalState stem_state = 3; SeasonalState branch_state = 4;
  int32 natal_count = 5; YongsinRole role = 6; Judgment judgment = 7;
}

message LuckOverlap { OverlapKind kind = 1; Judgment judgment = 2; }
```

새 enum: `YongsinRole`(YONGSIN, HUISIN, GISIN, NEUTRAL), `GroupLevel`(SUPPORTED, NEUTRAL, SUPPRESSED), `SeasonalState`(WANG, SANG, HYU, SU, SA), `LuckFlow`(GOOD, NEUTRAL, CAUTION), `OverlapKind`(PILLAR, STEM, BRANCH).

### 메시지 키 43개
| 키 | 개수 | 매개변수 |
| --- | --- | --- |
| `luck.ten_god.<십성>` | 10 | `period`, `part`, `element`, `role` |
| `luck.twelve_stage.<단계>` | 12 | `period`, `element`, `role` |
| `luck.ten_god_group.<묶음>.<수준>` | 15 | `period`, `element`, `role` |
| `luck.flow.<수준>` | 3 | `stem_role`, `branch_role` |
| `luck.overlap.<종류>` | 3 | `first`, `second` |

* `period`는 `YEAR`, `MONTH`이고 `part`는 `STEM`, `BRANCH`입니다. `first`, `second`는 `DAEUN`, `YEAR`, `MONTH`입니다.
* 기존 `personal.luck.*`를 다시 쓰지 않습니다. 12운성 원고가 "이 10년 대운에서는"으로 굳어 있어 해와 달에 쓰면 틀린 문장이 되고, 매개변수를 더하면 기존 출력이 바뀝니다.

### 근거
| rule_id | detail | 원전 |
| --- | --- | --- |
| `luck/ten_god` | 키의 매개변수와 같음 | 지금 운 십성 원전 |
| `luck/twelve_stage` | 같음 | 지금 운 12운성 원전 |
| `luck/ten_god_group` | `period`, `group`, `level`, `stem_state`, `branch_state` | 새: 旺相休囚死 |
| `luck/flow` | 키의 매개변수와 같음 | 새: 『滴天髓』 歲運論 |
| `luck/overlap` | `first`, `second`, `kind` | 새: 歲運并臨 |

역할이 든 판정에는 지금처럼 용신 근거를 함께 붙입니다. [해석]으로 표시한 기준은 detail에 넣지 않고 규칙 지도에만 적습니다(D121).

### 버전
`engine_version` 0.2.0 → 0.3.0은 계약 PR에서, `ruleset_version`은 구현 PR에서 올립니다. 기존 출력은 같지만 server의 배포 문(D110)이 새 호출의 준비를 기다리게 하기 위해서입니다.

## 10. 순서: 검증한 계약만 냄
1. 한 브랜치에서 구현을 끝까지 하고 11절 검사를 통과시킵니다.
2. 나온 실제 값으로 준비 메모 설계 1, 2, 4의 자리를 하나씩 채워 봅니다. 채울 수 없는 자리가 있으면 여기서 고칩니다.
3. 그 뒤 계약 파일만 떼어 계약 PR을 냅니다. 이 PR의 엔진에서 `GetYearLuck`은 `UNIMPLEMENTED`입니다.
4. 이어서 구현 PR을 냅니다. 배포는 server가 `SupportedRulesetVersion`을 올린 뒤입니다.

## 11. 확인하는 법
* 기존 스냅샷이 그대로 통과합니다. `MonthDay`의 새 필드는 스냅샷에 더해지기만 합니다.
* 1900 ~ 2098년 모든 해에 달이 열두 개이고, 빈 날과 겹친 날이 없고, 모든 날의 월건이 날 계산과 같습니다.
* 달 간지와 절기는 KASI 골든과 대조합니다.
* 5절과 6절의 규칙은 경우의 수를 모두 표로 시험합니다(오행 5 x 천간 오행 5 x 지지 오행 5 x 원국 유무).
* 겹침은 켜짐과 꺼짐을 모두 봅니다. 시간 모름, 첫 대운 전, 마지막 대운 뒤도 봅니다.
* 월간 달력의 관계가 같은 날 데일리의 관계와 같습니다.
* 2026, 2027, 2028년에 값이 나오고, 엔진과 계약에 상품의 말이 없습니다.
* 새 메시지 키, 근거, 원전 인용은 기존 contract 검사를 통과합니다.

## 12. 구현하는 쪽에 맡기는 것
모듈 나누기, 달 경계를 찾는 방법, 시험 구성
