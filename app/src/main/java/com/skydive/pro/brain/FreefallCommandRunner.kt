package com.skydive.pro.brain

import android.content.Context
import com.skydive.pro.service.SkydiveAccessibilityService
import com.skydive.pro.state.AgentStateHub
import com.skydive.pro.state.AgentStatus
import com.skydive.pro.state.AnnotationTarget
import com.skydive.pro.state.OperatingMode
import kotlinx.coroutines.delay

data class CommandExecutionOutcome(
    val executedLog: List<String>,
    val isDone: Boolean,
    val summary: String? = null
)

/**
 * Implements Freefall's 1ms instant command grammar + streamed command-line execution
 * with strict Dry-Run / Guide / Drive mode enforcement and SafetyGuard checks.
 */
object FreefallCommandRunner {

    @Volatile
    private var lastScrollDirection: String? = null

    @Volatile
    private var lastInstantTimestampMs: Long = 0L

    /**
     * Executes simple navigation/open commands in <20ms with zero model call.
     * Returns null when the request requires AI vision & planning.
     */
    suspend fun tryInstantCommand(
        context: Context,
        rawInput: String,
        mode: OperatingMode,
        onSpeak: (String) -> Unit
    ): String? {
        val text = rawInput.trim()
        val lower = text.lowercase()
        val a11y = SkydiveAccessibilityService.instance ?: return null

        if (mode != OperatingMode.DRIVE) {
            return null // In Guide/Dry-Run, let planner show visual overlay instead of acting
        }

        val now = System.currentTimeMillis()
        if ((lower == "again" || lower == "a little more" || lower == "thoda aur") &&
            lastScrollDirection != null &&
            (now - lastInstantTimestampMs) < 15_000L
        ) {
            val dir = lastScrollDirection!!
            a11y.performSystemOrScroll(dir)
            lastInstantTimestampMs = now
            AgentStateHub.log("Instant", "Repeated $dir")
            return "Repeated $dir"
        }

        when {
            lower in setOf("scroll down", "niche scroll", "scroll niche", "neeche scroll", "neeche") -> {
                a11y.performSystemOrScroll("SCROLL_DOWN")
                lastScrollDirection = "SCROLL_DOWN"
                lastInstantTimestampMs = now
                AgentStateHub.log("Instant", "SCROLL_DOWN")
                return "Scrolled down"
            }
            lower in setOf("scroll up", "upar scroll", "scroll upar", "upar") -> {
                a11y.performSystemOrScroll("SCROLL_UP")
                lastScrollDirection = "SCROLL_UP"
                lastInstantTimestampMs = now
                AgentStateHub.log("Instant", "SCROLL_UP")
                return "Scrolled up"
            }
            lower in setOf("back", "go back", "piche jao", "peeche jao") -> {
                a11y.performSystemOrScroll("BACK")
                AgentStateHub.log("Instant", "BACK")
                return "Pressed Back"
            }
            lower in setOf("home", "go home", "home screen") -> {
                a11y.performSystemOrScroll("HOME")
                AgentStateHub.log("Instant", "HOME")
                return "Went Home"
            }
            lower in setOf("recents", "recent apps") -> {
                a11y.performSystemOrScroll("RECENTS")
                AgentStateHub.log("Instant", "RECENTS")
                return "Opened Recents"
            }
            lower in setOf("notifications", "notification", "open notifications") -> {
                a11y.performSystemOrScroll("NOTIFICATIONS")
                AgentStateHub.log("Instant", "NOTIFICATIONS")
                return "Opened Notifications"
            }
        }

        val openPrefixMatch = Regex("^(?:open|launch|kholo|chalu karo)\\s+(.+)$", RegexOption.IGNORE_CASE).find(text)
            ?: Regex("^(.+?)\\s+(?:kholo|open karo|open kar)$", RegexOption.IGNORE_CASE).find(text)

        if (openPrefixMatch != null) {
            val target = openPrefixMatch.groupValues[1].trim().trimEnd('.')
            // Only handle simple 1-2 word app/URL launches instantly; multi-step requests go to AI
            if (target.isNotEmpty() && !target.contains(" and ", ignoreCase = true) && !target.contains(" aur ", ignoreCase = true) && target.split(" ").size <= 2) {
                val res = if (looksLikeDomainOrUrl(target)) {
                    IntentAccelerator.openUrl(context, target)
                } else {
                    IntentAccelerator.launchApp(context, target)
                }
                if (!res.contains("not found", ignoreCase = true)) {
                    AgentStateHub.log("Instant", res)
                    onSpeak(res)
                    return res
                }
            }
        }

        return null
    }

