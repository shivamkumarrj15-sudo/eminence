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
import com.skydive.pro.brain.FreefallCommandRunner
import com.skydive.pro.brain.FreefallPlannerClient
import com.skydive.pro.brain.VoiceSessionManager
import com.skydive.pro.state.AgentStateHub
import com.skydive.pro.state.AgentStatus
import com.skydive.pro.state.AiProvider
import com.skydive.pro.state.OperatingMode
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

/**
 * Foreground orchestrator modeled on walidboulanouar/freefall:
 * - Captures screen frames + indexed #N Accessibility tree
 * - Runs 1ms instant commands locally when matched
 * - Otherwise plans multi-step command lines via selected AI provider (Gemini/OpenAI/OpenRouter/Demo)
 * - Supports hands-free floating Voice input & TTS spoken feedback
 */
class SkydiveAgentService : Service() {

    companion object {
        private const val CHANNEL_ID = "freefall_mobile_channel"
        private const val NOTIFICATION_ID = 7001

        private const val ACTION_START = "com.skydive.pro.action.START"
        private const val ACTION_STOP = "com.skydive.pro.action.STOP"
        private const val ACTION_RUN_TASK = "com.skydive.pro.action.RUN_TASK"
        private const val ACTION_VOICE_LISTEN = "com.skydive.pro.action.VOICE_LISTEN"

        private const val EXTRA_PROVIDER = "provider"
        private const val EXTRA_API_KEY = "api_key"
        private const val EXTRA_MODEL = "model"
        private const val EXTRA_RESULT_CODE = "result_code"
        private const val EXTRA_PROJECTION_DATA = "projection_data"
        private const val EXTRA_TASK_TEXT = "task_text"

        fun startSession(
            context: Context,
            provider: AiProvider,
            apiKey: String,
            model: String,
            projectionResultCode: Int,
            projectionData: Intent
        ) {
            val intent = Intent(context, SkydiveAgentService::class.java).apply {
                action = ACTION_START
                putExtra(EXTRA_PROVIDER, provider.name)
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

        fun runTask(context: Context, text: String) {
            val intent = Intent(context, SkydiveAgentService::class.java).apply {
                action = ACTION_RUN_TASK
                putExtra(EXTRA_TASK_TEXT, text)
            }
            context.startService(intent)
        }

        fun triggerVoiceInput(context: Context) {
            val intent = Intent(context, SkydiveAgentService::class.java).apply {
                action = ACTION_VOICE_LISTEN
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
    private var screenCapture: ScreenCaptureManager? = null
    private var voiceManager: VoiceSessionManager? = null
    private var activeTaskJob: Job? = null

    @Volatile
    private var currentProvider: AiProvider = AiProvider.GEMINI

    @Volatile
    private var currentApiKey: String = ""

    @Volatile
    private var currentModel: String = AiProvider.GEMINI.defaultModel

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START -> handleStart(intent)
            ACTION_RUN_TASK -> {
                val task = intent.getStringExtra(EXTRA_TASK_TEXT).orEmpty().trim()
                if (task.isNotEmpty()) launchTaskLoop(task)
            }
            ACTION_VOICE_LISTEN -> {
                voiceManager?.startListening()
            }
            ACTION_STOP -> stopAllAndSelf()
        }
        return START_NOT_STICKY
    }

    private fun handleStart(intent: Intent) {
        val providerName = intent.getStringExtra(EXTRA_PROVIDER).orEmpty()
        currentProvider = runCatching { AiProvider.valueOf(providerName) }.getOrDefault(AiProvider.GEMINI)
        currentApiKey = intent.getStringExtra(EXTRA_API_KEY).orEmpty()
        currentModel = intent.getStringExtra(EXTRA_MODEL).orEmpty().ifBlank { currentProvider.defaultModel }

        val resultCode = intent.getIntExtra(EXTRA_RESULT_CODE, Activity.RESULT_CANCELED)
        val projectionData: Intent? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            intent.getParcelableExtra(EXTRA_PROJECTION_DATA, Intent::class.java)
        } else {
            @Suppress("DEPRECATION")
            intent.getParcelableExtra(EXTRA_PROJECTION_DATA)
        }

        if (resultCode != Activity.RESULT_OK || projectionData == null) {
            AgentStateHub.log("Agent", "Screen Capture permission missing", isWarning = true)
            stopSelf()
            return
        }

        startForegroundWithType(buildNotification("Freefall Mobile active — tap TALK or STOP"))
        AgentStateHub.setSessionRunning(true)
        AgentStateHub.setProvider(currentProvider)
        AgentStateHub.setStatus(AgentStatus.LISTENING, "Ready (Tap TALK)")
        AgentStateHub.log("Agent", "Started with ${currentProvider.displayName} ($currentModel)")

        screenCapture = ScreenCaptureManager(this).apply {
            start(resultCode, projectionData)
        }

        voiceManager = VoiceSessionManager(this) { spokenText ->
            launchTaskLoop(spokenText)
        }.apply {
            init()
        }

        if (android.provider.Settings.canDrawOverlays(this)) {
            startService(Intent(this, SkydiveOverlayService::class.java))
        }
    }

    private fun launchTaskLoop(userTask: String) {
        activeTaskJob?.cancel()
        voiceManager?.stopSpeaking()
        AgentStateHub.log("Task", userTask)

        activeTaskJob = serviceScope.launch {
            val mode = AgentStateHub.state.value.mode

            // 1. Try Freefall's 1ms local instant command path first
            val instantResult = FreefallCommandRunner.tryInstantCommand(
                context = this@SkydiveAgentService,
                rawInput = userTask,
                mode = mode,
                onSpeak = { voiceManager?.speak(it) }
            )
            if (instantResult != null) {
                AgentStateHub.setStatus(AgentStatus.LISTENING, "Ready (Tap TALK)")
                return@launch
            }

            // 2. Multi-step Vision + Indexed UI Tree planning loop
            val history = mutableListOf<String>()
            val metrics = resources.displayMetrics
            val maxSteps = 6

            for (step in 0 until maxSteps) {
                if (!isActive) break
                val activeMode = AgentStateHub.state.value.mode
                AgentStateHub.setStatus(AgentStatus.THINKING, "Thinking (${step + 1}/$maxSteps)")

                val a11y = SkydiveAccessibilityService.instance
                val uiSummary = a11y?.dumpIndexedUiSummary()?.first ?: "Accessibility disabled."
                val frameBytes = screenCapture?.getLatestFrame()

                val planResult = FreefallPlannerClient.planNextCommands(
                    provider = currentProvider,
                    apiKey = currentApiKey,
                    modelId = currentModel,
                    mode = activeMode,
                    userTask = userTask,
                    stepIndex = step,
                    historySummary = history.takeLast(8).joinToString("\n"),
                    uiTreeSummary = uiSummary,
                    screenWidth = metrics.widthPixels,
                    screenHeight = metrics.heightPixels,
                    jpegBytes = frameBytes
                )

                val planText = planResult.getOrElse { err ->
                    AgentStateHub.setStatus(AgentStatus.ERROR, "API Error")
                    AgentStateHub.log("Brain", err.message ?: "Unknown planner error", isWarning = true)
                    voiceManager?.speak("Connection error. Check feed.")
                    return@launch
                }

                val outcome = FreefallCommandRunner.executeCommandBlock(
                    context = this@SkydiveAgentService,
                    rawResponse = planText,
                    mode = activeMode,
                    uiSummary = uiSummary,
                    onSpeak = { voiceManager?.speak(it) },
                    isCancelled = { !isActive }
                )
                history.addAll(outcome.executedLog)

                if (outcome.isDone || activeMode != OperatingMode.DRIVE) {
                    break
                }

                delay(650L)
            }

            if (AgentStateHub.state.value.status != AgentStatus.ERROR) {
                AgentStateHub.setStatus(AgentStatus.LISTENING, "Ready (Tap TALK)")
            }
        }
    }

    private fun stopAllAndSelf() {
        activeTaskJob?.cancel()
        activeTaskJob = null
        AgentStateHub.log("Agent", "Session stopped")
        screenCapture?.stop()
        voiceManager?.destroy()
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
            .setContentTitle("Freefall Mobile")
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
                "Freefall Mobile Agent",
                NotificationManager.IMPORTANCE_LOW
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    override fun onDestroy() {
        activeTaskJob?.cancel()
        screenCapture?.stop()
        voiceManager?.destroy()
        serviceScope.cancel()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
