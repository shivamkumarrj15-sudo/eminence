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
 * Captures scaled live screen JPEG frames via MediaProjection at adaptive intervals.
 */
class ScreenCaptureManager(
    private val context: Context,
    private val onFrameCaptured: (ByteArray) -> Unit
) {
    private var mediaProjection: MediaProjection? = null
    private var virtualDisplay: VirtualDisplay? = null
    private var imageReader: ImageReader? = null
    private var captureThread: HandlerThread? = null
    private var captureHandler: Handler? = null

    @Volatile
    private var lastFrameSentMs = 0L

    @Volatile
    private var lastFrameSignature = 0L

    fun start(resultCode: Int, data: Intent) {
        stop()

        val manager = context.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
        val projection = manager.getMediaProjection(resultCode, data) ?: return
        mediaProjection = projection

        val metrics = context.resources.displayMetrics
        val targetWidth = 720
        val scale = targetWidth.toFloat() / metrics.widthPixels.coerceAtLeast(1)
        val targetHeight = (metrics.heightPixels * scale).toInt().coerceAtLeast(1)

        captureThread = HandlerThread("SkydiveScreenCapture").apply { start() }
        captureHandler = Handler(captureThread!!.looper)

        val reader = ImageReader.newInstance(targetWidth, targetHeight, PixelFormat.RGBA_8888, 2)
        imageReader = reader

        reader.setOnImageAvailableListener({ r ->
            val image = r.acquireLatestImage() ?: return@setOnImageAvailableListener
            try {
                val now = System.currentTimeMillis()
                // Throttle frames to ~1.2 FPS max to keep Gemini Live bandwidth responsive
                if (now - lastFrameSentMs < 850L) return@setOnImageAvailableListener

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

                val sig = computeQuickSignature(croppedBitmap)
                // Send if screen changed OR heartbeat every 4 seconds
                if (sig != lastFrameSignature || (now - lastFrameSentMs) > 4000L) {
                    val out = ByteArrayOutputStream()
                    croppedBitmap.compress(Bitmap.CompressFormat.JPEG, 70, out)
                    lastFrameSignature = sig
                    lastFrameSentMs = now
                    onFrameCaptured(out.toByteArray())
                }
                croppedBitmap.recycle()
            } finally {
                image.close()
            }
        }, captureHandler)

        virtualDisplay = projection.createVirtualDisplay(
            "SkydiveScreenDisplay",
            targetWidth,
            targetHeight,
            metrics.densityDpi,
            DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
            reader.surface,
            null,
            captureHandler
        )

        AgentStateHub.setScreenCaptureActive(true)
        AgentStateHub.log("Screen", "Live screen capture started (${targetWidth}x${targetHeight})")
    }

    private fun computeQuickSignature(bitmap: Bitmap): Long {
        var hash = 17L
        val stepX = (bitmap.width / 8).coerceAtLeast(1)
        val stepY = (bitmap.height / 12).coerceAtLeast(1)
        var y = 0
        while (y < bitmap.height) {
            var x = 0
            while (x < bitmap.width) {
                hash = 31L * hash + bitmap.getPixel(x, y)
                x += stepX
            }
            y += stepY
        }
        return hash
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
        AgentStateHub.setScreenCaptureActive(false)
    }
}
