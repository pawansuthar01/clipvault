package com.axros.app

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.os.Build
import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.PermissionAwareActivity
import com.facebook.react.modules.core.PermissionListener
import java.net.HttpURLConnection
import java.net.URL

class LocalNotificationModule(
  private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = "AxrosLocalNotifications"
  private val appLogoBitmap: Bitmap? by lazy { loadAppLogoBitmap() }

  @ReactMethod
  fun getPermissionStatus(promise: Promise) {
    promise.resolve(if (hasNotificationPermission()) "granted" else "denied")
  }

  @ReactMethod
  fun requestPermission(promise: Promise) {
    if (hasNotificationPermission()) {
      promise.resolve(true)
      return
    }

    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
      promise.resolve(true)
      return
    }

    val activity = currentActivity
    if (activity !is PermissionAwareActivity) {
      promise.resolve(false)
      return
    }

    activity.requestPermissions(
      arrayOf(Manifest.permission.POST_NOTIFICATIONS),
      NOTIFICATION_PERMISSION_REQUEST_CODE,
      PermissionListener { requestCode, _, grantResults ->
        if (requestCode != NOTIFICATION_PERMISSION_REQUEST_CODE) {
          return@PermissionListener false
        }

        val granted = grantResults.isNotEmpty() &&
          grantResults[0] == PackageManager.PERMISSION_GRANTED
        promise.resolve(granted)
        true
      }
    )
  }

  @ReactMethod
  fun showNotification(title: String, message: String, imageUrl: String, promise: Promise) {
    if (!hasNotificationPermission()) {
      promise.resolve(false)
      return
    }

    try {
      val notificationManager =
        reactContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      ensureChannel(notificationManager)

      val launchIntent = reactContext.packageManager.getLaunchIntentForPackage(reactContext.packageName)
      val pendingIntent = launchIntent?.let {
        PendingIntent.getActivity(
          reactContext,
          0,
          it,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
      }

      val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        Notification.Builder(reactContext, CHANNEL_ID)
      } else {
        @Suppress("DEPRECATION")
        Notification.Builder(reactContext)
      }

      val imageBitmap = loadNotificationImage(imageUrl)?.let { resizeNotificationBitmap(it) }
      val largeIconBitmap = appLogoBitmap
      val style = if (imageBitmap != null) {
        Notification.BigPictureStyle()
          .bigPicture(imageBitmap)
          .setBigContentTitle(title.ifBlank { "ClipVault" })
          .setSummaryText(message)
      } else {
        Notification.BigTextStyle().bigText(message)
      }

      val notification = builder
        .setSmallIcon(R.drawable.ic_stat_clipvault)
        .setColor(0xFFE53935.toInt())
        .setContentTitle(title.ifBlank { "ClipVault" })
        .setContentText(message)
        .setStyle(style)
        .setContentIntent(pendingIntent)
        .setAutoCancel(true)
        .setShowWhen(true)
        .setWhen(System.currentTimeMillis())
        .apply {
          largeIconBitmap?.let { setLargeIcon(it) }
          if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            @Suppress("DEPRECATION")
            setPriority(Notification.PRIORITY_DEFAULT)
          }
        }
        .build()

      notificationManager.notify(nextNotificationId(), notification)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("notification_failed", error.message, error)
    }
  }

  @ReactMethod
  fun showDownloadProgress(
    downloadId: String,
    title: String,
    progress: Double,
    message: String,
    promise: Promise
  ) {
    if (!hasNotificationPermission()) {
      promise.resolve(false)
      return
    }

    try {
      val notificationManager =
        reactContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      ensureChannel(notificationManager)

      val progressValue = progress.toInt().coerceIn(0, 100)
      val notification = baseNotificationBuilder(title.ifBlank { "Downloading media" }, message)
        .setProgress(100, progressValue, progressValue <= 0)
        .setOngoing(progressValue < 100)
        .setOnlyAlertOnce(true)
        .setAutoCancel(false)
        .build()

      notificationManager.notify(downloadNotificationId(downloadId), notification)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("download_notification_failed", error.message, error)
    }
  }

  @ReactMethod
  fun showDownloadComplete(downloadId: String, title: String, message: String, promise: Promise) {
    showDownloadFinished(downloadId, title.ifBlank { "Download complete" }, message, promise)
  }

  @ReactMethod
  fun showDownloadFailed(downloadId: String, title: String, message: String, promise: Promise) {
    showDownloadFinished(downloadId, title.ifBlank { "Download failed" }, message, promise)
  }

  private fun hasNotificationPermission(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
      return true
    }

    return reactContext.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) ==
      PackageManager.PERMISSION_GRANTED
  }

  private fun ensureChannel(notificationManager: NotificationManager) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      return
    }

    val existing = notificationManager.getNotificationChannel(CHANNEL_ID)
    if (existing != null) {
      return
    }

    val channel = NotificationChannel(
      CHANNEL_ID,
      "ClipVault Downloads",
      NotificationManager.IMPORTANCE_DEFAULT
    ).apply {
      description = "Download and admin notifications"
      enableVibration(true)
    }

    notificationManager.createNotificationChannel(channel)
  }

  private fun baseNotificationBuilder(title: String, message: String): Notification.Builder {
    val launchIntent = reactContext.packageManager.getLaunchIntentForPackage(reactContext.packageName)
    val pendingIntent = launchIntent?.let {
      PendingIntent.getActivity(
        reactContext,
        0,
        it,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }

    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(reactContext, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(reactContext)
    }

    val largeIconBitmap = appLogoBitmap
    return builder
      .setSmallIcon(R.drawable.ic_stat_clipvault)
      .setColor(0xFFE53935.toInt())
      .setContentTitle(title)
      .setContentText(message)
      .setStyle(Notification.BigTextStyle().bigText(message))
      .setContentIntent(pendingIntent)
      .setShowWhen(true)
      .setWhen(System.currentTimeMillis())
      .apply {
        largeIconBitmap?.let { setLargeIcon(it) }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
          @Suppress("DEPRECATION")
          setPriority(Notification.PRIORITY_DEFAULT)
        }
      }
  }

  private fun loadAppLogoBitmap(): Bitmap? {
    return try {
      val drawable = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
        reactContext.getDrawable(R.mipmap.ic_launcher)
      } else {
        @Suppress("DEPRECATION")
        reactContext.resources.getDrawable(R.mipmap.ic_launcher)
      } ?: return null

      val density = reactContext.resources.displayMetrics.density
      val size = (NOTIFICATION_LARGE_ICON_DP * density).toInt().coerceAtLeast(64)
      val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(bitmap)
      drawable.setBounds(0, 0, canvas.width, canvas.height)
      drawable.draw(canvas)
      bitmap
    } catch (_: Exception) {
      null
    }
  }

  private fun showDownloadFinished(downloadId: String, title: String, message: String, promise: Promise) {
    if (!hasNotificationPermission()) {
      promise.resolve(false)
      return
    }

    try {
      val notificationManager =
        reactContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      ensureChannel(notificationManager)

      val notification = baseNotificationBuilder(title, message)
        .setProgress(0, 0, false)
        .setOngoing(false)
        .setOnlyAlertOnce(false)
        .setAutoCancel(true)
        .build()

      notificationManager.notify(downloadNotificationId(downloadId), notification)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("download_notification_failed", error.message, error)
    }
  }

  private fun nextNotificationId(): Int {
    return (System.currentTimeMillis() % Int.MAX_VALUE).toInt()
  }

  private fun downloadNotificationId(downloadId: String): Int {
    return 100000 + (downloadId.hashCode() and 0x0FFFFFFF)
  }

  private fun loadNotificationImage(imageUrl: String): Bitmap? {
    val source = imageUrl.trim()
    if (source.isBlank()) return null
    if (source.startsWith("data:image/", ignoreCase = true)) {
      return decodeDataImage(source)
    }

    if (!source.startsWith("https://") && !source.startsWith("http://")) return null

    var connection: HttpURLConnection? = null
    return try {
      connection = URL(source).openConnection() as HttpURLConnection
      connection.connectTimeout = 4000
      connection.readTimeout = 5000
      connection.instanceFollowRedirects = true
      connection.useCaches = false
      val contentLength = connection.contentLengthLong
      if (contentLength > MAX_NOTIFICATION_IMAGE_BYTES) {
        return null
      }

      connection.inputStream.use { stream ->
        BitmapFactory.decodeStream(stream)
      }
    } catch (_: Exception) {
      null
    } finally {
      connection?.disconnect()
    }
  }

  private fun decodeDataImage(dataUrl: String): Bitmap? {
    return try {
      val commaIndex = dataUrl.indexOf(',')
      if (commaIndex <= 0) return null

      val base64Data = dataUrl.substring(commaIndex + 1).trim()
      val bytes = Base64.decode(base64Data, Base64.DEFAULT)
      if (bytes.size.toLong() > MAX_NOTIFICATION_IMAGE_BYTES) return null

      BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
    } catch (_: Exception) {
      null
    }
  }

  private fun resizeNotificationBitmap(bitmap: Bitmap): Bitmap {
    val width = bitmap.width
    val height = bitmap.height
    if (width <= 0 || height <= 0) return bitmap
    if (width <= MAX_NOTIFICATION_IMAGE_WIDTH && height <= MAX_NOTIFICATION_IMAGE_HEIGHT) {
      return bitmap
    }

    val ratio = minOf(
      MAX_NOTIFICATION_IMAGE_WIDTH.toFloat() / width.toFloat(),
      MAX_NOTIFICATION_IMAGE_HEIGHT.toFloat() / height.toFloat()
    )
    val targetWidth = (width * ratio).toInt().coerceAtLeast(1)
    val targetHeight = (height * ratio).toInt().coerceAtLeast(1)
    return Bitmap.createScaledBitmap(bitmap, targetWidth, targetHeight, true)
  }

  companion object {
    private const val CHANNEL_ID = "axros_downloads"
    private const val NOTIFICATION_PERMISSION_REQUEST_CODE = 8241
    private const val MAX_NOTIFICATION_IMAGE_BYTES = 4L * 1024L * 1024L
    private const val MAX_NOTIFICATION_IMAGE_WIDTH = 1024
    private const val MAX_NOTIFICATION_IMAGE_HEIGHT = 512
    private const val NOTIFICATION_LARGE_ICON_DP = 64f
  }
}
