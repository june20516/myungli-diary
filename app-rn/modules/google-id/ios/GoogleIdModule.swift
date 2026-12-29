import ExpoModulesCore
import GoogleSignIn

struct GoogleSignInOptions: Record {
  @Field var serverClientId: String = ""
  @Field var iosClientId: String = ""
  @Field var nonce: String = ""
}

public class GoogleIdModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GoogleId")

    AsyncFunction("signIn") { (options: GoogleSignInOptions, promise: Promise) in
      guard let presenting = appContext?.utilities?.currentViewController() else {
        promise.reject(Exception(name: "NoViewController", description: "로그인 창을 띄울 화면이 없습니다"))
        return
      }
      GIDSignIn.sharedInstance.configuration = GIDConfiguration(
        clientID: options.iosClientId, serverClientID: options.serverClientId)
      GIDSignIn.sharedInstance.signIn(
        withPresenting: presenting, hint: nil, additionalScopes: nil, nonce: options.nonce
      ) { result, error in
        if let error {
          let isCanceled = (error as? GIDSignInError)?.code == .canceled
          promise.reject(isCanceled ? "ERR_CANCELED" : "ERR_GOOGLE_SIGN_IN", "\((error as NSError).code)")
        } else {
          promise.resolve(result?.user.idToken?.tokenString)
        }
      }
    }.runOnQueue(.main)

    AsyncFunction("signOut") {
      GIDSignIn.sharedInstance.signOut()
    }.runOnQueue(.main)
  }
}
