package com.skydive.pro.service

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Handler
import android.os.HandlerThread
import com.skydive.pro.state.AgentStateHub
import java.io.ByteArrayOutputStream

/**
 * Captures scaled live screen JPEG frames via MediaProjection and keeps
 * the freshest JPEG buffer available for Freefall planning turns.
 */
class ScreenCaptureManager(
    private val context: Context
) {
    private var mediaProjection: MediaProjection? = null
    private var virtualDisplay: VirtualDisplay? = null
    private var imageReader: ImageReader? = null
    private var captureThread: HandlerThread? = null
    private var captureHandler: Handler? = null

    @Volatile
    private var lastCaptureMs = 0L

    @Volatile
    private var latestJpeg: ByteArray? = null

    fun getLatestFrame(): ByteArray? = latestJpeg

    fun start(resultCode: Int, data: Intent) {
        stop()

        val manager = context.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
        val projection = manager.getMediaProjection(resultCode, data) ?: return
        mediaProjection = projection

        val metrics = context.resources.displayMetrics
        val targetWidth = 720
        val scale = targetWidth.toFloat() / metrics.widthPixels.coerceAtLeast(1)
        val targetHeight = (metrics.heightPixels * scale).toInt().coerceAtLeast(1)

        captureThread = HandlerThread("FreefallScreenCapture").apply { start() }
        captureHandler = Handler(captureThread!!.looper)

        val reader = ImageReader.newInstance(targetWidth, targetHeight, PixelFormat.RGBA_8888, 2)
        imageReader = reader

        reader.setOnImageAvailableListener({ r ->
            val image = r.acquireLatestImage() ?: return@setOnImageAvailableListener
            try {
                val now = System.currentTimeMillis()
                if (now - lastCaptureMs < 450L) return@setOnImageAvailableListener

                val plane = image.planes[0]
                val buffer = plane.buffer
                val pixelStride = plane.pixelStride
                val rowStride = plane.rowStride
                val rowPadding = rowStride - pixelStride * targetWidth

                val paddedBitmap = Bitmap.createBitmap(
                    targetWidth + rowPadding / pixelStride,
                    targetHeight,
                    Bitmap.Config.ARGB_8888
                )
                paddedBitmap.copyPixelsFromBuffer(buffer)

                val croppedBitmap = Bitmap.createBitmap(paddedBitmap, 0, 0, targetWidth, targetHeight)
                if (paddedBitmap != croppedBitmap) paddedBitmap.recycle()

                val out = ByteArrayOutputStream()
                croppedBitmap.compress(Bitmap.CompressFormat.JPEG, 72, out)
                croppedBitmap.recycle()

                latestJpeg = out.toByteArray()
                lastCaptureMs = now
            } finally {
                image.close()
            }
        }, captureHandler)

        virtualDisplay = projection.createVirtualDisplay(
            "FreefallScreenDisplay",
            targetWidth,
            targetHeight,
            metrics.densityDpi,
            DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
            reader.surface,
            null,
            captureHandler
        )

        AgentStateHub.setScreenCaptureActive(true)
        AgentStateHub.log("Screen", "Screen capture active (${targetWidth}x${targetHeight})")
    }

    fun stop() {
        virtualDisplay?.release()
        virtualDisplay = null
        imageReader?.close()
        imageReader = null
        mediaProjection?.stop()
        mediaProjection = null
        captureThread?.quitSafely()
        captureThread = null
        captureHandler = null
        latestJpeg = null
        AgentStateHub.setScreenCaptureActive(false)
    }
}
