package com.axros.app

import android.app.DownloadManager
import android.content.BroadcastReceiver
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileInputStream
import java.util.concurrent.ConcurrentHashMap

class GallerySaveModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {
  private data class PendingRemoteSave(
    val promise: Promise,
    val fileName: String,
    val mimeType: String,
    val publicDirectory: String,
    val relativePath: String,
    val filePath: String
  )

  private val pendingRemoteSaves = ConcurrentHashMap<Long, PendingRemoteSave>()
  private var receiverRegistered = false

  override fun getName(): String = "GallerySave"

  @ReactMethod
  fun fileExists(uri: String, promise: Promise) {
    try {
      val parsedUri = Uri.parse(uri)
      val exists = if (parsedUri.scheme == "content") {
        try {
          reactContext.contentResolver.openFileDescriptor(parsedUri, "r")?.use { true } ?: false
        } catch (_: Exception) {
          false
        }
      } else {
        val path = parsedUri.path ?: uri.removePrefix("file://")
        File(path).exists()
      }

      promise.resolve(exists)
    } catch (_: Exception) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun saveFile(localUri: String, fileName: String, mimeType: String, promise: Promise) {
    var outputUri: Uri? = null

    try {
      val resolver = reactContext.contentResolver
      val isAudio = mimeType.startsWith("audio/")
      val collection = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
      } else {
        MediaStore.Files.getContentUri("external")
      }

      val displayName = fileName.ifBlank { if (isAudio) "axros-audio.mp3" else "axros-video.mp4" }
      val publicDirectory = Environment.DIRECTORY_DOWNLOADS
      val albumName = "ClipVault"
      val legacyFile = File(
        Environment.getExternalStoragePublicDirectory(publicDirectory),
        "$albumName/$displayName"
      )
      val values = ContentValues().apply {
        put(MediaStore.MediaColumns.DISPLAY_NAME, displayName)
        put(MediaStore.MediaColumns.MIME_TYPE, mimeType)
        put(MediaStore.MediaColumns.DATE_ADDED, System.currentTimeMillis() / 1000)
        put(MediaStore.MediaColumns.DATE_MODIFIED, System.currentTimeMillis() / 1000)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          put(MediaStore.MediaColumns.RELATIVE_PATH, "$publicDirectory/$albumName")
          put(MediaStore.MediaColumns.IS_PENDING, 1)
        } else {
          val directory = legacyFile.parentFile
            ?: throw IllegalStateException("Downloads directory is unavailable.")
          if (!directory.exists()) {
            directory.mkdirs()
          }
          put(MediaStore.MediaColumns.DATA, legacyFile.absolutePath)
        }
      }

      outputUri = resolver.insert(collection, values)
        ?: throw IllegalStateException("Download file could not be created.")

      val inputUri = Uri.parse(localUri)
      val inputStream = if (inputUri.scheme == "content") {
        resolver.openInputStream(inputUri)
      } else {
        val path = inputUri.path ?: localUri.removePrefix("file://")
        FileInputStream(File(path))
      } ?: throw IllegalStateException("Downloaded file could not be opened.")

      inputStream.use { input ->
        resolver.openOutputStream(outputUri)?.use { output ->
          input.copyTo(output)
        } ?: throw IllegalStateException("Download output stream could not be opened.")
      }

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        values.clear()
        values.put(MediaStore.MediaColumns.IS_PENDING, 0)
        resolver.update(outputUri, values, null, null)
      } else {
        reactContext.sendBroadcast(
          Intent(Intent.ACTION_MEDIA_SCANNER_SCAN_FILE, Uri.fromFile(legacyFile))
        )
        MediaScannerConnection.scanFile(
          reactContext,
          arrayOf(legacyFile.absolutePath),
          arrayOf(mimeType),
          null
        )
      }

