package com.myapp

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

/** Memo's own native modules: the in-place reload, the home-screen widget, the tap sound, the rough location for the weather the Keystore-backed token store and the full-screen alarm permission. */
class AppReloadPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(AppReloadModule(context), MemoWidgetModule(context), TapSoundModule(context), MemoLocationModule(context), MemoSecureStoreModule(context), MemoAlarmModule(context))

  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
