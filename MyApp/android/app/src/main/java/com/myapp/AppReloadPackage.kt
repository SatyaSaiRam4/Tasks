package com.myapp

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

/** Memo's own native modules: the in-place reload, the home-screen widget, the tap sound, the rough location for the weather the Keystore-backed token store the full-screen alarm permission, Melo's ears and voice (speech recognition and text-to-speech) and the offline "Hey Melo" listener. */
class AppReloadPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(AppReloadModule(context), MemoWidgetModule(context), TapSoundModule(context), MemoLocationModule(context), MemoSecureStoreModule(context), MemoAlarmModule(context), MemoVoiceModule(context), MemoWakeModule(context))

  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
