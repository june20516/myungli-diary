package app.myungli.authtab

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.browser.auth.AuthTabIntent
import androidx.browser.auth.AuthTabIntent.AuthResult

private const val URL = "url"
private const val RETURN_HOST = "returnHost"
private const val RETURN_PATH = "returnPath"

/**
 * 앱과 로그인 창 사이에 두는 빈 화면입니다. 로그인 창이 닫히면 함께 닫힙니다.
 *
 * 결과를 받을 자리는 화면이 만들어지기 전에 등록해야 하는데, 앱의 화면은 이미 떠 있어 따로 둡니다.
 */
class AuthTabActivity : ComponentActivity() {
  private val authTab = AuthTabIntent.registerActivityResultLauncher(this, ::onResult)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    // 로그인하는 사이 앱이 종료됐다가 다시 열리면 기다리는 호출이 없습니다.
    if (!PendingAuth.isWaiting) return finish()
    if (savedInstanceState == null) open()
  }

  private fun open() {
    val url = Uri.parse(intent.getStringExtra(URL))
    val host = intent.getStringExtra(RETURN_HOST).orEmpty()
    val path = intent.getStringExtra(RETURN_PATH).orEmpty()
    try {
      AuthTabIntent.Builder().build().launch(authTab, url, host, path)
    } catch (_: ActivityNotFoundException) {
      close { PendingAuth.fail("ERR_NO_BROWSER", "no browser") }
    } catch (_: SecurityException) {
      // 브라우저로 등록했지만 다른 앱이 열 수 없게 해 둔 앱입니다.
      close { PendingAuth.fail("ERR_NO_BROWSER", "not exported") }
    }
  }

  private fun onResult(result: AuthResult) = close {
    val returned = result.resultUri
    when {
      result.resultCode == AuthTabIntent.RESULT_OK && returned != null -> PendingAuth.succeed(returned)
      result.resultCode == AuthTabIntent.RESULT_CANCELED -> PendingAuth.cancel()
      else -> PendingAuth.fail("ERR_AUTH_TAB", "${result.resultCode}")
    }
  }

  /** App Link로 돌아왔습니다. 위에 있던 Custom Tab은 이 화면을 앞으로 부르면서 닫혔습니다. */
  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    finish()
  }

  private fun close(settle: () -> Unit) {
    settle()
    finish()
  }

  companion object {
    fun intent(context: Context, url: String, returnHost: String, returnPath: String): Intent =
      Intent(context, AuthTabActivity::class.java)
        .putExtra(URL, url)
        .putExtra(RETURN_HOST, returnHost)
        .putExtra(RETURN_PATH, returnPath)
  }
}
