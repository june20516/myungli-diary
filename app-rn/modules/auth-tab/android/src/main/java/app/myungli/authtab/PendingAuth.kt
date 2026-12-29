package app.myungli.authtab

import android.net.Uri
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException

/** 로그인 창의 결과를 기다리는 호출. 창과 App Link 가운데 먼저 온 결과 하나만 돌려줍니다. */
internal object PendingAuth {
  private var promise: Promise? = null

  val isWaiting: Boolean
    get() = promise != null

  fun start(next: Promise) {
    cancel()
    promise = next
  }

  fun succeed(returned: Uri) = take()?.resolve(returned.toString())

  fun cancel() = fail("ERR_CANCELED", "canceled")

  fun fail(code: String, reason: String) = take()?.reject(CodedException(code, reason, null))

  private fun take(): Promise? = promise.also { promise = null }
}
