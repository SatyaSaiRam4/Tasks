package com.myapp

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.util.Locale
import java.util.UUID

/**
 * Talking to Melo: the phone's own speech recognizer (Telugu or English) and
 * its own text-to-speech voice. Nothing is recorded or kept here; the words
 * heard go back to the app as text. Events go out as "MemoVoice" with a
 * `type`: ready, level (0..1 loudness, for Melo's ear), partial, final,
 * error (`code`: no-match, no-speech, permission, network, busy, unavailable,
 * other) and end.
 */
class MemoVoiceModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context), LifecycleEventListener {
  override fun getName() = "MemoVoice"

  private val main = Handler(Looper.getMainLooper())
  private var recognizer: SpeechRecognizer? = null
  private var tts: TextToSpeech? = null
  private var ttsReady = false
  private val pendingSpeech = mutableListOf<() -> Unit>()
  private val speaking = mutableMapOf<String, Promise>()

  init {
    context.addLifecycleEventListener(this)
  }

  private fun emit(type: String, fill: WritableMap.() -> Unit = {}) {
    val map = Arguments.createMap().apply {
      putString("type", type)
      fill()
    }
    if (reactApplicationContext.hasActiveReactInstance()) {
      reactApplicationContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit("MemoVoice", map)
    }
  }

  @ReactMethod
  fun isAvailable(promise: Promise) {
    promise.resolve(SpeechRecognizer.isRecognitionAvailable(reactApplicationContext))
  }

  /** Starts listening once, in `lang` ("te" or "en"). Results come as events. */
  @ReactMethod
  fun start(lang: String) {
    main.post {
      val context = reactApplicationContext
      if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
        emit("error") { putString("code", "permission") }
        return@post
      }
      if (!SpeechRecognizer.isRecognitionAvailable(context)) {
        emit("error") { putString("code", "unavailable") }
        return@post
      }
      stopSpeaking()
      recognizer?.destroy()
      val r = SpeechRecognizer.createSpeechRecognizer(context)
      recognizer = r
      r.setRecognitionListener(listener)
      val tag = if (lang == "te") "te-IN" else "en-IN"
      val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
        putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        putExtra(RecognizerIntent.EXTRA_LANGUAGE, tag)
        putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, tag)
        putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
        putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
        // A short pause shouldn't cut people off mid-sentence.
        putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1800L)
        putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L)
      }
      try {
        r.startListening(intent)
      } catch (e: Exception) {
        emit("error") { putString("code", "other") }
      }
    }
  }

  /** Stops listening and keeps what was heard so far (a final result follows). */
  @ReactMethod
  fun stop() {
    main.post { recognizer?.stopListening() }
  }

  /** Stops listening and throws it away. */
  @ReactMethod
  fun cancel() {
    main.post {
      recognizer?.cancel()
      recognizer?.destroy()
      recognizer = null
    }
  }

  private val listener = object : RecognitionListener {
    override fun onReadyForSpeech(params: Bundle?) = emit("ready")
    override fun onBeginningOfSpeech() {}
    override fun onRmsChanged(rmsdB: Float) {
      // About -2 (quiet) to 10 (loud) dB on most phones.
      emit("level") { putDouble("value", ((rmsdB + 2f) / 12f).coerceIn(0f, 1f).toDouble()) }
    }
    override fun onBufferReceived(buffer: ByteArray?) {}
    override fun onEndOfSpeech() {}
    override fun onError(error: Int) {
      val code = when (error) {
        SpeechRecognizer.ERROR_NO_MATCH -> "no-match"
        SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "no-speech"
        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "permission"
        SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT, SpeechRecognizer.ERROR_SERVER -> "network"
        SpeechRecognizer.ERROR_RECOGNIZER_BUSY -> "busy"
        SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED, SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE -> "language"
        else -> "other"
      }
      emit("error") { putString("code", code) }
      emit("end")
    }
    override fun onResults(results: Bundle?) {
      val text = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
      if (text.isBlank()) emit("error") { putString("code", "no-match") } else emit("final") { putString("text", text) }
      emit("end")
    }
    override fun onPartialResults(partial: Bundle?) {
      val text = partial?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
      if (text.isNotBlank()) emit("partial") { putString("text", text) }
    }
    override fun onEvent(eventType: Int, params: Bundle?) {}
  }

  // ---- Melo's voice ----

  private fun withTts(block: () -> Unit) {
    if (ttsReady) return block()
    pendingSpeech.add(block)
    if (tts != null) return
    tts = TextToSpeech(reactApplicationContext) { status ->
      main.post {
        ttsReady = status == TextToSpeech.SUCCESS
        if (!ttsReady) {
          tts = null
          pendingSpeech.clear()
          speaking.values.forEach { it.resolve(false) }
          speaking.clear()
          return@post
        }
        tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
          override fun onStart(id: String) {}
          override fun onDone(id: String) { speaking.remove(id)?.resolve(true) }
          @Deprecated("Deprecated in Java")
          override fun onError(id: String) { speaking.remove(id)?.resolve(false) }
          override fun onStop(id: String, interrupted: Boolean) { speaking.remove(id)?.resolve(false) }
        })
        pendingSpeech.toList().forEach { it() }
        pendingSpeech.clear()
      }
    }
  }

  /**
   * Says `text` in `lang` ("te" or "en"); resolves true when finished, false
   * if it couldn't (no voice for that language on this phone, or stopped).
   */
  @ReactMethod
  fun speak(text: String, lang: String, promise: Promise) {
    main.post {
      withTts {
        val engine = tts ?: return@withTts promise.resolve(false)
        val wanted = if (lang == "te") Locale("te", "IN") else Locale("en", "IN")
        val ok = engine.isLanguageAvailable(wanted) >= TextToSpeech.LANG_AVAILABLE
        if (!ok && lang == "te") return@withTts promise.resolve(false)
        engine.language = if (ok) wanted else Locale.ENGLISH
        // A touch higher and quicker: Melo is small and cheerful.
        engine.setPitch(1.25f)
        engine.setSpeechRate(1.05f)
        val id = UUID.randomUUID().toString()
        speaking[id] = promise
        if (engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) speaking.remove(id)?.resolve(false)
      }
    }
  }

  /** Whether this phone has a voice for `lang`, so the app can show the words only. */
  @ReactMethod
  fun canSpeak(lang: String, promise: Promise) {
    main.post {
      withTts {
        val engine = tts ?: return@withTts promise.resolve(false)
        val wanted = if (lang == "te") Locale("te", "IN") else Locale("en", "IN")
        promise.resolve(engine.isLanguageAvailable(wanted) >= TextToSpeech.LANG_AVAILABLE)
      }
    }
  }

  @ReactMethod
  fun stopSpeaking() {
    main.post { tts?.stop() }
  }

  // Required by NativeEventEmitter on the JS side.
  @ReactMethod
  fun addListener(eventName: String) {}

  @ReactMethod
  fun removeListeners(count: Int) {}

  override fun onHostResume() {}

  override fun onHostPause() {
    // Never keep the microphone open behind the user's back.
    main.post {
      if (recognizer != null) {
        recognizer?.cancel()
        recognizer?.destroy()
        recognizer = null
        emit("end")
      }
      tts?.stop()
    }
  }

  override fun onHostDestroy() {
    main.post {
      recognizer?.destroy()
      recognizer = null
      tts?.shutdown()
      tts = null
      ttsReady = false
    }
  }

  override fun invalidate() {
    onHostDestroy()
    super.invalidate()
  }
}
