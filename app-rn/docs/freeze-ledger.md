# 동결 뒤 `app/` 변경과 RN 반영 대조표

계획 [`2026-12-15-rn-migration.md`](../../docs/plans/2026-12-15-rn-migration.md) 5-6의 표입니다. 되돌리기 기간의 대조(7-6)도 이 표를 이어 씁니다.

- **범위:** 동결 시작(`355eda5d`, PR #1763, 2026-12-16)부터 `44e8162b`(2026-12-29)까지 staging에 병합된 것.
- **결과:** Flutter 앱의 코드, 문구, 시험, 설정을 바꾼 커밋은 0건이고, **빈 짝은 0입니다.** `app/`을 건드린 PR 45건은 모두 문서만 바꿨습니다.

## `app/`을 바꾼 PR

모두 RN 작업 PR이고 `app/`에서는 문서만 바꿨습니다. 두 앱이 결정 로그와 빌드 대장을 함께 쓰기 때문입니다.

| PR    | 병합       | merge commit | `app/`에서 바뀐 파일                                               | RN 반영        |
| ----- | ---------- | ------------ | ------------------------------------------------------------------ | -------------- |
| #1786 | 2026-12-23 | `a367bdec`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1788 | 2026-12-23 | `2e759807`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1790 | 2026-12-23 | `22548619`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1793 | 2026-12-23 | `6af6d971`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1794 | 2026-12-23 | `2ec66bfb`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1795 | 2026-12-23 | `ec086b06`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1796 | 2026-12-23 | `d2c24015`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1797 | 2026-12-23 | `4138453d`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1798 | 2026-12-23 | `16782caa`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1805 | 2026-12-23 | `3b3d0434`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1806 | 2026-12-23 | `73694790`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1809 | 2026-12-23 | `dd58da1d`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1810 | 2026-12-23 | `3236aefe`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1811 | 2026-12-23 | `59805464`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1812 | 2026-12-23 | `4ff52614`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1813 | 2026-12-23 | `f8014b6a`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1814 | 2026-12-23 | `59e5b06c`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1815 | 2026-12-23 | `94704ad1`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1816 | 2026-12-23 | `dd3c08e8`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1817 | 2026-12-23 | `21f5e503`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1819 | 2026-12-23 | `898fe4eb`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1822 | 2026-12-23 | `e970d756`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1823 | 2026-12-23 | `f85f00c2`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1824 | 2026-12-23 | `3c6c6377`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1830 | 2026-12-23 | `6eea2852`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1832 | 2026-12-23 | `a586a214`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1837 | 2026-12-23 | `98e06861`   | `CLAUDE.md`, `README.md`, `docs/plans/2026-12-23-device-checks.md` | 코드 변경 없음 |
| #1839 | 2026-12-23 | `12c95c2e`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1844 | 2026-12-23 | `8fa5461a`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1845 | 2026-12-23 | `b799115e`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1846 | 2026-12-23 | `647c1476`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1847 | 2026-12-23 | `4458c942`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1848 | 2026-12-23 | `3d5be294`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1849 | 2026-12-24 | `09601500`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1850 | 2026-12-24 | `98b0d3dc`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1851 | 2026-12-24 | `022d4be6`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1852 | 2026-12-24 | `8a9e0bf1`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1853 | 2026-12-24 | `da5668cb`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1854 | 2026-12-24 | `c6e79d47`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1855 | 2026-12-24 | `3cc563bf`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1856 | 2026-12-24 | `2a1bd35e`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1857 | 2026-12-24 | `9392c99c`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1858 | 2026-12-24 | `6da15114`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1859 | 2026-12-24 | `e26d8dc2`   | `docs/decisions.md`                                                | 코드 변경 없음 |
| #1862 | 2026-12-25 | `ae40298b`   | `docs/decisions.md`                                                | 코드 변경 없음 |

## 앱이 읽는 다른 단위의 원본

| 원본                                                                           | 동결 뒤 변경                                                         | RN 반영                                           |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------- | ------------------------------------------------- |
| 화면 문구(`docs/identity/writing/`의 `content`, `slots`, `rules`, `generated`) | 없음                                                                 | 해당 없음                                         |
| IA(`docs/ia/`), REST 계약(`server/api/`), 토큰 값, 로고                        | 없음                                                                 | 해당 없음                                         |
| 컴포넌트 명세 9.2.1                                                            | #1785: RN 구현 힌트와 아이콘 RN 패키지 필드. 모양, 값, 이름은 그대로 | RN 컴포넌트(#1811~#1832)는 이 판이 병합된 뒤 만듦 |
| 조사와 ARB 안내 문서                                                           | #1783, #1803: 안내 글만 바뀜                                         | 코드 변경 없음                                    |
| CI 설정(`.github/workflows/app.yml`)                                           | #1802: Flutter 설치 action의 버전만 바뀜                             | 코드 변경 없음                                    |

## 다시 확인하기

아래 명령이 아무것도 출력하지 않으면 빈 짝이 없습니다. 출력이 있으면 그 PR을 위 표에 더하고 반영한 RN PR을 적습니다.

```sh
git fetch origin
git diff --stat 355eda5d origin/staging -- app/ ':!app/docs' ':!app/README.md' ':!app/CLAUDE.md' \
  server/api docs/ia docs/identity/writing/{content,slots,rules,generated} \
  'docs/identity/design/tokens/*.json' docs/identity/design/logo
```
