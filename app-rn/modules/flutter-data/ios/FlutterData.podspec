Pod::Spec.new do |s|
  s.name           = 'FlutterData'
  s.version        = '1.0.0'
  s.summary        = 'Flutter 앱이 남긴 DB와 보안값을 읽습니다.'
  s.author         = 'app'
  s.homepage       = 'https://myungli-diary.app'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
