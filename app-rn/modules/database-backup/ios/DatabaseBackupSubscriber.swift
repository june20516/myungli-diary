import ExpoModulesCore

/// 로컬 DB 폴더를 iCloud와 기기 백업에서 뺍니다. 일기 초안과 출생 정보가 새 기기로 옮겨지지 않게 합니다
/// (Android 백업 끔과 대칭). 폴더에 건 표시는 안의 파일(DB, WAL 등)에도 적용됩니다.
///
/// `RNDatabase`는 이 앱의 DB, `Database`는 이어받기 전 Flutter 앱의 DB가 있는 폴더입니다.
public class DatabaseBackupSubscriber: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    excludeFromBackup(appDatabaseDirectoryName, createIfMissing: true)
    excludeFromBackup("Database", createIfMissing: false)
    return true
  }

  private func excludeFromBackup(_ name: String, createIfMissing: Bool) {
    let fileManager = FileManager.default
    guard
      var directory = fileManager.urls(for: .applicationSupportDirectory, in: .userDomainMask)
        .first?.appendingPathComponent(name, isDirectory: true)
    else { return }
    do {
      if createIfMissing {
        try fileManager.createDirectory(at: directory, withIntermediateDirectories: true)
      } else if !fileManager.fileExists(atPath: directory.path) {
        return
      }
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try directory.setResourceValues(values)
    } catch {
      // 실패해도 앱은 뜹니다. 실행할 때마다 다시 시도합니다.
      NSLog("DB 폴더 백업 제외 실패(\(name)): \(error.localizedDescription)")
    }
  }
}
