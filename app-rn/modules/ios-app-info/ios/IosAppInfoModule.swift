import ExpoModulesCore
import UIKit

public class IosAppInfoModule: Module {
  public func definition() -> ModuleDefinition {
    Name("IosAppInfo")

    // TestFlight 설치본의 App Store 영수증 이름은 `sandboxReceipt`입니다. StoreKit 2 `AppTransaction`은
    // 로컬에 없을 때 App Store 로그인 창을 띄울 수 있어 쓰지 않습니다(#1258).
    Constant("isTestFlight") {
      Bundle.main.appStoreReceiptURL?.lastPathComponent == "sandboxReceipt"
    }

    Constant("notificationSettingsUrl") {
      UIApplication.openNotificationSettingsURLString
    }
  }
}
