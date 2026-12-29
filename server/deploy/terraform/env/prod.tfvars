# prod (#607). ANDROID_CERT_SHA256은 Play 앱 서명 지문만 둡니다.
# GOOGLE_CLIENT_IDS는 web, iOS, Android client입니다. debug Android client는 staging에만 둡니다(#607).
project_id     = "myungli-diary"
project_number = "21526308173"
environment    = "prod"
# I4 전까지 prod는 스토어 URL(처리방침, 약관, 지원)을 내주는 최소 구성입니다(D135, S163). 출시 용량은 I4 2주 전 점검(#903)에서 정합니다.
sql_tier            = "db-g1-small"
deletion_protection = true
min_instances       = 0
# db-g1-small(1.7GB)은 Cloud SQL max_connections 표의 small 행 50입니다(S133, S163). 바꾼 뒤 SHOW max_connections로 확인합니다.
sql_max_connections = 50
# 공개 주소가 아직 server에 연결되지 않아(GET /health 404, 2026-11-04) uptime check는 출시 연결 때 켭니다(S133).
uptime_check_enabled = false
test_login_enabled   = false
billing_enabled      = true # AD_FREE_PRODUCT_IDS는 Play, App Store 상품의 <RevenueCat 상품 id>=<스토어 상품 식별자>입니다(S124, S166, E12). RevenueCat 프로젝트는 staging과 같습니다.

# 공개 값만 둡니다(spec §5). 빈 값은 아직 오지 않은 값이고, 필수 값이 비어 있으면 server 배포를 건너뜁니다.
# 클라이언트 IP는 X-Forwarded-For 맨 오른쪽이 Google 자체 대역인지로 판별합니다(S171).
# 문의 메일(S134): Secret RESEND_API_KEY 버전 1이 들어 있습니다(2026-11-16, #1198). 키를 지우면 false로 되돌립니다.
support_mail_enabled = true

server_settings = {
  ADMOB_REWARDED_AD_UNITS         = "5621087138,8889414159"
  AD_FREE_PRODUCT_IDS             = "prod2559315a97=ad_free_1m,prod083797223e=ad_free_1m"
  ANDROID_APP_PACKAGE             = "app.myungli.diary"
  ANDROID_CERT_SHA256             = "69:6D:33:B9:F7:41:1A:76:9A:70:23:C3:EC:F0:D6:36:B1:17:33:DC:D7:BC:7D:DB:78:FA:43:9B:4F:B3:9A:93"
  ANDROID_STORE_URL               = "https://play.google.com/store/apps/details?id=app.myungli.diary"
  APPLE_BUNDLE_ID                 = "app.myungli.diary"
  APPLE_KEY_ID                    = "34D2V94KFV"
  APPLE_SERVICES_ID               = "app.myungli.diary.web"
  APPLE_TEAM_ID                   = "7JGP3D7B3Z"
  APPLE_WEB_REDIRECT_URI          = "https://api.myungli-diary.app/v1/auth/apple/callback"
  APP_CHECK_APP_IDS               = "1:21526308173:android:dd6fe025dc59b0753a4304,1:21526308173:ios:5ef83ecb38d4c7ca3a4304"
  APP_LINK_BASE                   = "https://api.myungli-diary.app"
  APP_MIN_VERSION_ANDROID         = ""
  APP_MIN_VERSION_IOS             = ""
  APP_RECOMMENDED_VERSION_ANDROID = ""
  APP_RECOMMENDED_VERSION_IOS     = ""
  GOOGLE_CLIENT_IDS               = "21526308173-7h0jo5hbrvdulc3o7n6g66q817b93cuf.apps.googleusercontent.com,21526308173-u42i6abek48hvbg5grd8lvj8leoutj6p.apps.googleusercontent.com,21526308173-c3ekmpn76t26bv9j8hnohcsh2990di7q.apps.googleusercontent.com"
  JWT_SIGNING_KEY_ID              = "jwt-2026-1"
  KAKAO_APP_KEY                   = "8229ec22910b377c40ea71b1081c2a66"
  LINE_CHANNEL_ID                 = "2012273411"
  LOG_LEVEL                       = "info"
  REVENUECAT_PROJECT_ID           = "proj43a24b27"
  SUPPORT_MAIL_FROM               = "명리일기 <noreply@myungli-diary.app>"
  SUPPORT_MAIL_TO                 = "support@myungli-diary.app"
  TOKEN_ENCRYPTION_KEY_ID         = "tok-2026-1"
  WEB_ORIGIN                      = "https://myungli-diary.app"
}
