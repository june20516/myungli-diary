package app.myungli.googleid

import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class SignInOptions : Record {
  @Field val serverClientId: String = ""
  @Field val nonce: String = ""
}

class GoogleIdModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GoogleId")

    AsyncFunction("signIn") Coroutine { options: SignInOptions -> signIn(options) }

    AsyncFunction("signOut") Coroutine { ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest())
    }
  }

  private suspend fun signIn(options: SignInOptions): String {
    val activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
    val option = GetSignInWithGoogleOption.Builder(options.serverClientId)
      .setNonce(options.nonce)
      .build()
    val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
    try {
      val credential = CredentialManager.create(activity).getCredential(activity, request).credential
      return GoogleIdTokenCredential.createFrom(credential.data).idToken
    } catch (error: GetCredentialCancellationException) {
      throw CodedException("ERR_CANCELED", "canceled", null)
    } catch (error: GetCredentialException) {
      // SDK의 설명에는 계정 정보가 섞일 수 있어 종류만 남깁니다.
      throw CodedException("ERR_GOOGLE_SIGN_IN", error.type, null)
    }
  }
}
