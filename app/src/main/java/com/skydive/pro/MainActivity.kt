package com.skydive.pro

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Send
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Stop
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material.icons.rounded.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.skydive.pro.brain.FreefallPlannerClient
import com.skydive.pro.service.SkydiveAccessibilityService
import com.skydive.pro.service.SkydiveAgentService
import com.skydive.pro.state.AgentStateHub
import com.skydive.pro.state.AgentStatus
import com.skydive.pro.state.AiProvider
import com.skydive.pro.state.OperatingMode
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(
                colorScheme = darkColorScheme(
                    background = Color(0xFF070B14),
                    surface = Color(0xFF0F172A),
                    primary = Color(0xFF22D3EE),
                    secondary = Color(0xFF4ADE80)
                )
            ) {
                Surface(modifier = Modifier.fillMaxSize(), color = Color(0xFF070B14)) {
                    FreefallDashboard()
                }
            }
        }
    }
}

@Composable
private fun FreefallDashboard() {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val scope = rememberCoroutineScope()
    val uiState by AgentStateHub.state.collectAsState()

    val prefs = remember { context.getSharedPreferences("freefall_prefs", Context.MODE_PRIVATE) }
    val savedProvider = remember {
        runCatching {
            AiProvider.valueOf(prefs.getString("provider", AiProvider.GEMINI.name) ?: AiProvider.GEMINI.name)
        }.getOrDefault(AiProvider.GEMINI)
    }

    var selectedProvider by remember { mutableStateOf(savedProvider) }
    var apiKey by remember { mutableStateOf(prefs.getString("api_key_${savedProvider.name}", "") ?: "") }
    var modelId by remember {
        mutableStateOf(prefs.getString("model_${savedProvider.name}", savedProvider.defaultModel) ?: savedProvider.defaultModel)
    }
    var showApiKey by remember { mutableStateOf(false) }
    var isTestingConnection by remember { mutableStateOf(false) }
    var textCommand by remember { mutableStateOf("") }

    var hasMicPermission by remember { mutableStateOf(checkMic(context)) }
    var hasNotifPermission by remember { mutableStateOf(checkNotif(context)) }
    var hasOverlayPermission by remember { mutableStateOf(Settings.canDrawOverlays(context)) }
    var hasAccessibility by remember { mutableStateOf(isAccessibilityActive(context)) }

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                hasMicPermission = checkMic(context)
                hasNotifPermission = checkNotif(context)
                hasOverlayPermission = Settings.canDrawOverlays(context)
                hasAccessibility = isAccessibilityActive(context)
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    val micLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted -> hasMicPermission = granted }

    val notifLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted -> hasNotifPermission = granted }

    val projectionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val data = result.data
        if (result.resultCode == Activity.RESULT_OK && data != null) {
            prefs.edit()
                .putString("provider", selectedProvider.name)
                .putString("api_key_${selectedProvider.name}", apiKey.trim())
                .putString("model_${selectedProvider.name}", modelId.trim())
                .apply()

            SkydiveAgentService.startSession(
                context = context,
                provider = selectedProvider,
                apiKey = apiKey.trim(),
                model = modelId.trim(),
                projectionResultCode = result.resultCode,
                projectionData = data
            )
        } else {
            AgentStateHub.log("Screen", "Screen capture cancelled", isWarning = true)
        }
    }

    val statusColor = when (uiState.status) {
        AgentStatus.IDLE -> Color(0xFF94A3B8)
        AgentStatus.LISTENING -> Color(0xFF22D3EE)
        AgentStatus.THINKING -> Color(0xFFFACC15)
        AgentStatus.ACTING -> Color(0xFF4ADE80)
        AgentStatus.TEACHING -> Color(0xFFA855F7)
        AgentStatus.GUARDED -> Color(0xFFF97316)
        AgentStatus.ERROR -> Color(0xFFEF4444)
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Header
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column {
                    Text(
                        text = "FREEFALL MOBILE",
                        color = Color.White,
                        fontSize = 21.sp,
                        fontWeight = FontWeight.ExtraBold,
                        letterSpacing = 1.2.sp
                    )
                    Text(
                        text = "Talk, it clicks • Drive / Guide / Dry-Run",
                        color = Color(0xFF94A3B8),
                        fontSize = 12.sp
                    )
                }
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .clip(RoundedCornerShape(50))
                        .background(Color(0xFF0F172A))
                        .border(1.dp, statusColor.copy(alpha = 0.6f), RoundedCornerShape(50))
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(10.dp)
                            .clip(CircleShape)
                            .background(statusColor)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(text = uiState.statusMessage, color = Color.White, fontSize = 11.sp)
                }
            }
        }

        // Mode Switcher
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = Color(0xFF0F172A)),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("1. Control Mode", color = Color(0xFF22D3EE), fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        OperatingMode.entries.forEach { mode ->
                            val selected = uiState.mode == mode
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .weight(1f)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(if (selected) Color(0xFF22D3EE) else Color(0xFF1E293B))
                                    .clickable { AgentStateHub.setMode(mode) }
                                    .padding(vertical = 10.dp)
                            ) {
                                Text(
                                    text = mode.label,
                                    color = if (selected) Color(0xFF070B14) else Color.White,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp
                                )
                            }
                        }
                    }
                    Text(
                        text = when (uiState.mode) {
                            OperatingMode.DRIVE -> "Drive: Real taps, typing, and instant commands."
                            OperatingMode.GUIDE -> "Guide: Highlights buttons with teaching rings; never clicks."
                            OperatingMode.DRY_RUN -> "Dry-Run: Previews planned targets without touching anything."
                        },
                        color = Color(0xFF94A3B8),
                        fontSize = 11.sp
                    )
                }
            }
        }

        // Permissions Card
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = Color(0xFF0F172A)),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("2. Permissions", color = Color(0xFF22D3EE), fontWeight = FontWeight.Bold, fontSize = 13.sp)

                    PermissionRow("Microphone (Voice)", hasMicPermission) {
                        micLauncher.launch(Manifest.permission.RECORD_AUDIO)
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        PermissionRow("Notifications", hasNotifPermission) {
                            notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                        }
                    }
                    PermissionRow("Floating HUD & Guide Overlay", hasOverlayPermission) {
                        context.startActivity(
                            Intent(
                                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                                Uri.parse("package:${context.packageName}")
                            )
                        )
                    }
                    PermissionRow("Accessibility Control Engine", hasAccessibility) {
                        context.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
                    }
                }
            }
        }

        // AI Provider & Doctor Card
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = Color(0xFF0F172A)),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("3. AI Brain & Connection Doctor", color = Color(0xFF22D3EE), fontWeight = FontWeight.Bold, fontSize = 13.sp)

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        AiProvider.entries.forEach { provider ->
                            val selected = selectedProvider == provider
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(if (selected) Color(0xFF22D3EE) else Color(0xFF1E293B))
                                    .clickable {
                                        selectedProvider = provider
                                        apiKey = prefs.getString("api_key_${provider.name}", "") ?: ""
                                        modelId = prefs.getString("model_${provider.name}", provider.defaultModel)
                                            ?: provider.defaultModel
                                        AgentStateHub.setProvider(provider)
                                        AgentStateHub.setDoctorResult("")
                                    }
                                    .padding(horizontal = 12.dp, vertical = 8.dp)
                            ) {
                                Text(
                                    text = provider.displayName,
                                    color = if (selected) Color(0xFF070B14) else Color.White,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 12.sp
                                )
                            }
                        }
                    }

                    if (selectedProvider != AiProvider.DEMO) {
                        OutlinedTextField(
                            value = apiKey,
                            onValueChange = { apiKey = it },
                            label = { Text("${selectedProvider.displayName} API Key") },
                            singleLine = true,
                            visualTransformation = if (showApiKey) VisualTransformation.None else PasswordVisualTransformation(),
                            trailingIcon = {
                                IconButton(onClick = { showApiKey = !showApiKey }) {
                                    Icon(
                                        imageVector = if (showApiKey) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                                        contentDescription = "Toggle key",
                                        tint = Color(0xFF94A3B8)
                                    )
                                }
                            },
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = Color(0xFF22D3EE),
                                unfocusedBorderColor = Color(0xFF334155),
                                focusedTextColor = Color.White,
                                unfocusedTextColor = Color.White
                            ),
                            modifier = Modifier.fillMaxWidth()
                        )

                        OutlinedTextField(
                            value = modelId,
                            onValueChange = { modelId = it },
                            label = { Text("Model ID") },
                            singleLine = true,
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = Color(0xFF22D3EE),
                                unfocusedBorderColor = Color(0xFF334155),
                                focusedTextColor = Color.White,
                                unfocusedTextColor = Color.White
                            ),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        OutlinedButton(
                            enabled = !isTestingConnection,
                            onClick = {
                                isTestingConnection = true
                                AgentStateHub.setDoctorResult("Testing connection...")
                                scope.launch {
                                    val res = FreefallPlannerClient.testConnection(
                                        selectedProvider,
                                        apiKey,
                                        modelId
                                    )
                                    res.onSuccess { msg ->
                                        AgentStateHub.setDoctorResult("OK: $msg")
                                        AgentStateHub.log("Doctor", msg)
                                    }.onFailure { err ->
                                        val msg = err.message ?: "Connection failed"
                                        AgentStateHub.setDoctorResult("ERROR: $msg")
                                        AgentStateHub.log("Doctor", msg, isWarning = true)
                                    }
                                    isTestingConnection = false
                                }
                            },
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Text(
                                text = if (isTestingConnection) "Testing..." else "Test Connection",
                                color = Color(0xFF22D3EE),
                                fontSize = 12.sp
                            )
                        }

                        if (uiState.doctorResult.isNotBlank()) {
                            Text(
                                text = uiState.doctorResult,
                                color = if (uiState.doctorResult.startsWith("OK")) Color(0xFF4ADE80) else Color(0xFFF97316),
                                fontSize = 11.sp,
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                }
            }
        }

        // Start / Stop CTA
        item {
            val keyValid = selectedProvider == AiProvider.DEMO || apiKey.isNotBlank()
            val readyToStart = hasMicPermission && hasAccessibility && keyValid
            Button(
                onClick = {
                    if (uiState.isSessionRunning) {
                        SkydiveAgentService.emergencyStop(context)
                    } else {
                        val mpm = context.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
                        projectionLauncher.launch(mpm.createScreenCaptureIntent())
                    }
                },
                enabled = uiState.isSessionRunning || readyToStart,
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (uiState.isSessionRunning) Color(0xFFEF4444) else Color(0xFF22D3EE),
                    contentColor = if (uiState.isSessionRunning) Color.White else Color(0xFF070B14)
                ),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(54.dp)
            ) {
                Icon(
                    imageVector = if (uiState.isSessionRunning) Icons.Rounded.Stop else Icons.Rounded.PlayArrow,
                    contentDescription = null
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = if (uiState.isSessionRunning) "STOP FREEFALL MOBILE" else "START FREEFALL MOBILE",
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 15.sp
                )
            }
        }

        // Voice / Text Task Bar when running
        if (uiState.isSessionRunning) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    IconButton(
                        onClick = { SkydiveAgentService.triggerVoiceInput(context) },
                        modifier = Modifier
                            .size(50.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(if (uiState.isListeningVoice) Color(0xFF4ADE80) else Color(0xFF1E293B))
                    ) {
                        Icon(
                            Icons.Rounded.Mic,
                            contentDescription = "Voice Input",
                            tint = if (uiState.isListeningVoice) Color(0xFF070B14) else Color(0xFF22D3EE)
                        )
                    }
                    OutlinedTextField(
                        value = textCommand,
                        onValueChange = { textCommand = it },
                        placeholder = { Text("Command (e.g. 'Open YouTube')") },
                        singleLine = true,
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = Color(0xFF22D3EE),
                            unfocusedBorderColor = Color(0xFF334155),
                            focusedTextColor = Color.White,
                            unfocusedTextColor = Color.White
                        ),
                        modifier = Modifier.weight(1f)
                    )
                    IconButton(
                        onClick = {
                            if (textCommand.isNotBlank()) {
                                SkydiveAgentService.runTask(context, textCommand.trim())
                                textCommand = ""
                            }
                        },
                        modifier = Modifier
                            .size(50.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(Color(0xFF22D3EE))
                    ) {
                        Icon(Icons.Rounded.Send, contentDescription = "Send", tint = Color(0xFF070B14))
                    }
                }
            }
        }

        // Live Feed Header
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.Shield, contentDescription = null, tint = Color(0xFF4ADE80), modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Live Action & Safety Feed", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
        }

        items(uiState.logs) { entry ->
            Text(
                text = "[${entry.timestamp}] [${entry.tag}] ${entry.message}",
                color = if (entry.isWarning) Color(0xFFF97316) else Color(0xFFCBD5E1),
                fontFamily = FontFamily.Monospace,
                fontSize = 11.sp
            )
        }
    }
}

