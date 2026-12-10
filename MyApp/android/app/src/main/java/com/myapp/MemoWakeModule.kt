package com.myapp

import android.Manifest
import android.content.pm.PackageManager
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import org.json.JSONArray
import org.json.JSONObject
import org.vosk.LibVosk
import org.vosk.LogLevel
import org.vosk.Model
import org.vosk.Recognizer
import org.vosk.android.RecognitionListener
import org.vosk.android.SpeechService
import org.vosk.android.StorageService

/**
 * "Hey Melo": listens for Melo's name, fully offline on the phone (Vosk, with
 * a small Indian-English model in the app's assets; nothing is recorded or
 * sent anywhere). Only runs while the app asks (Memo open on its main tabs,
 * and the user said yes to "Hey Melo") and never in the background: it stops
 * when Memo is left and picks up again when Memo comes back.
 *
 * It only knows a few words (a grammar): Melo's name in its spellings, the
 * greetings before it, and some look-alike words ("hello", "yellow") so
 * ordinary talk isn't mistaken for his name. Events go out as "MemoWake":
 * {type: "wake"} when he's called, {type: "error", code} ("permission",
 * "model", "other").
 */
class MemoWakeModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context), LifecycleEventListener {
  override fun getName() = "MemoWake"

  private val main = Handler(Looper.getMainLooper())
  private var model: Model? = null
  private var loading = false
  private var service: SpeechService? = null
  /** What the app asked for; pausing in the background doesn't change it. */
  private var wanted = false
  private var inForeground = true

  init {
    context.addLifecycleEventListener(this)
    LibVosk.setLogLevel(LogLevel.WARNINGS)
  }

  private fun emit(type: String, code: String? = null) {
    if (!reactApplicationContext.hasActiveReactInstance()) return
    val map = Arguments.createMap().apply {
      putString("type", type)
      code?.let { putString("code", it) }
    }
    reactApplicationContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit("MemoWake", map)
  }

  @ReactMethod
  fun start() {
    main.post {
      wanted = true
      run()
    }
  }

  @ReactMethod
  fun stop() {
    main.post {
      wanted = false
      halt()
    }
  }

  private fun run() {
    if (!wanted || !inForeground || service != null) return
    if (ContextCompat.checkSelfPermission(reactApplicationContext, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
      emit("error", "permission")
      return
    }
    val m = model
    if (m == null) {
      if (loading) return
      loading = true
      // Copies the model out of the app's assets once (re-done after an update), then loads it.
      StorageService.unpack(
        reactApplicationContext,
        "vosk-en-in",
        "vosk-en-in",
        { loaded ->
          main.post {
            loading = false
            model = loaded
            run()
          }
        },
        { _ ->
          main.post {
            loading = false
            emit("error", "model")
          }
        },
      )
      return
    }
    try {
      val recognizer = Recognizer(m, SAMPLE_RATE, GRAMMAR)
      val s = SpeechService(recognizer, SAMPLE_RATE)
      service = s
      woke = false
      s.startListening(listener)
    } catch (e: Exception) {
      service = null
      emit("error", "other")
    }
  }

  private fun halt() {
    service?.let {
      it.stop()
      it.shutdown()
    }
    service = null
  }

  private val listener = object : RecognitionListener {
    // Partial results fire while the name is still being said, so Melo answers
    // straight away instead of waiting for the speaker to pause.
    override fun onPartialResult(hypothesis: String?) = check(hypothesis, "partial")
    override fun onResult(hypothesis: String?) = check(hypothesis, "text")
    override fun onFinalResult(hypothesis: String?) = check(hypothesis, "text")
    override fun onError(exception: Exception?) {
      main.post {
        halt()
        emit("error", "other")
      }
    }
    override fun onTimeout() {}
  }

  @Volatile private var woke = false

  private fun check(hypothesis: String?, field: String) {
    val text = try {
      JSONObject(hypothesis ?: "{}").optString(field)
    } catch (e: Exception) {
      ""
    }
    if (!woke && text.split(' ').any { it in NAMES }) {
      woke = true
      main.post {
        // Melo answers once; the app starts listening again when it's back on the tabs.
        wanted = false
        halt()
        emit("wake")
      }
    }
  }

  override fun onHostResume() {
    inForeground = true
    main.post { run() }
  }

  override fun onHostPause() {
    inForeground = false
    main.post { halt() }
  }

  override fun onHostDestroy() {
    main.post {
      halt()
      model?.close()
      model = null
    }
  }

  override fun invalidate() {
    onHostDestroy()
    super.invalidate()
  }

  // Required by NativeEventEmitter on the JS side.
  @ReactMethod
  fun addListener(eventName: String) {}

  @ReactMethod
  fun removeListeners(count: Int) {}

  companion object {
    private const val SAMPLE_RATE = 16000f
    /** How Melo's name comes out of the model. */
    private val NAMES = setOf("melo", "mello", "mellow")
    private val GRAMMAR: String = JSONArray(
      listOf(
        "hey melo", "ok melo", "okay melo", "yo melo", "hi melo", "melo",
        "hey mellow", "ok mellow", "mellow", "hey mello", "mello",
        // Look-alikes, so they aren't heard as his name.
        "hello", "yellow", "below", "fellow", "hey", "okay", "ok", "yo", "hi", "[unk]",
      ),
    ).toString()
  }
}
