package com.skydive.pro.service

import android.app.Activity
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
import androidx.core.app.NotificationCompat
import com.skydive.pro.MainActivity
import com.skydive.pro.brain.AudioIoManager
import com.skydive.pro.brain.GeminiLiveClient
import com.skydive.pro.brain.IntentAccelerator
import com.skydive.pro.brain.SafetyGuard
import com.skydive.pro.state.AgentStateHub
import com.skydive.pro.state.AgentStatus
import com.skydive.pro.state.AnnotationTarget
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import org.json.JSONObject

/**
 * Foreground orchestrator connecting live screen capture, full-duplex voice,
 * Gemini Live WebSocket brain, Accessibility gestures, and Safety Guard.
 */
class SkydiveAgentService : Service() {

    companion object {
        private const val CHANNEL_ID = "skydive_agent_channel"
        private const val NOTIFICATION_ID = 7001

        private const val ACTION_START = "com.skydive.pro.action.START"
        private const val ACTION_STOP = "com.skydive.pro.action.STOP"
        private const val ACTION_TEXT_COMMAND = "com.skydive.pro.action.TEXT_COMMAND"

        private const val EXTRA_API_KEY = "api_key"
        private const val EXTRA_MODEL = "model"
        private const val EXTRA_RESULT_CODE = "result_code"
        private const val EXTRA_PROJECTION_DATA = "projection_data"
        private const val EXTRA_COMMAND_TEXT = "command_text"

        fun startSession(
            context: Context,
            apiKey: String,
            model: String,
            projectionResultCode: Int,
            projectionData: Intent
        ) {
            val intent = Intent(context, SkydiveAgentService::class.java).apply {
                action = ACTION_START
                putExtra(EXTRA_API_KEY, apiKey)
                putExtra(EXTRA_MODEL, model)
                putExtra(EXTRA_RESULT_CODE, projectionResultCode)
                putExtra(EXTRA_PROJECTION_DATA, projectionData)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun sendTextCommand(context: Context, text: String) {
            val intent = Intent(context, SkydiveAgentService::class.java).apply {
                action = ACTION_TEXT_COMMAND
                putExtra(EXTRA_COMMAND_TEXT, text)
            }
            context.startService(intent)
        }

        fun emergencyStop(context: Context) {
            val intent = Intent(context, SkydiveAgentService::class.java).apply {
                action = ACTION_STOP
            }
            context.startService(intent)
        }
    }

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var liveClient: GeminiLiveClient? = null
    private var audioIo: AudioIoManager? = null
    private var screenCapture: ScreenCaptureManager? = null

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START -> handleStart(intent)
            ACTION_TEXT_COMMAND -> {
                val cmd = intent.getStringExtra(EXTRA_COMMAND_TEXT).orEmpty()
                liveClient?.sendTextCommand(cmd)
            }
            ACTION_STOP -> stopAllAndSelf()
        }
        return START_NOT_STICKY
    }

    private fun handleStart(intent: Intent) {
        val apiKey = intent.getStringExtra(EXTRA_API_KEY).orEmpty()
        val model = intent.getStringExtra(EXTRA_MODEL).orEmpty().ifBlank { "models/gemini-3.8-live" }
        val resultCode = intent.getIntExtra(EXTRA_RESULT_CODE, Activity.RESULT_CANCELED)
        val projectionData: Intent? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            intent.getParcelableExtra(EXTRA_PROJECTION_DATA, Intent::class.java)
        } else {
            @Suppress("DEPRECATION")
            intent.getParcelableExtra(EXTRA_PROJECTION_DATA)
        }

        if (apiKey.isBlank() || resultCode != Activity.RESULT_OK || projectionData == null) {
            AgentStateHub.log("Agent", "Missing API key or Screen Capture permission", isWarning = true)
            stopSelf()
            return
        }

        startForegroundWithType(buildNotification("Skydive Pro active — tap STOP to pause"))
        AgentStateHub.setSessionRunning(true)

        if (android.provider.Settings.canDrawOverlays(this)) {
            startService(Intent(this, SkydiveOverlayService::class.java))
        }

        val metrics = resources.displayMetrics
        val client = GeminiLiveClient(
            scope = serviceScope,
            onReady = {
                audioIo?.start()
                screenCapture?.start(resultCode, projectionData)
            },
            onAudioOutput = { pcm24k ->
                audioIo?.playPcm24k(pcm24k)
            },
            onInterrupted = {
                audioIo?.clearPlaybackOnBargeIn()
            },
            onToolCall = { _, name, args ->
                executeTool(name, args)
            }
        )
        liveClient = client

        audioIo = AudioIoManager(serviceScope) { pcm16k ->
            client.sendAudioChunk(pcm16k)
        }

        screenCapture = ScreenCaptureManager(this) { jpegBytes ->
            client.sendScreenFrame(jpegBytes)
        }

