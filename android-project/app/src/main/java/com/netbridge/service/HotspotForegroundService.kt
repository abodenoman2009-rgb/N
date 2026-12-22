package com.netbridge.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import com.netbridge.NetBridgeApp
import com.netbridge.R
import com.netbridge.domain.model.HotspotState
import com.netbridge.network.SpeedMonitor
import com.netbridge.ui.MainActivity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Foreground Service keeping real TrafficStats monitoring and LocalOnlyHotspot lifecycle
 * active while the user switches away from NetBridge.
 */
class HotspotForegroundService : Service() {

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var monitorJob: Job? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var activeSessionId: Long? = null

    private val appContainer by lazy { (application as NetBridgeApp).container }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopHotspotAndSelf()
                return START_NOT_STICKY
            }
            ACTION_START -> {
                promoteToForeground(ssid = "Starting…", down = "—", up = "—")
                acquireWakeLock()
                startMonitoringSession()
            }
        }
        return START_STICKY
    }

    private fun startMonitoringSession() {
        if (monitorJob?.isActive == true) return
        appContainer.networkMonitorService.startMonitoring()

        monitorJob = serviceScope.launch {
            launch { appContainer.speedMonitor.monitorLoop(intervalMs = 1000L) }

            appContainer.hotspotController.state.collect { state ->
                when (state) {
                    is HotspotState.Active -> {
                        if (activeSessionId == null) {
                            activeSessionId = appContainer.statisticsRepository.startSession(
                                ssid = state.ssid,
                                mode = state.mode
                            )
                        }
                        val sessionId = activeSessionId
                        launch {
                            while (appContainer.hotspotController.state.value is HotspotState.Active) {
                                val traffic = appContainer.statisticsRepository.liveTraffic.value
                                val clients = appContainer.deviceRepository.liveDevices.value.size
                                if (sessionId != null) {
                                    appContainer.statisticsRepository.updateSession(
                                        sessionId = sessionId,
                                        downloaded = traffic.sessionDownloadedBytes ?: 0L,
                                        uploaded = traffic.sessionUploadedBytes ?: 0L,
                                        peakClients = clients
                                    )
                                }
                                appContainer.deviceRepository.refreshDevices()
                                updateNotification(
                                    ssid = state.ssid,
                                    down = SpeedMonitor.formatRate(traffic.downloadBytesPerSec),
                                    up = SpeedMonitor.formatRate(traffic.uploadBytesPerSec)
                                )
                                delay(2000L)
                            }
                        }
                    }
                    is HotspotState.Idle,
                    is HotspotState.Error -> {
                        finalizeSession()
                        stopForeground(STOP_FOREGROUND_REMOVE)
                        stopSelf()
                    }
                    else -> Unit
                }
            }
        }
    }

    private suspend fun finalizeSession() {
        val sessionId = activeSessionId ?: return
        val traffic = appContainer.statisticsRepository.liveTraffic.value
        val clients = appContainer.deviceRepository.liveDevices.value.size
        appContainer.statisticsRepository.endSession(
            sessionId = sessionId,
            downloaded = traffic.sessionDownloadedBytes ?: 0L,
            uploaded = traffic.sessionUploadedBytes ?: 0L,
            peakClients = clients
        )
        activeSessionId = null
    }

    private fun stopHotspotAndSelf() {
        appContainer.hotspotController.stopHotspot()
        serviceScope.launch {
            finalizeSession()
            releaseWakeLock()
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
        }
    }

    private fun promoteToForeground(ssid: String, down: String, up: String) {
        val notification = buildNotification(ssid, down, up)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun updateNotification(ssid: String, down: String, up: String) {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(NOTIFICATION_ID, buildNotification(ssid, down, up))
    }

    private fun buildNotification(ssid: String, down: String, up: String): Notification {
        val openIntent = Intent(this, MainActivity::class.java).let { intent ->
            PendingIntent.getActivity(
                this,
                0,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }
        val stopIntent = Intent(this, HotspotForegroundService::class.java).apply {
            action = ACTION_STOP
        }.let { intent ->
            PendingIntent.getService(
                this,
                1,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.stat_sys_tether_wifi)
            .setContentTitle(getString(R.string.notif_title_active))
            .setContentText(getString(R.string.notif_body_format, ssid, down, up))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(openIntent)
            .addAction(0, getString(R.string.action_stop_hotspot), stopIntent)
            .build()
    }

    private fun acquireWakeLock() {
        if (wakeLock?.isHeld == true) return
        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "NetBridge::HotspotWakeLock")
            .apply { acquire(4 * 60 * 60 * 1000L) }
    }

    private fun releaseWakeLock() {
        wakeLock?.takeIf { it.isHeld }?.release()
        wakeLock = null
    }

    override fun onDestroy() {
        monitorJob?.cancel()
        releaseWakeLock()
        serviceScope.cancel()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        const val CHANNEL_ID = "netbridge_hotspot_channel"
        const val NOTIFICATION_ID = 4102
        const val ACTION_START = "com.netbridge.action.START_HOTSPOT_SERVICE"
        const val ACTION_STOP = "com.netbridge.action.STOP_HOTSPOT_SERVICE"

        fun createNotificationChannel(context: Context) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    context.getString(R.string.notif_channel_name),
                    NotificationManager.IMPORTANCE_LOW
                ).apply {
                    description = context.getString(R.string.notif_channel_desc)
                }
                manager.createNotificationChannel(channel)
            }
        }

        fun start(context: Context) {
            val intent = Intent(context, HotspotForegroundService::class.java).apply {
                action = ACTION_START
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stop(context: Context) {
            val intent = Intent(context, HotspotForegroundService::class.java).apply {
                action = ACTION_STOP
            }
            context.startService(intent)
        }
    }
}
