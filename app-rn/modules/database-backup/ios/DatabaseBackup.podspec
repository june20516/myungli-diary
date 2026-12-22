Pod::Spec.new do |s|
  s.name           = 'DatabaseBackup'
  s.version        = '1.0.0'
  s.summary        = '로컬 DB 폴더를 iCloud와 기기 백업에서 뺍니다.'
  s.author         = 'app'
  s.homepage       = 'https://myungli-diary.app'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
