package com.netbridge.data.local

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "hotspot_sessions")
data class HotspotSessionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val ssid: String,
    val modeName: String,
    val startedAtEpochMs: Long,
    val endedAtEpochMs: Long?,
    val totalDownloadedBytes: Long,
    val totalUploadedBytes: Long,
    val peakClientCount: Int
)

@Entity(tableName = "device_history")
data class DeviceHistoryEntity(
    @PrimaryKey val deviceId: String,
    val ipAddress: String,
    val macAddress: String?,
    val displayName: String?,
    val interfaceName: String?,
    val firstSeenEpochMs: Long,
    val lastSeenEpochMs: Long,
    val discoverySourceName: String
)

@Entity(tableName = "traffic_samples")
data class TrafficSampleEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val sessionId: Long,
    val timestampEpochMs: Long,
    val downloadBytesPerSec: Long,
    val uploadBytesPerSec: Long
)

@Dao
interface HotspotSessionDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(session: HotspotSessionEntity): Long

    @Query(
        """
        UPDATE hotspot_sessions
        SET totalDownloadedBytes = :downloaded,
            totalUploadedBytes = :uploaded,
            peakClientCount = :peakClients,
            endedAtEpochMs = :endedAt
        WHERE id = :sessionId
        """
    )
    suspend fun updateSession(
        sessionId: Long,
        downloaded: Long,
        uploaded: Long,
        peakClients: Int,
        endedAt: Long?
    )

    @Query("SELECT * FROM hotspot_sessions ORDER BY startedAtEpochMs DESC LIMIT 50")
    fun observeRecentSessions(): Flow<List<HotspotSessionEntity>>

    @Query("DELETE FROM hotspot_sessions WHERE startedAtEpochMs < :olderThanEpochMs")
    suspend fun pruneOlderThan(olderThanEpochMs: Long)
}

@Dao
interface DeviceHistoryDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(devices: List<DeviceHistoryEntity>)

    @Query("SELECT * FROM device_history ORDER BY lastSeenEpochMs DESC LIMIT 100")
    fun observeHistory(): Flow<List<DeviceHistoryEntity>>

    @Query("DELETE FROM device_history")
    suspend fun clearAll()
}

@Dao
interface TrafficSampleDao {
    @Insert
    suspend fun insert(sample: TrafficSampleEntity)

    @Query("SELECT * FROM traffic_samples WHERE sessionId = :sessionId ORDER BY timestampEpochMs DESC LIMIT 120")
    fun observeForSession(sessionId: Long): Flow<List<TrafficSampleEntity>>

    @Query("DELETE FROM traffic_samples WHERE timestampEpochMs < :olderThanEpochMs")
    suspend fun pruneOlderThan(olderThanEpochMs: Long)
}

@Database(
    entities = [
        HotspotSessionEntity::class,
        DeviceHistoryEntity::class,
        TrafficSampleEntity::class
    ],
    version = 1,
    exportSchema = true
)
abstract class NetBridgeDatabase : RoomDatabase() {
    abstract fun hotspotSessionDao(): HotspotSessionDao
    abstract fun deviceHistoryDao(): DeviceHistoryDao
    abstract fun trafficSampleDao(): TrafficSampleDao

    companion object {
        private const val DB_NAME = "netbridge.db"

        fun create(context: Context): NetBridgeDatabase {
            return Room.databaseBuilder(
                context.applicationContext,
                NetBridgeDatabase::class.java,
                DB_NAME
            ).fallbackToDestructiveMigration().build()
        }
    }
}
