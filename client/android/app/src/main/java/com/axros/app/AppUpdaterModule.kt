package com.axros.app

import android.app.DownloadManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInfo
import android.net.Uri
import android.os.Build
import android.os.Environment
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.concurrent.ConcurrentHashMap

class AppUpdaterModule(
  private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {
  private val pendingDownloads = ConcurrentHashMap<Long, String>()
  private var receiverRegistered = false

  override fun getName(): String = "AxrosAppUpdater"

  @ReactMethod
  fun getBuildInfo(promise: Promise) {
    try {
      val packageInfo = getPackageInfo()
      val versionCode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        packageInfo.longVersionCode
      } else {
        @Suppress("DEPRECATION")
        packageInfo.versionCode.toLong()
      }

      val result = Arguments.createMap().apply {
        putString("packageName", reactContext.packageName)
        putString("versionName", packageInfo.versionName ?: "")
        putDouble("versionCode", versionCode.toDouble())
      }
      promise.resolve(result)
    } catch (error: Exception) {
      promise.reject("BUILD_INFO_FAILED", error.message, error)
    }
  }

  @ReactMethod
  fun downloadAndInstall(downloadUrl: String, fileName: String, promise: Promise) {
    try {
      val uri = Uri.parse(downloadUrl)
      if (uri.scheme != "http" && uri.scheme != "https") {
        promise.reject("INVALID_UPDATE_URL", "Update URL must use http or https.")
        return
      }

      registerReceiverIfNeeded()

      val safeFileName = fileName.ifBlank { "ClipVault-update.apk" }
        .replace(Regex("[^A-Za-z0-9._-]"), "-")
      val request = DownloadManager.Request(uri)
        .setTitle("ClipVault update")
        .setDescription("Downloading the latest app version")
        .setMimeType(APK_MIME_TYPE)
        .setAllowedOverMetered(true)
        .setAllowedOverRoaming(true)
        .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
        .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, safeFileName)

      val manager = reactContext.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
      val downloadId = manager.enqueue(request)
      pendingDownloads[downloadId] = safeFileName
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("UPDATE_DOWNLOAD_FAILED", error.message, error)
    }
  }

  override fun invalidate() {
    super.invalidate()
    unregisterReceiver()
  }

  private val downloadReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) {
      if (intent?.action != DownloadManager.ACTION_DOWNLOAD_COMPLETE) {
        return
      }

      val downloadId = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L)
      pendingDownloads.remove(downloadId) ?: return

      try {
        val manager = reactContext.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        val status = queryDownloadStatus(manager, downloadId)
        if (status != DownloadManager.STATUS_SUCCESSFUL) {
          return
        }

        openInstaller(manager, downloadId)
      } catch (_: Exception) {
      } finally {
        if (pendingDownloads.isEmpty()) {
          unregisterReceiver()
        }
      }
    }
  }

  private fun getPackageInfo(): PackageInfo {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      reactContext.packageManager.getPackageInfo(
        reactContext.packageName,
        android.content.pm.PackageManager.PackageInfoFlags.of(0)
      )
    } else {
      @Suppress("DEPRECATION")
      reactContext.packageManager.getPackageInfo(reactContext.packageName, 0)
    }
  }

  private fun queryDownloadStatus(manager: DownloadManager, downloadId: Long): Int {
    val query = DownloadManager.Query().setFilterById(downloadId)
    manager.query(query)?.use { cursor ->
      if (cursor.moveToFirst()) {
        val statusIndex = cursor.getColumnIndex(DownloadManager.COLUMN_STATUS)
        if (statusIndex >= 0) {
          return cursor.getInt(statusIndex)
        }
      }
    }

    return DownloadManager.STATUS_FAILED
  }

  private fun openInstaller(manager: DownloadManager, downloadId: Long) {
    val apkUri = manager.getUriForDownloadedFile(downloadId)
      ?: throw IllegalStateException("Downloaded APK file is unavailable.")

    val installIntent = Intent(Intent.ACTION_VIEW).apply {
      setDataAndType(apkUri, APK_MIME_TYPE)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }

    reactContext.startActivity(installIntent)
  }

  private fun registerReceiverIfNeeded() {
    if (receiverRegistered) {
      return
    }

    val filter = IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      reactContext.registerReceiver(downloadReceiver, filter, Context.RECEIVER_EXPORTED)
    } else {
      @Suppress("DEPRECATION")
      reactContext.registerReceiver(downloadReceiver, filter)
    }
    receiverRegistered = true
  }

  private fun unregisterReceiver() {
    if (!receiverRegistered) {
      return
    }

    try {
      reactContext.unregisterReceiver(downloadReceiver)
    } catch (_: Exception) {
    } finally {
      receiverRegistered = false
    }
  }

  companion object {
    private const val APK_MIME_TYPE = "application/vnd.android.package-archive"
  }
}
