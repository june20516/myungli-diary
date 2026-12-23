import ExpoModulesCore
import GoogleSignIn

/// 로그인 창이 앱으로 돌아오는 주소를 SDK에 넘깁니다.
public class GoogleIdSubscriber: ExpoAppDelegateSubscriber {
  public func application(
    _ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    GIDSignIn.sharedInstance.handle(url)
  }
}
