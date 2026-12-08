package com.myapp

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Full-screen alarms. From Android 14, showing an alarm over the lock screen
 * (a full-screen intent) needs a permission that the user can turn off in
 * system settings; without it the alarm still rings, as a normal notification.
 */
class MemoAlarmModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName() = "MemoAlarm"

  @ReactMethod
  fun canUseFullScreenIntent(promise: Promise) {
    if (Build.VERSION.SDK_INT < 34) return promise.resolve(true)
    val manager = reactApplicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    promise.resolve(manager.canUseFullScreenIntent())
  }

  /** Opens Memo's "Full-screen notifications" switch (Android 14+), or its notification settings. */
  @ReactMethod
  fun openFullScreenIntentSettings(promise: Promise) {
    val pkg = reactApplicationContext.packageName
    val intent =
      if (Build.VERSION.SDK_INT >= 34) {
        Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:$pkg"))
      } else {
        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pkg)
      }
    try {
      reactApplicationContext.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      promise.resolve(true)
    } catch (e: Exception) {
      try {
        reactApplicationContext.startActivity(
          Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, pkg)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
        promise.resolve(true)
      } catch (e2: Exception) {
        promise.reject("E_SETTINGS", "Could not open settings", e2)
      }
    }
  }
}
