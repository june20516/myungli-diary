Pod::Spec.new do |s|
  s.name           = 'TargetBlur'
  s.version        = '1.0.0'
  s.summary        = '뷰 자신과 자식을 흐립니다.'
  s.author         = 'app'
  s.homepage       = 'https://myungli-diary.app'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
