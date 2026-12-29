Pod::Spec.new do |s|
  s.name           = 'LineLogin'
  s.version        = '1.0.0'
  s.summary        = 'nonce를 넣어 LINE으로 로그인합니다.'
  s.author         = 'app'
  s.homepage       = 'https://myungli-diary.app'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.dependency 'LineSDKSwift', '5.17.0'
  s.source_files = '**/*.swift'
end