      val result = Arguments.createMap().apply {
        putString("galleryUri", outputUri.toString())
        putString("downloadUri", outputUri.toString())
        putString("album", albumName)
        putString("fileName", displayName)
        putString("mimeType", mimeType)
        putString("downloadPath", "$publicDirectory/$albumName/$displayName")
        putString("path", "$publicDirectory/$albumName/$displayName")
      }

      promise.resolve(result)
    } catch (error: Exception) {
      outputUri?.let {
        try {
          reactContext.contentResolver.delete(it, null, null)
        } catch (_: Exception) {
        }
      }
      promise.reject("DOWNLOAD_SAVE_FAILED", error.message ?: "Failed to save media to Downloads.", error)
    }
  }

  @ReactMethod
  fun saveRemoteFile(downloadUrl: String, fileName: String, mimeType: String, promise: Promise) {
    try {
      val uri = Uri.parse(downloadUrl)
      if (uri.scheme != "http" && uri.scheme != "https") {
        promise.reject("INVALID_DOWNLOAD_URL", "Download URL must use http or https.")
        return
      }

      val safeFileName = fileName.ifBlank { if (mimeType.startsWith("audio/")) "clipvault-audio.mp3" else "clipvault-video.mp4" }
        .replace(Regex("[\\\\/:*?\"<>|]"), "-")
      val publicDirectory = if (mimeType.startsWith("audio/")) {
        Environment.DIRECTORY_MUSIC
      } else {
        Environment.DIRECTORY_MOVIES
      }
      val relativePath = "ClipVault/$safeFileName"
      val filePath = "$publicDirectory/$relativePath"
      val request = DownloadManager.Request(uri)
        .setTitle(safeFileName)
        .setDescription("Saving to phone")
        .setMimeType(mimeType)
        .setAllowedOverMetered(true)
        .setAllowedOverRoaming(true)
        .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
        .setDestinationInExternalPublicDir(publicDirectory, relativePath)

      val manager = reactContext.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
      registerReceiverIfNeeded()
      val downloadId = manager.enqueue(request)
      pendingRemoteSaves[downloadId] = PendingRemoteSave(
        promise = promise,
        fileName = safeFileName,
        mimeType = mimeType,
        publicDirectory = publicDirectory,
        relativePath = relativePath,
        filePath = filePath
      )
    } catch (error: Exception) {
      promise.reject("REMOTE_SAVE_FAILED", error.message ?: "Failed to start saving media.", error)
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
      val pending = pendingRemoteSaves.remove(downloadId) ?: return

      try {
        val manager = reactContext.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        val status = queryDownloadStatus(manager, downloadId)
        if (status != DownloadManager.STATUS_SUCCESSFUL) {
          pending.promise.reject("REMOTE_SAVE_FAILED", "Android download manager did not finish saving the file.")
          return
        }

        val savedFile = File(
          Environment.getExternalStoragePublicDirectory(pending.publicDirectory),
          pending.relativePath
        )
        val downloadedUri = manager.getUriForDownloadedFile(downloadId)
          ?: Uri.fromFile(savedFile)
        scanSavedFile(pending)

        val result = Arguments.createMap().apply {
          putString("galleryUri", Uri.fromFile(savedFile).toString())
          putString("downloadUri", downloadedUri.toString())
          putString("album", "ClipVault")
          putString("fileName", pending.fileName)
          putString("mimeType", pending.mimeType)
          putString("downloadPath", pending.filePath)
          putString("path", pending.filePath)
        }
        pending.promise.resolve(result)
      } catch (error: Exception) {
        pending.promise.reject("REMOTE_SAVE_FAILED", error.message ?: "Failed to finish saving media.", error)
      } finally {
        if (pendingRemoteSaves.isEmpty()) {
          unregisterReceiver()
        }
      }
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

  private fun scanSavedFile(pending: PendingRemoteSave) {
    val file = File(
      Environment.getExternalStoragePublicDirectory(pending.publicDirectory),
      pending.relativePath
    )
    MediaScannerConnection.scanFile(
      reactContext,
      arrayOf(file.absolutePath),
      arrayOf(pending.mimeType),
      null
    )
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
}
