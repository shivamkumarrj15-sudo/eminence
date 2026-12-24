package com.skydive.pro.service

import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import com.skydive.pro.state.AgentStateHub
import com.skydive.pro.state.AgentStatus
import com.skydive.pro.state.AnnotationTarget
import com.skydive.pro.state.GuardPrompt
import com.skydive.pro.state.OperatingMode
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

/**
 * Freefall Mobile Floating Companion HUD:
 * 1) Draggable pill with live status dot, Talk (Mic), Mode toggle (Drive/Guide/Dry-Run), and STOP
 * 2) Click-through Teaching/Guide overlay canvas for pulsing target rings & callout labels
 * 3) Interactive Safety Guard card for Allow Once / Block approval
 */
class SkydiveOverlayService : Service() {

    private lateinit var windowManager: WindowManager
    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val mainHandler = Handler(Looper.getMainLooper())

    private var hudView: LinearLayout? = null
    private var hudStatusText: TextView? = null
    private var hudDot: View? = null
    private var micButton: Button? = null
    private var modeButton: Button? = null

    private var annotationView: AnnotationCanvasView? = null
    private var guardView: LinearLayout? = null

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        AgentStateHub.setOverlayEnabled(true)

        createAnnotationOverlay()
        createFloatingHud()

        serviceScope.launch {
            AgentStateHub.state.collectLatest { uiState ->
                updateHudAppearance(uiState.status, uiState.statusMessage, uiState.isListeningVoice, uiState.mode)
                updateAnnotationOverlay(uiState.annotation)
                updateGuardCard(uiState.guardPrompt)
            }
        }
    }

    private fun createFloatingHud() {
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(20, 12, 16, 12)
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#EC0B1220"))
                cornerRadius = 60f
                setStroke(2, Color.parseColor("#FF22D3EE"))
            }
        }

        val dot = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(20, 20).apply {
                marginEnd = 12
            }
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.parseColor("#FF22D3EE"))
            }
        }

        val statusLabel = TextView(this).apply {
            text = "Freefall"
            setTextColor(Color.WHITE)
            textSize = 12f
            typeface = Typeface.DEFAULT_BOLD
            maxWidth = 220
            maxLines = 1
        }

        val talkBtn = Button(this).apply {
            text = "TALK"
            textSize = 11f
            setTextColor(Color.parseColor("#FF070B14"))
            setPadding(18, 4, 18, 4)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                72
            ).apply {
                marginStart = 12
            }
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#FF22D3EE"))
                cornerRadius = 40f
            }
            setOnClickListener {
                SkydiveAgentService.triggerVoiceInput(this@SkydiveOverlayService)
            }
        }

        val modeBtn = Button(this).apply {
            text = "Drive"
            textSize = 11f
            setTextColor(Color.WHITE)
            setPadding(16, 4, 16, 4)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                72
            ).apply {
                marginStart = 8
            }
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#FF1E293B"))
                cornerRadius = 40f
            }
            setOnClickListener {
                val modes = OperatingMode.entries
                val current = AgentStateHub.state.value.mode
                val next = modes[(modes.indexOf(current) + 1) % modes.size]
                AgentStateHub.setMode(next)
            }
        }

        val stopButton = Button(this).apply {
            text = "STOP"
            textSize = 11f
            setTextColor(Color.WHITE)
            setPadding(16, 4, 16, 4)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                72
            ).apply {
                marginStart = 8
            }
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#FFEF4444"))
                cornerRadius = 40f
            }
            setOnClickListener {
                SkydiveAgentService.emergencyStop(this@SkydiveOverlayService)
            }
        }

        container.addView(dot)
        container.addView(statusLabel)
        container.addView(talkBtn)
        container.addView(modeBtn)
        container.addView(stopButton)

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = 24
            y = 120
        }

        attachDragListener(container, params)

        hudDot = dot
        hudStatusText = statusLabel
        micButton = talkBtn
        modeButton = modeBtn
        hudView = container
        windowManager.addView(container, params)
    }

    private fun attachDragListener(view: View, params: WindowManager.LayoutParams) {
        var initialX = 0
        var initialY = 0
        var initialTouchX = 0f
        var initialTouchY = 0f

        view.setOnTouchListener { _, event ->
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    initialX = params.x
                    initialY = params.y
                    initialTouchX = event.rawX
                    initialTouchY = event.rawY
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    params.x = initialX + (event.rawX - initialTouchX).toInt()
                    params.y = initialY + (event.rawY - initialTouchY).toInt()
                    windowManager.updateViewLayout(view, params)
                    true
                }
                else -> false
            }
        }
    }

    private fun createAnnotationOverlay() {
        val canvasView = AnnotationCanvasView(this)
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        )
        annotationView = canvasView
        windowManager.addView(canvasView, params)
    }

    private fun updateHudAppearance(
        status: AgentStatus,
        message: String,
        isListeningVoice: Boolean,
        mode: OperatingMode
    ) {
        val colorHex = when {
            isListeningVoice -> "#FF22D3EE"
            status == AgentStatus.IDLE -> "#FF94A3B8"
            status == AgentStatus.LISTENING -> "#FF22D3EE"
            status == AgentStatus.THINKING -> "#FFFACC15"
            status == AgentStatus.ACTING -> "#FF4ADE80"
            status == AgentStatus.TEACHING -> "#FFA855F7"
            status == AgentStatus.GUARDED -> "#FFF97316"
            else -> "#FFEF4444"
        }
        (hudDot?.background as? GradientDrawable)?.setColor(Color.parseColor(colorHex))
        hudStatusText?.text = if (isListeningVoice) "Listening..." else message.take(18)

        micButton?.text = if (isListeningVoice) "MIC ON" else "TALK"
        (micButton?.background as? GradientDrawable)?.setColor(
            Color.parseColor(if (isListeningVoice) "#FF4ADE80" else "#FF22D3EE")
        )
        modeButton?.text = mode.label
    }

    private fun updateAnnotationOverlay(target: AnnotationTarget?) {
        annotationView?.setTarget(target)
        if (target != null) {
            val remaining = (target.expiresAtMs - System.currentTimeMillis()).coerceAtLeast(300L)
            mainHandler.removeCallbacksAndMessages(null)
            mainHandler.postDelayed({
                AgentStateHub.setAnnotation(null)
            }, remaining)
        }
    }

    private fun updateGuardCard(prompt: GuardPrompt?) {
        guardView?.let {
            runCatching { windowManager.removeView(it) }
            guardView = null
        }
        if (prompt == null) return

        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(36, 28, 36, 28)
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#F5111827"))
                cornerRadius = 32f
                setStroke(3, Color.parseColor("#FFF97316"))
            }
        }

        val title = TextView(this).apply {
            text = "Freefall Safety Gate"
            setTextColor(Color.parseColor("#FFF97316"))
            textSize = 15f
            typeface = Typeface.DEFAULT_BOLD
        }
        val body = TextView(this).apply {
            text = "${prompt.actionSummary}\nReason: ${prompt.reason}"
            setTextColor(Color.WHITE)
            textSize = 13f
            setPadding(0, 12, 0, 20)
        }

        val actionsRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.END
        }

        val denyBtn = Button(this).apply {
            text = "Block"
            setTextColor(Color.WHITE)
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#FF374151"))
                cornerRadius = 20f
            }
            setOnClickListener {
                prompt.decision.complete(false)
                AgentStateHub.setGuardPrompt(null)
            }
        }

        val allowBtn = Button(this).apply {
            text = "Allow Once"
            setTextColor(Color.BLACK)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                marginStart = 18
            }
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#FF4ADE80"))
                cornerRadius = 20f
            }
            setOnClickListener {
                prompt.decision.complete(true)
                AgentStateHub.setGuardPrompt(null)
            }
        }

        actionsRow.addView(denyBtn)
        actionsRow.addView(allowBtn)

        card.addView(title)
        card.addView(body)
        card.addView(actionsRow)

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.BOTTOM
            y = 120
        }

        guardView = card
        windowManager.addView(card, params)
    }

    override fun onDestroy() {
        mainHandler.removeCallbacksAndMessages(null)
        serviceScope.cancel()
        hudView?.let { runCatching { windowManager.removeView(it) } }
        annotationView?.let { runCatching { windowManager.removeView(it) } }
        guardView?.let { runCatching { windowManager.removeView(it) } }
        AgentStateHub.setOverlayEnabled(false)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private class AnnotationCanvasView(context: Context) : View(context) {
        private var currentTarget: AnnotationTarget? = null

        private val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = 8f
            color = Color.parseColor("#FF22D3EE")
        }

        private val haloPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            color = Color.parseColor("#3322D3EE")
        }

        private val pillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            color = Color.parseColor("#E60F172A")
        }

        private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            textSize = 36f
            typeface = Typeface.DEFAULT_BOLD
        }

        fun setTarget(target: AnnotationTarget?) {
            currentTarget = target
            invalidate()
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val target = currentTarget ?: return
            canvas.drawCircle(target.x, target.y, target.radius * 1.25f, haloPaint)
            canvas.drawCircle(target.x, target.y, target.radius, ringPaint)

            if (target.label.isNotBlank()) {
                val textWidth = textPaint.measureText(target.label)
                val padX = 24f
                val boxLeft = (target.x - textWidth / 2f - padX).coerceIn(24f, width - textWidth - 2 * padX - 24f)
                val boxTop = (target.y - target.radius - 92f).coerceAtLeast(80f)
                val rect = RectF(boxLeft, boxTop, boxLeft + textWidth + 2 * padX, boxTop + 68f)
                canvas.drawRoundRect(rect, 20f, 20f, pillPaint)
                canvas.drawRoundRect(rect, 20f, 20f, ringPaint.apply { strokeWidth = 3f })
                ringPaint.strokeWidth = 8f
                canvas.drawText(target.label, boxLeft + padX, boxTop + 46f, textPaint)
            }
        }
    }
}
