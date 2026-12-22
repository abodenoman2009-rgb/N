package com.netbridge

import android.app.Application
import com.netbridge.di.AppContainer
import com.netbridge.service.HotspotForegroundService

class NetBridgeApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
        HotspotForegroundService.createNotificationChannel(this)
    }
}