@Composable
private fun PermissionRow(label: String, granted: Boolean, onEnable: () -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
            Icon(
                imageVector = if (granted) Icons.Rounded.CheckCircle else Icons.Rounded.Warning,
                contentDescription = null,
                tint = if (granted) Color(0xFF4ADE80) else Color(0xFFFACC15),
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(text = label, color = Color.White, fontSize = 13.sp)
        }
        if (!granted) {
            OutlinedButton(
                onClick = onEnable,
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.height(34.dp)
            ) {
                Text("Enable", fontSize = 12.sp, color = Color(0xFF22D3EE))
            }
        } else {
            Text("Ready", color = Color(0xFF4ADE80), fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
        }
    }
}

private fun checkMic(context: Context): Boolean {
    return ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) ==
        PackageManager.PERMISSION_GRANTED
}

private fun checkNotif(context: Context): Boolean {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED
    } else {
        true
    }
}

private fun isAccessibilityActive(context: Context): Boolean {
    if (SkydiveAccessibilityService.instance != null) return true
    val expected = "${context.packageName}/${SkydiveAccessibilityService::class.java.name}"
    val enabled = Settings.Secure.getString(
        context.contentResolver,
        Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
    ) ?: return false
    return enabled.split(':').any { it.equals(expected, ignoreCase = true) }
}
