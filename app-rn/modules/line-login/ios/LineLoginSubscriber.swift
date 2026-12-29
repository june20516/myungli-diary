import ExpoModulesCore
import LineSDK

/// LINE 앱이나 로그인 창이 앱으로 돌아오는 주소를 SDK에 넘깁니다.
public class LineLoginSubscriber: ExpoAppDelegateSubscriber {
  public func application(
    _ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    // 준비하기 전에 SDK를 부르면 앱이 죽습니다.
    guard LoginManager.shared.isSetupFinished else { return false }
    return LoginManager.shared.application(app, open: url, options: options)
  }
}