    suspend fun executeCommandBlock(
        context: Context,
        rawResponse: String,
        mode: OperatingMode,
        uiSummary: String,
        onSpeak: (String) -> Unit,
        isCancelled: () -> Boolean
    ): CommandExecutionOutcome {
        val a11y = SkydiveAccessibilityService.instance
        val currentPkg = AgentStateHub.state.value.currentPackage
        val logList = mutableListOf<String>()
        var doneSummary: String? = null

        val lines = rawResponse.lines()
            .map { it.trim() }
            .filter { it.isNotEmpty() && !it.startsWith("```") }

        for (line in lines) {
            if (isCancelled()) break

            val normalized = line.removePrefix("- ").removePrefix("* ").trim()
            val outcome = executeSingleLine(
                context = context,
                line = normalized,
                mode = mode,
                a11y = a11y,
                currentPkg = currentPkg,
                uiSummary = uiSummary,
                onSpeak = onSpeak
            )
            logList.add("$normalized -> ${outcome.first}")
            if (outcome.second != null) {
                doneSummary = outcome.second
                break
            }
            delay(220L)
        }

        return CommandExecutionOutcome(
            executedLog = logList,
            isDone = doneSummary != null,
            summary = doneSummary
        )
    }

    private suspend fun executeSingleLine(
        context: Context,
        line: String,
        mode: OperatingMode,
        a11y: SkydiveAccessibilityService?,
        currentPkg: String,
        uiSummary: String,
        onSpeak: (String) -> Unit
    ): Pair<String, String?> {
        val lower = line.lowercase()

        // say "..."
        if (lower.startsWith("say ")) {
            val spoken = unquote(line.substring(4))
            AgentStateHub.setLastSpokenReply(spoken)
            AgentStateHub.log("Reply", spoken)
            onSpeak(spoken)
            return "spoken" to null
        }

        // done "..."
        if (lower == "done" || lower.startsWith("done ")) {
            val summary = if (line.length > 5) unquote(line.substring(5)) else "Done"
            AgentStateHub.setLastSpokenReply(summary)
            AgentStateHub.log("Done", summary)
            onSpeak(summary)
            return "done" to summary
        }

        // wait MS
        if (lower.startsWith("wait ")) {
            val ms = line.substring(5).trim().toLongOrNull()?.coerceIn(100L, 3000L) ?: 600L
            delay(ms)
            return "waited ${ms}ms" to null
        }

        // point #N "label" OR point X Y "label"
        if (lower.startsWith("point ") || lower.startsWith("circle ")) {
            val indexMatch = Regex("^(?:point|circle)\\s+#(\\d+)\\s*(.*)$", RegexOption.IGNORE_CASE).find(line)
            if (indexMatch != null) {
                val idx = indexMatch.groupValues[1].toIntOrNull()
                val el = idx?.let { a11y?.getElementByIndex(it) }
                val label = unquote(indexMatch.groupValues[2]).ifBlank { el?.label?.trim('"') ?: "Tap here" }
                if (el != null) {
                    showAnnotation(el.centerX.toFloat(), el.centerY.toFloat(), label)
                    return "highlighted #$idx" to null
                }
                return "element #$idx not found" to null
            }

            val xyMatch = Regex("^(?:point|circle)\\s+(\\d+(?:\\.\\d+)?)\\s+(\\d+(?:\\.\\d+)?)\\s*(.*)$", RegexOption.IGNORE_CASE).find(line)
            if (xyMatch != null) {
                val x = xyMatch.groupValues[1].toFloatOrNull() ?: 360f
                val y = xyMatch.groupValues[2].toFloatOrNull() ?: 640f
                val label = unquote(xyMatch.groupValues[3]).ifBlank { "Look here" }
                showAnnotation(x, y, label)
                return "highlighted ($x,$y)" to null
            }
            return "invalid point command" to null
        }

        // Guide / Dry-Run refusal for physical mutations
        if (mode != OperatingMode.DRIVE) {
            val tapIdxMatch = Regex("^tap\\s+#(\\d+)$", RegexOption.IGNORE_CASE).find(line)
            if (tapIdxMatch != null) {
                val idx = tapIdxMatch.groupValues[1].toIntOrNull()
                val el = idx?.let { a11y?.getElementByIndex(it) }
                if (el != null) {
                    showAnnotation(el.centerX.toFloat(), el.centerY.toFloat(), "${mode.label}: Tap ${el.label.take(20)}")
                    return "${mode.label} preview on #$idx" to null
                }
            }
            AgentStateHub.log(mode.label, "Blocked physical action: $line")
            return "skipped in ${mode.label} mode" to null
        }

        // Physical actions (DRIVE mode only)
        if (a11y == null) return "Accessibility service disabled" to null

        // tap #N
        Regex("^tap\\s+#(\\d+)$", RegexOption.IGNORE_CASE).find(line)?.let { m ->
            val idx = m.groupValues[1].toInt()
            val el = a11y.getElementByIndex(idx) ?: return "Element #$idx missing" to null
            val allowed = SafetyGuard.checkAndConfirmIfSensitive("tap", "#$idx ${el.label}", currentPkg, uiSummary, el.label)
            if (!allowed) return "Blocked by SafetyGuard" to "Blocked sensitive tap"
            AgentStateHub.setStatus(AgentStatus.ACTING, "Tapping ${el.label.take(16)}")
            val ok = a11y.tapElementIndex(idx)
            AgentStateHub.log("Action", "tap #$idx (${el.label}) -> $ok")
            return (if (ok) "tapped #$idx" else "tap failed") to null
        }

        // tap X Y
        Regex("^tap\\s+(\\d+(?:\\.\\d+)?)\\s+(\\d+(?:\\.\\d+)?)$", RegexOption.IGNORE_CASE).find(line)?.let { m ->
            val x = m.groupValues[1].toFloat()
            val y = m.groupValues[2].toFloat()
            val allowed = SafetyGuard.checkAndConfirmIfSensitive("tap", "($x, $y)", currentPkg, uiSummary)
            if (!allowed) return "Blocked by SafetyGuard" to "Blocked sensitive tap"
            AgentStateHub.setStatus(AgentStatus.ACTING, "Tapping (${x.toInt()},${y.toInt()})")
            val ok = a11y.tap(x, y)
            AgentStateHub.log("Action", "tap ($x, $y) -> $ok")
            return (if (ok) "tapped ($x,$y)" else "tap failed") to null
        }

        // type #N "text"
        Regex("^type\\s+#(\\d+)\\s+(.+)$", RegexOption.IGNORE_CASE).find(line)?.let { m ->
            val idx = m.groupValues[1].toInt()
            val text = unquote(m.groupValues[2])
            val el = a11y.getElementByIndex(idx)
            val allowed = SafetyGuard.checkAndConfirmIfSensitive("type", "into #$idx: ${text.take(20)}", currentPkg, uiSummary, el?.label.orEmpty())
            if (!allowed) return "Blocked by SafetyGuard" to "Blocked sensitive typing"
            AgentStateHub.setStatus(AgentStatus.ACTING, "Typing...")
            val ok = a11y.typeIntoElementOrFocused(idx, text)
            AgentStateHub.log("Action", "type #$idx -> $ok")
            return (if (ok) "typed into #$idx" else "type failed") to null
        }

        // type "text"
        if (lower.startsWith("type ")) {
            val text = unquote(line.substring(5))
            val allowed = SafetyGuard.checkAndConfirmIfSensitive("type", text.take(20), currentPkg, uiSummary)
            if (!allowed) return "Blocked by SafetyGuard" to "Blocked sensitive typing"
            AgentStateHub.setStatus(AgentStatus.ACTING, "Typing...")
            val ok = a11y.typeIntoElementOrFocused(null, text)
            AgentStateHub.log("Action", "type -> $ok")
            return (if (ok) "typed" else "no focused editable field") to null
        }

        // swipe X1 Y1 X2 Y2
        Regex("^swipe\\s+(\\d+(?:\\.\\d+)?)\\s+(\\d+(?:\\.\\d+)?)\\s+(\\d+(?:\\.\\d+)?)\\s+(\\d+(?:\\.\\d+)?)$", RegexOption.IGNORE_CASE).find(line)?.let { m ->
            val x1 = m.groupValues[1].toFloat()
            val y1 = m.groupValues[2].toFloat()
            val x2 = m.groupValues[3].toFloat()
            val y2 = m.groupValues[4].toFloat()
            val ok = a11y.swipe(x1, y1, x2, y2, 320L)
            AgentStateHub.log("Action", "swipe -> $ok")
            return (if (ok) "swiped" else "swipe failed") to null
        }

        // scroll / system nav
        when (lower) {
            "scroll down" -> {
                a11y.performSystemOrScroll("SCROLL_DOWN")
                AgentStateHub.log("Action", "scroll down")
                return "scrolled down" to null
            }
            "scroll up" -> {
                a11y.performSystemOrScroll("SCROLL_UP")
                AgentStateHub.log("Action", "scroll up")
                return "scrolled up" to null
            }
            "back" -> {
                a11y.performSystemOrScroll("BACK")
                AgentStateHub.log("Action", "back")
                return "back" to null
            }
            "home" -> {
                a11y.performSystemOrScroll("HOME")
                AgentStateHub.log("Action", "home")
                return "home" to null
            }
            "recents" -> {
                a11y.performSystemOrScroll("RECENTS")
                AgentStateHub.log("Action", "recents")
                return "recents" to null
            }
            "notifications" -> {
                a11y.performSystemOrScroll("NOTIFICATIONS")
                AgentStateHub.log("Action", "notifications")
                return "notifications" to null
            }
        }

        // open "App or URL"
        if (lower.startsWith("open ")) {
            val target = unquote(line.substring(5))
            val res = if (looksLikeDomainOrUrl(target)) {
                IntentAccelerator.openUrl(context, target)
            } else {
                IntentAccelerator.launchApp(context, target)
            }
            AgentStateHub.log("Intent", res)
            return res to null
        }

        AgentStateHub.log("Brain", "Ignored line: $line", isWarning = true)
        return "ignored" to null
    }

    private fun showAnnotation(x: Float, y: Float, label: String) {
        AgentStateHub.setStatus(AgentStatus.TEACHING, label.take(22))
        AgentStateHub.setAnnotation(
            AnnotationTarget(
                x = x,
                y = y,
                radius = 74f,
                label = label,
                expiresAtMs = System.currentTimeMillis() + 3600L
            )
        )
        AgentStateHub.log("Guide", "Pointed ($x, $y): $label")
    }

    private fun unquote(raw: String): String {
        val t = raw.trim()
        return if (t.length >= 2 && ((t.startsWith("\"") && t.endsWith("\"")) || (t.startsWith("'") && t.endsWith("'")))) {
            t.substring(1, t.length - 1)
                .replace("\\n", "\n")
                .replace("\\\"", "\"")
        } else {
            t
        }
    }

    private fun looksLikeDomainOrUrl(target: String): Boolean {
        val t = target.lowercase()
        return t.startsWith("http://") || t.startsWith("https://") ||
            t.endsWith(".com") || t.endsWith(".in") || t.endsWith(".org") || t.endsWith(".io")
    }
}
