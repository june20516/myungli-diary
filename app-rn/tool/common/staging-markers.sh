# shellcheck shell=bash
# prod 산출물에 있으면 안 되는 글(계획 0-2 i, 6-2). `check-prod-bundle.sh`와 출시 guard가 함께 씁니다.
# 개발용 화면을 만드는 PR이 자기 표지를 더합니다. 번들은 한글을 코드로 바꿔 적으므로 영문 표지만 씁니다.
staging_markers=(
  api-staging.myungli-diary.app
  myungli-diary-staging
  "$HOME/"
  # fake 모드: 개발 메뉴, 대역 서버, fixture(시나리오 표와 응답)
  scenario-picker
  'https://api.myungli-diary.app/problems/'
  consented-no-profile
  fake-access-token
  # 컴포넌트 카탈로그
  storybook-log
  # staging 모의 광고와 보상 경로(D101 ②)
  mock-rewarded
  /test/v1/billing/rewarded-ad
  # RevenueCat Test Store 키. 출시 앱에 있으면 SDK가 앱을 끝냅니다(D99 ②).
  test_VAjkMbgw
  # staging 시험: relay 주소
  127.0.0.1:47283
)

# 파일이나 폴더에서 표지를 찾습니다. 하나라도 있으면 어디인지 알리고 실패합니다.
reject_staging_markers() {
  local marker found=0
  for marker in "${staging_markers[@]}"; do
    if grep -rlaF -- "$marker" "$@"; then
      echo "prod 산출물에 '$marker'가 있습니다." >&2
      found=1
    fi
  done
  return "$found"
}