        client.connect(apiKey, model, metrics.widthPixels, metrics.heightPixels)
    }

    private suspend fun executeTool(name: String, args: JSONObject): String {
        val a11y = SkydiveAccessibilityService.instance
        val uiSummary = a11y?.dumpUiTreeSummary() ?: ""
        val currentPkg = AgentStateHub.state.value.currentPackage

        // Proactive guard before physical touch/type actions
        if (name in setOf("tap_screen", "tap_element", "type_text", "swipe_screen")) {
            val allowed = SafetyGuard.checkAndConfirmIfSensitive(
                actionName = name,
                actionDetail = args.toString(),
                currentPackage = currentPkg,
                uiSummary = uiSummary
            )
            if (!allowed) {
                AgentStateHub.setStatus(AgentStatus.LISTENING, "Listening")
                return "Action blocked by SafetyGuard on sensitive screen."
            }
        }

        AgentStateHub.setStatus(AgentStatus.ACTING, "Acting: $name")
        val result = when (name) {
            "get_ui_tree" -> {
                if (a11y == null) "Error: Accessibility Service is not enabled."
                else uiSummary
            }
            "tap_element" -> {
                val query = args.optString("query")
                val ok = a11y?.findAndTapByText(query) ?: false
                AgentStateHub.log("Action", "tap_element(\"$query\") -> $ok")
                if (ok) "Tapped element matching '$query'" else "Element '$query' not found or Accessibility off"
            }
            "tap_screen" -> {
                val x = args.optDouble("x", 0.0).toFloat()
                val y = args.optDouble("y", 0.0).toFloat()
                val ok = a11y?.tap(x, y) ?: false
                AgentStateHub.log("Action", "tap(${x.toInt()}, ${y.toInt()}) -> $ok")
                if (ok) "Tapped ($x, $y)" else "Tap failed (check Accessibility Service)"
            }
            "swipe_screen" -> {
                val x1 = args.optDouble("x1", 0.0).toFloat()
                val y1 = args.optDouble("y1", 0.0).toFloat()
                val x2 = args.optDouble("x2", 0.0).toFloat()
                val y2 = args.optDouble("y2", 0.0).toFloat()
                val dur = args.optLong("duration_ms", 300L)
                val ok = a11y?.swipe(x1, y1, x2, y2, dur) ?: false
                AgentStateHub.log("Action", "swipe -> $ok")
                if (ok) "Swiped successfully" else "Swipe failed"
            }
            "type_text" -> {
                val text = args.optString("text")
                val ok = a11y?.typeText(text) ?: false
                AgentStateHub.log("Action", "type_text(${text.take(20)}) -> $ok")
                if (ok) "Typed text into focused field" else "No editable input field focused"
            }
            "system_action" -> {
                val action = args.optString("action")
                val ok = a11y?.performSystemOrScroll(action) ?: false
                AgentStateHub.log("Action", "system_action($action) -> $ok")
                if (ok) "Executed $action" else "Failed $action"
            }
            "launch_app" -> {
                val appName = args.optString("app_name")
                val res = IntentAccelerator.launchApp(this, appName)
                AgentStateHub.log("Intent", res)
                res
            }
            "open_url" -> {
                val url = args.optString("url")
                val res = IntentAccelerator.openUrl(this, url)
                AgentStateHub.log("Intent", res)
                res
            }
            "annotate_screen" -> {
                val x = args.optDouble("x", 360.0).toFloat()
                val y = args.optDouble("y", 640.0).toFloat()
                val label = args.optString("label", "Tap here")
                val dur = args.optLong("duration_ms", 3500L).coerceIn(800L, 10_000L)
                AgentStateHub.setStatus(AgentStatus.TEACHING, "Teaching: $label")
                AgentStateHub.setAnnotation(
                    AnnotationTarget(
                        x = x,
                        y = y,
                        radius = 74f,
                        label = label,
                        expiresAtMs = System.currentTimeMillis() + dur
                    )
                )
                AgentStateHub.log("Teach", "Highlighted ($x, $y): $label")
                "Displayed teaching annotation '$label' at ($x, $y)"
            }
            else -> "Unknown tool: $name"
        }

        if (name != "annotate_screen") {
            AgentStateHub.setStatus(AgentStatus.LISTENING, "Listening")
        }
        return result
    }

    private fun stopAllAndSelf() {
        AgentStateHub.log("Agent", "Emergency Stop / Session ended")
        screenCapture?.stop()
        audioIo?.stop()
        liveClient?.disconnect()
        AgentStateHub.setAnnotation(null)
        AgentStateHub.setGuardPrompt(null)
        AgentStateHub.setSessionRunning(false)
        AgentStateHub.setStatus(AgentStatus.IDLE, "Stopped")
        stopService(Intent(this, SkydiveOverlayService::class.java))
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun startForegroundWithType(notification: Notification) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION or
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
            } else {
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
            }
            startForeground(NOTIFICATION_ID, notification, type)
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun buildNotification(text: String): Notification {
        val openIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE
        )
        val stopIntent = PendingIntent.getService(
            this,
            1,
            Intent(this, SkydiveAgentService::class.java).apply { action = ACTION_STOP },
            PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Skydive Pro")
            .setContentText(text)
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentIntent(openIntent)
            .addAction(android.R.drawable.ic_media_pause, "STOP", stopIntent)
            .setOngoing(true)
            .build()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Skydive Pro Live Agent",
                NotificationManager.IMPORTANCE_LOW
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    override fun onDestroy() {
        screenCapture?.stop()
        audioIo?.stop()
        liveClient?.disconnect()
        serviceScope.cancel()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
