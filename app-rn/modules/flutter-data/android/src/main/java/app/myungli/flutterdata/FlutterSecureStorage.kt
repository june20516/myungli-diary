package app.myungli.flutterdata

import android.content.Context
import android.util.Base64
import java.security.Key
import java.security.KeyStore
import java.security.spec.MGF1ParameterSpec
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.OAEPParameterSpec
import javax.crypto.spec.PSource

// flutter_secure_storage 11.2.0이 기본 옵션으로 쓰는 이름과 형식입니다.
private const val VALUES = "FlutterSecureStorage"
private const val VALUE_PREFIX = "VGhpcyBpcyB0aGUgcHJlZml4IGZvciBhIHNlY3VyZSBzdG9yYWdlCg_"
private const val KEYS = "FlutterSecureKeyStorage"
private const val WRAPPED_KEY = "AESVGhpcyBpcyB0aGUga2V5IGZvciBhIHNlY3VyZSBzdG9yYWdlIEFFUyBLZXkK"
private const val KEY_ALIAS_SUFFIX = ".FlutterSecureStoragePluginKeyOAEP"
private const val IV_BYTES = 12
private const val TAG_BITS = 128

/**
 * 값은 AES-GCM으로(앞 12바이트가 IV), 그 AES 키는 AndroidKeyStore의 RSA 키로 감싸 저장돼 있습니다.
 * 값이 없으면 null이고, 있는데 풀지 못하면 던집니다.
 */
internal fun readFlutterSecureValue(context: Context, key: String): String? {
  val stored = preference(context, VALUES, VALUE_PREFIX + key) ?: return null
  val wrappedKey =
    checkNotNull(preference(context, KEYS, WRAPPED_KEY)) { "보안값의 AES 키가 없습니다" }
  val valueKey = unwrap(Base64.decode(wrappedKey, Base64.DEFAULT), context.packageName + KEY_ALIAS_SUFFIX)

  val encrypted = Base64.decode(stored, Base64.DEFAULT)
  val cipher = Cipher.getInstance("AES/GCM/NoPadding")
  cipher.init(Cipher.DECRYPT_MODE, valueKey, GCMParameterSpec(TAG_BITS, encrypted, 0, IV_BYTES))
  return String(cipher.doFinal(encrypted, IV_BYTES, encrypted.size - IV_BYTES), Charsets.UTF_8)
}

private fun preference(context: Context, file: String, name: String): String? =
  context.getSharedPreferences(file, Context.MODE_PRIVATE).getString(name, null)

private fun unwrap(wrapped: ByteArray, alias: String): Key {
  val keyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
  val privateKey = checkNotNull(keyStore.getKey(alias, null)) { "AndroidKeyStore에 키가 없습니다" }
  val cipher = Cipher.getInstance("RSA/ECB/OAEPPadding")
  val oaep = OAEPParameterSpec("SHA-256", "MGF1", MGF1ParameterSpec.SHA1, PSource.PSpecified.DEFAULT)
  cipher.init(Cipher.UNWRAP_MODE, privateKey, oaep)
  return cipher.unwrap(wrapped, "AES", Cipher.SECRET_KEY)
}
