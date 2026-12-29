package app.myungli.authtab

import android.app.Activity
import android.content.Intent
import android.os.Bundle

/** Custom Tab에서 App Link로 돌아온 주소를 받습니다. manifest에는 `with-auth-tab-callback`이 적습니다. */
class AuthTabCallbackActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val returned = intent.data
    if (returned != null && PendingAuth.isWaiting) {
      PendingAuth.succeed(returned)
      startActivity(
        Intent(this, AuthTabActivity::class.java)
          .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP),
      )
    }
    finish()
  }
}
