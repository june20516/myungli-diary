Pod::Spec.new do |s|
  s.name           = 'IosAppInfo'
  s.version        = '1.0.0'
  s.summary        = 'iOS 설치 경로와 알림 설정 주소를 읽습니다.'
  s.author         = 'app'
  s.homepage       = 'https://myungli-diary.app'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
