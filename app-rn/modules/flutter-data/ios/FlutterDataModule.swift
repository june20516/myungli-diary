import ExpoModulesCore
import Security

/// Flutter 앱의 DB(drift)와 보안값(flutter_secure_storage 11.2.0, 기본 옵션)을 읽습니다.
public class FlutterDataModule: Module {
  /// `app_database.dart`의 `iosDatabaseDirectoryName`입니다.
  private let databaseDirectory = URL.applicationSupportDirectory
    .appendingPathComponent("Database", isDirectory: true)

  /// SQLite가 DB 옆에 두는 파일들. 앱이 쓰다가 꺼졌으면 본 파일만으로는 온전하지 않습니다.
  private let fileSuffixes = ["", "-journal", "-wal", "-shm"]

  public func definition() -> ModuleDefinition {
    Name("FlutterData")

    AsyncFunction("databaseModifiedAt") { (name: String) -> Double? in
      let main = self.databaseFile(name, suffix: "")
      guard FileManager.default.fileExists(atPath: main.path) else { return nil }
      return try self.existingFiles(name).map { file in
        let attributes = try FileManager.default.attributesOfItem(atPath: file.path)
        let modified = attributes[.modificationDate] as? Date ?? .distantPast
        return (modified.timeIntervalSince1970 * 1000).rounded(.down)
      }.max()
    }

    AsyncFunction("copyDatabase") { (name: String) -> String in
      try self.deleteCopy(name)
      for file in self.existingFiles(name) {
        let copy = self.copyDirectory.appendingPathComponent(file.lastPathComponent)
        try FileManager.default.copyItem(at: file, to: copy)
      }
      return self.copyDirectory.appendingPathComponent("\(name).sqlite").path
    }

    AsyncFunction("deleteDatabaseCopy") { (name: String) in
      try self.deleteCopy(name)
    }

    AsyncFunction("readSecureValue") { (key: String) -> String? in
      try readKeychain(key)
    }
  }

  private var copyDirectory: URL { FileManager.default.temporaryDirectory }

  private func databaseFile(_ name: String, suffix: String) -> URL {
    databaseDirectory.appendingPathComponent("\(name).sqlite\(suffix)")
  }

  private func existingFiles(_ name: String) -> [URL] {
    fileSuffixes.map { databaseFile(name, suffix: $0) }
      .filter { FileManager.default.fileExists(atPath: $0.path) }
  }

  private func deleteCopy(_ name: String) throws {
    for suffix in fileSuffixes {
      let copy = copyDirectory.appendingPathComponent("\(name).sqlite\(suffix)")
      if FileManager.default.fileExists(atPath: copy.path) {
        try FileManager.default.removeItem(at: copy)
      }
    }
  }
}

private func readKeychain(_ key: String) throws -> String? {
  let query: [CFString: Any] = [
    kSecClass: kSecClassGenericPassword,
    kSecAttrService: "flutter_secure_storage_service",
    kSecAttrAccount: key,
    kSecReturnData: true,
    kSecMatchLimit: kSecMatchLimitOne,
  ]
  var result: CFTypeRef?
  let status = SecItemCopyMatching(query as CFDictionary, &result)
  if status == errSecItemNotFound { return nil }
  guard status == errSecSuccess, let data = result as? Data,
    let value = String(data: data, encoding: .utf8)
  else { throw KeychainReadException(status) }
  return value
}

private final class KeychainReadException: GenericException<OSStatus>, @unchecked Sendable {
  override var reason: String { "Keychain을 읽지 못했습니다(OSStatus \(param))" }
}
