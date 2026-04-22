package com.myapp.services

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.myapp.R

class ForegroundService : Service() {

  private val CHANNEL_ID = "RemoteClientForeground"
  private val NOTIFICATION_ID = 1

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    createNotificationChannel()
    
    val notificationText = intent?.getStringExtra("notificationText") ?: "Remote Client Active"
    val notification = createNotification(notificationText)
    
    startForeground(NOTIFICATION_ID, notification)
    
    // Keep service alive
    return START_STICKY
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val serviceChannel = NotificationChannel(
        CHANNEL_ID,
        "Remote Client Service",
        NotificationManager.IMPORTANCE_LOW
      ).apply {
        description = "Keeps remote client ready for connections"
        setShowBadge(false)
      }
      
      val manager = getSystemService(NotificationManager::class.java)
      manager.createNotificationChannel(serviceChannel)
    }
  }

  private fun createNotification(text: String): Notification {
    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setContentTitle("Remote Client")
      .setContentText(text)
      .setSmallIcon(R.mipmap.ic_launcher)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setOngoing(true)
      .build()
  }

  override fun onDestroy() {
    super.onDestroy()
    stopForeground(true)
  }
}

