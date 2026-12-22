package com.netbridge.network

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import com.netbridge.domain.model.UpstreamConnectionState
import com.netbridge.domain.model.UpstreamTransport
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Monitors real upstream internet connectivity using ConnectivityManager.NetworkCallback.
 * Tracks validated internet reachability and automatic recovery transitions.
 */
class NetworkMonitorService(context: Context) {

    private val connectivityManager =
        context.applicationContext.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager

    private val _upstreamState = MutableStateFlow(readCurrentState(isRecovering = false))
    val upstreamState: StateFlow<UpstreamConnectionState> = _upstreamState.asStateFlow()

    private var isRegistered = false

    private val callback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) {
            _upstreamState.value = readCurrentState(isRecovering = false)
        }

        override fun onCapabilitiesChanged(network: Network, capabilities: NetworkCapabilities) {
            val validated = capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
            val transport = mapTransport(capabilities)
            _upstreamState.value = UpstreamConnectionState(
                isConnected = true,
                isInternetValidated = validated,
                transport = transport,
                isRecovering = !validated,
                lastChangedEpochMs = System.currentTimeMillis()
            )
        }

        override fun onLost(network: Network) {
            _upstreamState.value = readCurrentState(isRecovering = true)
        }
    }

    fun startMonitoring() {
        if (isRegistered) return
        val request = NetworkRequest.Builder()
            .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .build()
        runCatching {
            connectivityManager.registerNetworkCallback(request, callback)
            isRegistered = true
            _upstreamState.value = readCurrentState(isRecovering = false)
        }
    }

    fun stopMonitoring() {
        if (!isRegistered) return
        runCatching { connectivityManager.unregisterNetworkCallback(callback) }
        isRegistered = false
    }

    fun refreshNow() {
        _upstreamState.value = readCurrentState(isRecovering = false)
    }

    private fun readCurrentState(isRecovering: Boolean): UpstreamConnectionState {
        val activeNetwork = connectivityManager.activeNetwork
        val capabilities = activeNetwork?.let { connectivityManager.getNetworkCapabilities(it) }
        val connected = capabilities != null
        val validated = capabilities?.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true
        return UpstreamConnectionState(
            isConnected = connected,
            isInternetValidated = validated,
            transport = capabilities?.let(::mapTransport) ?: UpstreamTransport.NONE,
            isRecovering = isRecovering && !connected,
            lastChangedEpochMs = System.currentTimeMillis()
        )
    }

    private fun mapTransport(capabilities: NetworkCapabilities): UpstreamTransport {
        return when {
            capabilities.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> UpstreamTransport.CELLULAR
            capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> UpstreamTransport.WIFI
            capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> UpstreamTransport.ETHERNET
            else -> UpstreamTransport.OTHER
        }
    }
}
