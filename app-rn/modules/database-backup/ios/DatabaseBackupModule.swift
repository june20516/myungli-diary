import ExpoModulesCore

/// 이 앱의 DB 폴더 이름(Application Support 아래). `DatabaseBackupSubscriber`가 만들고 백업에서 뺍니다.
let appDatabaseDirectoryName = "RNDatabase"

/// JS가 백업에서 뺀 폴더에 DB를 열 수 있게 경로를 알려 줍니다.
public class DatabaseBackupModule: Module {
  public func definition() -> ModuleDefinition {
    Name("DatabaseBackup")

    Constant("databaseDirectory") {
      URL.applicationSupportDirectory.appendingPathComponent(
        appDatabaseDirectoryName, isDirectory: true
      ).path
    }
  }
}
