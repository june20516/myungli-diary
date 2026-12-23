import ExpoModulesCore
import LineSDK

struct LineSignInOptions: Record {
  @Field var channelId: String = ""
  @Field var nonce: String = ""
}

public class LineLoginModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LineLogin")

    AsyncFunction("signIn") { (options: LineSignInOptions, promise: Promise) in
      // main queue에서 도는 자리라 화면 전용 함수를 바로 부를 수 있습니다.
      MainActor.assumeIsolated { self.signIn(options, promise) }
    }.runOnQueue(.main)

    AsyncFunction("signOut") { (promise: Promise) in
      guard LoginManager.shared.isSetupFinished else {
        promise.resolve()
        return
      }
      LoginManager.shared.logout { result in
        switch result {
        case .success: promise.resolve()
        case .failure(let error): promise.reject("ERR_LINE_LOGOUT", "\(error.errorCode)")
        }
      }
    }.runOnQueue(.main)
  }

  @MainActor
  private func signIn(_ options: LineSignInOptions, _ promise: Promise) {
    // SDK는 앱이 켜져 있는 동안 한 번만 준비할 수 있습니다.
    if !LoginManager.shared.isSetupFinished {
      LoginManager.shared.setup(channelID: options.channelId, universalLinkURL: nil)
    }
    var parameters = LoginManager.Parameters()
    parameters.IDTokenNonce = options.nonce
    parameters.botPromptStyle = .normal
    LoginManager.shared.login(
      permissions: [.openID],
      in: appContext?.utilities?.currentViewController(),
      parameters: parameters
    ) { result in
      switch result {
      case .success(let login):
        promise.resolve(login.accessToken.IDTokenRaw)
      case .failure(let error):
        promise.reject(error.isUserCancelled ? "ERR_CANCELED" : "ERR_LINE_LOGIN", "\(error.errorCode)")
      }
    }
  }
}
