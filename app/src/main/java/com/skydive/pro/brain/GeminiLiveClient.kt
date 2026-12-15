package com.skydive.pro.brain

import android.util.Base64
import com.skydive.pro.state.AgentStateHub
import com.skydive.pro.state.AgentStatus
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import okio.ByteString
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/**
 * Real-time bidirectional WebSocket client for Gemini Live API (BidiGenerateContent).
 */
class GeminiLiveClient(
    private val scope: CoroutineScope,
    private val onReady: () -> Unit,
    private val onAudioOutput: (ByteArray) -> Unit,
    private val onInterrupted: () -> Unit,
    private val onToolCall: suspend (id: String, name: String, args: JSONObject) -> String
) {
    private val client = OkHttpClient.Builder()
        .readTimeout(0, TimeUnit.MILLISECONDS)
        .pingInterval(20, TimeUnit.SECONDS)
        .build()

    @Volatile
    private var webSocket: WebSocket? = null

    @Volatile
    private var setupCompleted = false

    fun connect(apiKey: String, modelId: String, screenWidth: Int, screenHeight: Int) {
        disconnect()
        setupCompleted = false

        val cleanModel = if (modelId.startsWith("models/")) modelId else "models/$modelId"
        val url =
            "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=$apiKey"

        AgentStateHub.setStatus(AgentStatus.CONNECTING, "Connecting AI...")
        AgentStateHub.log("Brain", "Connecting to $cleanModel")

        val request = Request.Builder().url(url).build()
        webSocket = client.newWebSocket(
            request,
            object : WebSocketListener() {
                override fun onOpen(ws: WebSocket, response: Response) {
                    AgentStateHub.log("Brain", "WebSocket open, sending setup...")
                    val setupPayload = buildSetupJson(cleanModel, screenWidth, screenHeight)
                    ws.send(setupPayload.toString())
                }

                override fun onMessage(ws: WebSocket, text: String) {
                    handleServerMessage(text)
                }

                override fun onMessage(ws: WebSocket, bytes: ByteString) {
                    handleServerMessage(bytes.utf8())
                }

                override fun onClosing(ws: WebSocket, code: Int, reason: String) {
                    AgentStateHub.log("Brain", "Session closing ($code): $reason", isWarning = true)
                    setupCompleted = false
                }

                override fun onClosed(ws: WebSocket, code: Int, reason: String) {
                    AgentStateHub.setStatus(AgentStatus.IDLE, "Closed ($code)")
                    AgentStateHub.log("Brain", "Session closed ($code): $reason", isWarning = true)
                    setupCompleted = false
                }

                override fun onFailure(ws: WebSocket, t: Throwable, response: Response?) {
                    setupCompleted = false
                    val httpInfo = response?.let { "HTTP ${it.code}" } ?: "No HTTP response"
                    AgentStateHub.setStatus(AgentStatus.ERROR, "Connection error")
                    AgentStateHub.log("Brain", "WebSocket failed ($httpInfo): ${t.message}", isWarning = true)
                }
            }
        )
    }

    fun sendAudioChunk(pcm16kBytes: ByteArray) {
        if (!setupCompleted) return
        sendMediaChunk("audio/pcm;rate=16000", pcm16kBytes)
    }

    fun sendScreenFrame(jpegBytes: ByteArray) {
        if (!setupCompleted) return
        sendMediaChunk("image/jpeg", jpegBytes)
    }

    fun sendTextCommand(text: String) {
        if (!setupCompleted || text.isBlank()) return
        val payload = JSONObject().put(
            "clientContent",
            JSONObject()
                .put(
                    "turns",
                    JSONArray().put(
                        JSONObject()
                            .put("role", "user")
                            .put("parts", JSONArray().put(JSONObject().put("text", text)))
                    )
                )
                .put("turnComplete", true)
        )
        webSocket?.send(payload.toString())
        AgentStateHub.log("User", text)
    }

    private fun sendMediaChunk(mimeType: String, bytes: ByteArray) {
        val base64 = Base64.encodeToString(bytes, Base64.NO_WRAP)
        val payload = JSONObject().put(
            "realtimeInput",
            JSONObject().put(
                "mediaChunks",
                JSONArray().put(
                    JSONObject()
                        .put("mimeType", mimeType)
                        .put("data", base64)
                )
            )
        )
        webSocket?.send(payload.toString())
    }

    private fun handleServerMessage(rawJson: String) {
        val json = runCatching { JSONObject(rawJson) }.getOrNull() ?: return

        if (json.has("setupComplete")) {
            setupCompleted = true
            AgentStateHub.setStatus(AgentStatus.LISTENING, "Listening")
            AgentStateHub.log("Brain", "Live session ready")
            onReady()
            return
        }

        val serverContent = json.optJSONObject("serverContent")
        if (serverContent != null) {
            if (serverContent.optBoolean("interrupted", false)) {
                onInterrupted()
            }
            val modelTurn = serverContent.optJSONObject("modelTurn")
            val parts = modelTurn?.optJSONArray("parts")
            if (parts != null) {
                for (i in 0 until parts.length()) {
                    val part = parts.optJSONObject(i) ?: continue
                    val inlineData = part.optJSONObject("inlineData")
                    if (inlineData != null) {
                        val mime = inlineData.optString("mimeType")
                        val b64 = inlineData.optString("data")
                        if (mime.startsWith("audio/pcm") && b64.isNotEmpty()) {
                            val audioBytes = Base64.decode(b64, Base64.DEFAULT)
                            onAudioOutput(audioBytes)
                        }
                    }
                    val text = part.optString("text")
                    if (text.isNotBlank()) {
                        AgentStateHub.log("Skydive", text)
                    }
                }
            }
        }

        val toolCall = json.optJSONObject("toolCall")
        val calls = toolCall?.optJSONArray("functionCalls")
        if (calls != null && calls.length() > 0) {
            scope.launch(Dispatchers.Default) {
                val responses = JSONArray()
                for (i in 0 until calls.length()) {
                    val call = calls.optJSONObject(i) ?: continue
                    val id = call.optString("id")
                    val name = call.optString("name")
                    val args = call.optJSONObject("args") ?: JSONObject()

                    val resultStr = runCatching { onToolCall(id, name, args) }
                        .getOrElse { err -> "Error executing $name: ${err.message}" }

                    responses.put(
                        JSONObject()
                            .put("id", id)
                            .put("name", name)
                            .put("response", JSONObject().put("result", resultStr))
                    )
                }

                val toolResponse = JSONObject().put(
                    "toolResponse",
                    JSONObject().put("functionResponses", responses)
                )
                webSocket?.send(toolResponse.toString())
            }
        }
    }

    private fun buildSetupJson(model: String, width: Int, height: Int): JSONObject {
        val systemPrompt = """
            You are Skydive Pro, a super-fast real-time Android phone assistant (like OpenAI Skydive, enhanced for mobile).
            Screen resolution: ${width}x${height} pixels.
            Rules:
            1. Prefer `launch_app` or `open_url` for instant navigation instead of tapping menus.
            2. Call `get_ui_tree` before tapping when exact button text/coordinates are helpful, or use `tap_element` with the visible label.
            3. Use `tap_screen(x, y)` using the ${width}x${height} pixel coordinate space when visual coordinates are needed.
            4. If the user asks how to do something ("kaise karu" / "teach me" / "show me"), use `annotate_screen` to highlight the target button instead of clicking it yourself.
            5. Never try to bypass safety pauses on payment/banking/OTP screens.
            6. Keep spoken responses short, crisp, and natural (Hindi, Hinglish, or English matching the user).
        """.trimIndent()

        return JSONObject().put(
            "setup",
            JSONObject()
                .put("model", model)
                .put(
                    "generationConfig",
                    JSONObject()
                        .put("responseModalities", JSONArray().put("AUDIO"))
                        .put(
                            "speechConfig",
                            JSONObject().put(
                                "voiceConfig",
                                JSONObject().put(
                                    "prebuiltVoiceConfig",
                                    JSONObject().put("voiceName", "Puck")
                                )
                            )
                        )
                )
                .put(
                    "systemInstruction",
                    JSONObject().put(
                        "parts",
                        JSONArray().put(JSONObject().put("text", systemPrompt))
                    )
                )
                .put(
                    "tools",
                    JSONArray().put(
                        JSONObject().put("functionDeclarations", buildToolDeclarations())
                    )
                )
        )
    }

    private fun buildToolDeclarations(): JSONArray {
        return JSONArray().apply {
            put(
                tool(
                    "get_ui_tree",
                    "Reads the live Android accessibility UI tree with exact button labels and center coordinates."
                )
            )
            put(
                tool(
                    "tap_element",
                    "Taps a visible UI element matching the given text or content description.",
                    mapOf("query" to prop("STRING", "Button or label text to tap"))
                )
            )
            put(
                tool(
                    "tap_screen",
                    "Taps exact pixel coordinates on the screen.",
                    mapOf(
                        "x" to prop("NUMBER", "X coordinate in screen pixels"),
                        "y" to prop("NUMBER", "Y coordinate in screen pixels")
                    )
                )
            )
            put(
                tool(
                    "swipe_screen",
                    "Swipes from (x1, y1) to (x2, y2).",
                    mapOf(
                        "x1" to prop("NUMBER", "Start X"),
                        "y1" to prop("NUMBER", "Start Y"),
                        "x2" to prop("NUMBER", "End X"),
                        "y2" to prop("NUMBER", "End Y"),
                        "duration_ms" to prop("NUMBER", "Duration in milliseconds (default 300)")
                    ),
                    required = listOf("x1", "y1", "x2", "y2")
                )
            )
            put(
                tool(
                    "type_text",
                    "Types text into the currently focused input field.",
                    mapOf("text" to prop("STRING", "Text to insert"))
                )
            )
            put(
                tool(
                    "system_action",
                    "Performs BACK, HOME, RECENTS, NOTIFICATIONS, SCROLL_DOWN, or SCROLL_UP.",
                    mapOf("action" to prop("STRING", "One of BACK, HOME, RECENTS, NOTIFICATIONS, SCROLL_DOWN, SCROLL_UP"))
                )
            )
            put(
                tool(
                    "launch_app",
                    "Launches an installed Android app immediately by name.",
                    mapOf("app_name" to prop("STRING", "App name such as WhatsApp, YouTube, Settings, Chrome"))
                )
            )
            put(
                tool(
                    "open_url",
                    "Opens a website URL directly.",
                    mapOf("url" to prop("STRING", "Full URL to open"))
                )
            )
            put(
                tool(
                    "annotate_screen",
                    "Teaching Mode: draws a glowing target ring and floating label on top of the screen without tapping.",
                    mapOf(
                        "x" to prop("NUMBER", "Center X in screen pixels"),
                        "y" to prop("NUMBER", "Center Y in screen pixels"),
                        "label" to prop("STRING", "Short guidance label to display"),
                        "duration_ms" to prop("NUMBER", "How long to show highlight (default 3500)")
                    ),
                    required = listOf("x", "y", "label")
                )
            )
        }
    }

    private fun tool(
        name: String,
        description: String,
        properties: Map<String, JSONObject> = emptyMap(),
        required: List<String> = properties.keys.toList()
    ): JSONObject {
        val obj = JSONObject()
            .put("name", name)
            .put("description", description)

        if (properties.isNotEmpty()) {
            val propsObj = JSONObject()
            properties.forEach { (k, v) -> propsObj.put(k, v) }
            val reqArr = JSONArray()
            required.forEach { reqArr.put(it) }
            obj.put(
                "parameters",
                JSONObject()
                    .put("type", "OBJECT")
                    .put("properties", propsObj)
                    .put("required", reqArr)
            )
        }
        return obj
    }

    private fun prop(type: String, description: String): JSONObject {
        return JSONObject()
            .put("type", type)
            .put("description", description)
    }

    fun disconnect() {
        setupCompleted = false
        runCatching { webSocket?.close(1000, "Session stopped") }
        webSocket = null
    }
}
