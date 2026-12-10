package com.myapp

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.modules.network.OkHttpClientProvider
import java.net.Inet4Address
import java.net.InetAddress
import java.util.concurrent.TimeUnit
import okhttp3.Dns

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Restarts the JS in place so a theme change applies at once.
          add(AppReloadPackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    // React Native's HTTP client (used by fetch and by image loading) waits
    // forever to connect and tries IPv6 first. On networks that hand out
    // IPv6 but don't route it (common on home Wi-Fi), pictures from hosts
    // with IPv6 (BBC, The Hindu) never arrived. Try IPv4 first and give up
    // on an address after 10 s, so the next one is tried.
    OkHttpClientProvider.setOkHttpClientFactory {
      OkHttpClientProvider.createClientBuilder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .dns(Ipv4FirstDns)
        .build()
    }
    loadReactNative(this)
  }
}

/** The system's addresses for a host, IPv4 ones first. */
private object Ipv4FirstDns : Dns {
  override fun lookup(hostname: String): List<InetAddress> =
    Dns.SYSTEM.lookup(hostname).sortedBy { if (it is Inet4Address) 0 else 1 }
}
