package com.myapp

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Keeps small secrets (the sign-in tokens) encrypted with an AES-256-GCM key
 * held in the Android Keystore: the key never leaves the phone's secure
 * hardware/software keystore and only this app can use it. Only the
 * ciphertexts are kept, in app-private SharedPreferences (not backed up:
 * android:allowBackup="false").
 */
class MemoSecureStoreModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName() = "MemoSecureStore"

  private val prefs
    get() = reactApplicationContext.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  private fun key(): SecretKey {
    val store = KeyStore.getInstance(KEYSTORE).apply { load(null) }
    (store.getKey(ALIAS, null) as? SecretKey)?.let { return it }
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE)
    generator.init(
      KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .setKeySize(256)
        .build(),
    )
    return generator.generateKey()
  }

  @ReactMethod
  fun setItem(name: String, value: String, promise: Promise) {
    try {
      val cipher = Cipher.getInstance(TRANSFORMATION)
      cipher.init(Cipher.ENCRYPT_MODE, key())
      val sealed = cipher.iv + cipher.doFinal(value.toByteArray(Charsets.UTF_8))
      prefs.edit().putString(name, Base64.encodeToString(sealed, Base64.NO_WRAP)).commit()
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("E_SECURE_STORE", "Could not save securely", e)
    }
  }

  @ReactMethod
  fun getItem(name: String, promise: Promise) {
    val stored = prefs.getString(name, null) ?: return promise.resolve(null)
    try {
      val sealed = Base64.decode(stored, Base64.NO_WRAP)
      val cipher = Cipher.getInstance(TRANSFORMATION)
      cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(TAG_BITS, sealed, 0, IV_BYTES))
      promise.resolve(String(cipher.doFinal(sealed, IV_BYTES, sealed.size - IV_BYTES), Charsets.UTF_8))
    } catch (e: Exception) {
      // Unreadable (for example the Keystore key was reset): forget it, the user signs in again.
      prefs.edit().remove(name).apply()
      promise.resolve(null)
    }
  }

  @ReactMethod
  fun removeItem(name: String, promise: Promise) {
    prefs.edit().remove(name).commit()
    promise.resolve(true)
  }

  companion object {
    private const val KEYSTORE = "AndroidKeyStore"
    private const val ALIAS = "memo_session_key"
    private const val PREFS = "memo_secure_store"
    private const val TRANSFORMATION = "AES/GCM/NoPadding"
    private const val IV_BYTES = 12
    private const val TAG_BITS = 128
  }
}
