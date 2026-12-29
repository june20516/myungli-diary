package app.myungli.authtab

import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AuthTabModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AuthTab")

    AsyncFunction("open") { url: String, returnHost: String, returnPath: String, promise: Promise ->
      val activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
      PendingAuth.start(promise)
      activity.startActivity(AuthTabActivity.intent(activity, url, returnHost, returnPath))
    }
  }
}
