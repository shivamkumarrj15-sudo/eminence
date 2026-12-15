package com.skydive.pro.state

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

enum class AgentStatus {
    IDLE,
    CONNECTING,
    LISTENING,
    ACTING,
    TEACHING,
    GUARDED,
    ERROR
}

data class AgentLogEntry(
    val timestamp: String,
    val tag: String,
    val message: String,
    val isWarning: Boolean = false
)

data class AnnotationTarget(
    val x: Float,
    val y: Float,
    val radius: Float,
    val label: String,
    val expiresAtMs: Long
)

data class GuardPrompt(
    val actionSummary: String,
    val reason: String,
    val decision: CompletableDeferred<Boolean>
)

data class AgentUiState(
    val status: AgentStatus = AgentStatus.IDLE,
    val statusMessage: String = "Ready",
    val isSessionRunning: Boolean = false,
    val isAccessibilityEnabled: Boolean = false,
    val isOverlayEnabled: Boolean = false,
    val isScreenCaptureActive: Boolean = false,
    val currentPackage: String = "",
    val annotation: AnnotationTarget? = null,
    val guardPrompt: GuardPrompt? = null,
    val logs: List<AgentLogEntry> = emptyList()
)

object AgentStateHub {
    private val _state = MutableStateFlow(AgentUiState())
    val state: StateFlow<AgentUiState> = _state.asStateFlow()

    private val timeFormat = SimpleDateFormat("HH:mm:ss", Locale.US)

    fun setStatus(status: AgentStatus, message: String) {
        _state.update { it.copy(status = status, statusMessage = message) }
    }

    fun setSessionRunning(running: Boolean) {
        _state.update { it.copy(isSessionRunning = running) }
    }

    fun setAccessibilityEnabled(enabled: Boolean) {
        _state.update { it.copy(isAccessibilityEnabled = enabled) }
    }

    fun setOverlayEnabled(enabled: Boolean) {
        _state.update { it.copy(isOverlayEnabled = enabled) }
    }

    fun setScreenCaptureActive(active: Boolean) {
        _state.update { it.copy(isScreenCaptureActive = active) }
    }

    fun setCurrentPackage(pkg: String) {
        _state.update { it.copy(currentPackage = pkg) }
    }

    fun setAnnotation(annotation: AnnotationTarget?) {
        _state.update { it.copy(annotation = annotation) }
    }

    fun setGuardPrompt(prompt: GuardPrompt?) {
        _state.update { it.copy(guardPrompt = prompt) }
    }

    fun log(tag: String, message: String, isWarning: Boolean = false) {
        val entry = AgentLogEntry(
            timestamp = timeFormat.format(Date()),
            tag = tag,
            message = message,
            isWarning = isWarning
        )
        _state.update { current ->
            val updated = (listOf(entry) + current.logs).take(100)
            current.copy(logs = updated)
        }
    }
}
