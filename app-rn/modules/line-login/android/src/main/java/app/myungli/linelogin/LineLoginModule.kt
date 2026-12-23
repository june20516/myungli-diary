package app.myungli.linelogin

import com.linecorp.linesdk.LineApiResponseCode
import com.linecorp.linesdk.Scope
import com.linecorp.linesdk.api.LineApiClientBuilder
import com.linecorp.linesdk.auth.LineAuthenticationParams
import com.linecorp.linesdk.auth.LineLoginApi
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

/** 다른 모듈의 요청 번호와 겹치지 않는 값입니다. */
private const val REQUEST_CODE = 47310

class SignInOptions : Record {
  @Field val channelId: String = ""
  @Field val nonce: String = ""
}

class LineLoginModule : Module() {
  /** 로그인 창의 결과를 기다리는 호출. */
  private var pending: Promise? = null
  private var channelId: String? = null

  override fun definition() = ModuleDefinition {
    Name("LineLogin")

    AsyncFunction("signIn") { options: SignInOptions, promise: Promise ->
      val activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
      val params = LineAuthenticationParams.Builder()
        .scopes(listOf(Scope.OPENID_CONNECT))
        .nonce(options.nonce)
        .botPrompt(LineAuthenticationParams.BotPrompt.normal)
        .build()
      cancel(pending)
      pending = promise
      channelId = options.channelId
      activity.startActivityForResult(
        LineLoginApi.getLoginIntent(activity, options.channelId, params),
        REQUEST_CODE,
      )
    }

    OnActivityResult { _, (requestCode, _, data) ->
      if (requestCode != REQUEST_CODE) return@OnActivityResult
      val promise = pending ?: return@OnActivityResult
      pending = null
      if (data == null) return@OnActivityResult cancel(promise)
      val result = LineLoginApi.getLoginResultFromIntent(data)
      when (result.responseCode) {
        LineApiResponseCode.SUCCESS -> promise.resolve(result.lineIdToken?.rawString)
        LineApiResponseCode.CANCEL -> cancel(promise)
        else -> promise.reject(CodedException("ERR_LINE_LOGIN", result.responseCode.name, null))
      }
    }

    AsyncFunction("signOut") { signOut() }
  }

  /** 이번에 로그인한 적이 없으면 지울 것도 없습니다. */
  private fun signOut() {
    val id = channelId ?: return
    val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
    val response = LineApiClientBuilder(context, id).build().logout()
    if (!response.isSuccess) {
      throw CodedException("ERR_LINE_LOGOUT", response.responseCode.name, null)
    }
  }

  private fun cancel(promise: Promise?) {
    promise?.reject(CodedException("ERR_CANCELED", "canceled", null))
  }
}
