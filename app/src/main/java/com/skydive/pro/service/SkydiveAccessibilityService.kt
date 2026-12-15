package com.skydive.pro.service

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.graphics.Path
import android.graphics.Rect
import android.os.Bundle
import android.util.DisplayMetrics
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import com.skydive.pro.state.AgentStateHub
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.withTimeoutOrNull

/**
 * Hybrid UI-tree + coordinate gesture engine for Android.
 * Combines live AccessibilityNodeInfo inspection with fluid gesture dispatch.
 */
class SkydiveAccessibilityService : AccessibilityService() {

    companion object {
        @Volatile
        var instance: SkydiveAccessibilityService? = null
            private set
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
        AgentStateHub.setAccessibilityEnabled(true)
        AgentStateHub.log("A11y", "Skydive Control Engine connected")
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        val pkg = event?.packageName?.toString()
        if (!pkg.isNullOrBlank()) {
            AgentStateHub.setCurrentPackage(pkg)
        }
    }

    override fun onInterrupt() {
        AgentStateHub.log("A11y", "Accessibility service interrupted", isWarning = true)
    }

    override fun onDestroy() {
        instance = null
        AgentStateHub.setAccessibilityEnabled(false)
        super.onDestroy()
    }

    fun getScreenMetrics(): DisplayMetrics = resources.displayMetrics

    /**
     * Produces a compact, token-efficient summary of interactive/visible UI elements
     * along with screen dimensions and exact tap centers.
     */
    fun dumpUiTreeSummary(maxNodes: Int = 60): String {
        val root = rootInActiveWindow ?: return "No active window accessible."
        val metrics = getScreenMetrics()
        val sb = StringBuilder()
        sb.append("Screen: ${metrics.widthPixels}x${metrics.heightPixels}, ")
        sb.append("Package: ${root.packageName ?: "unknown"}\n")

        val nodes = mutableListOf<String>()
        collectNodes(root, nodes, maxNodes)
        if (nodes.isEmpty()) {
            sb.append("Visible UI nodes: none\n")
        } else {
            nodes.forEachIndexed { index, line ->
                sb.append("[$index] $line\n")
            }
        }
        return sb.toString()
    }

    private fun collectNodes(
        node: AccessibilityNodeInfo?,
        out: MutableList<String>,
        maxNodes: Int
    ) {
        if (node == null || out.size >= maxNodes) return

        val text = node.text?.toString()?.trim().orEmpty()
        val desc = node.contentDescription?.toString()?.trim().orEmpty()
        val isInteractive = node.isClickable || node.isEditable || node.isScrollable

        if (node.isVisibleToUser && (isInteractive || text.isNotEmpty() || desc.isNotEmpty())) {
            val rect = Rect()
            node.getBoundsInScreen(rect)
            if (rect.width() > 0 && rect.height() > 0) {
                val flags = buildList {
                    if (node.isClickable) add("click")
                    if (node.isEditable) add("edit")
                    if (node.isScrollable) add("scroll")
                }.joinToString(",")

                val label = when {
                    text.isNotEmpty() -> "\"${text.take(40)}\""
                    desc.isNotEmpty() -> "desc=\"${desc.take(40)}\""
                    else -> node.viewIdResourceName?.substringAfterLast('/') ?: "node"
                }

                out.add("$label ($flags) center=(${rect.centerX()},${rect.centerY()})")
            }
        }

        for (i in 0 until node.childCount) {
            if (out.size >= maxNodes) break
            collectNodes(node.getChild(i), out, maxNodes)
        }
    }

    suspend fun tap(x: Float, y: Float): Boolean {
        val metrics = getScreenMetrics()
        val clampedX = x.coerceIn(1f, (metrics.widthPixels - 1).toFloat())
        val clampedY = y.coerceIn(1f, (metrics.heightPixels - 1).toFloat())

        val path = Path().apply { moveTo(clampedX, clampedY) }
        val gesture = GestureDescription.Builder()
            .addStroke(GestureDescription.StrokeDescription(path, 0L, 60L))
            .build()
        return dispatchGestureAwait(gesture)
    }

    suspend fun swipe(
        x1: Float,
        y1: Float,
        x2: Float,
        y2: Float,
        durationMs: Long = 320L
    ): Boolean {
        val metrics = getScreenMetrics()
        val maxW = (metrics.widthPixels - 1).toFloat()
        val maxH = (metrics.heightPixels - 1).toFloat()

        val path = Path().apply {
            moveTo(x1.coerceIn(1f, maxW), y1.coerceIn(1f, maxH))
            lineTo(x2.coerceIn(1f, maxW), y2.coerceIn(1f, maxH))
        }
        val gesture = GestureDescription.Builder()
            .addStroke(GestureDescription.StrokeDescription(path, 0L, durationMs.coerceIn(80L, 1500L)))
            .build()
        return dispatchGestureAwait(gesture)
    }

    suspend fun findAndTapByText(query: String): Boolean {
        val root = rootInActiveWindow ?: return false
        val target = findNodeMatching(root, query.trim().lowercase()) ?: return false

        var clickable: AccessibilityNodeInfo? = target
        while (clickable != null && !clickable.isClickable) {
            clickable = clickable.parent
        }
        if (clickable != null && clickable.performAction(AccessibilityNodeInfo.ACTION_CLICK)) {
            return true
        }

        val rect = Rect()
        target.getBoundsInScreen(rect)
        return if (!rect.isEmpty) {
            tap(rect.centerX().toFloat(), rect.centerY().toFloat())
        } else {
            false
        }
    }

    private fun findNodeMatching(node: AccessibilityNodeInfo?, query: String): AccessibilityNodeInfo? {
        if (node == null || query.isEmpty()) return null
        val text = node.text?.toString()?.lowercase().orEmpty()
        val desc = node.contentDescription?.toString()?.lowercase().orEmpty()
        if (node.isVisibleToUser && (text.contains(query) || desc.contains(query))) {
            return node
        }
        for (i in 0 until node.childCount) {
            val found = findNodeMatching(node.getChild(i), query)
            if (found != null) return found
        }
        return null
    }

    fun typeText(text: String): Boolean {
        val root = rootInActiveWindow ?: return false
        val target = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)
            ?: findFirstEditable(root)
            ?: return false

        val args = Bundle().apply {
            putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text)
        }
        return target.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
    }

    private fun findFirstEditable(node: AccessibilityNodeInfo?): AccessibilityNodeInfo? {
        if (node == null) return null
        if (node.isVisibleToUser && node.isEditable) return node
        for (i in 0 until node.childCount) {
            val found = findFirstEditable(node.getChild(i))
            if (found != null) return found
        }
        return null
    }

    suspend fun performSystemOrScroll(action: String): Boolean {
        val metrics = getScreenMetrics()
        val cx = metrics.widthPixels / 2f
        val h = metrics.heightPixels.toFloat()

        return when (action.uppercase()) {
            "BACK" -> performGlobalAction(GLOBAL_ACTION_BACK)
            "HOME" -> performGlobalAction(GLOBAL_ACTION_HOME)
            "RECENTS" -> performGlobalAction(GLOBAL_ACTION_RECENTS)
            "NOTIFICATIONS" -> performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS)
            "SCROLL_DOWN" -> swipe(cx, h * 0.72f, cx, h * 0.28f, 300L)
            "SCROLL_UP" -> swipe(cx, h * 0.28f, cx, h * 0.72f, 300L)
            else -> false
        }
    }

    private suspend fun dispatchGestureAwait(gesture: GestureDescription): Boolean {
        val result = CompletableDeferred<Boolean>()
        val started = dispatchGesture(
            gesture,
            object : GestureResultCallback() {
                override fun onCompleted(gestureDescription: GestureDescription?) {
                    result.complete(true)
                }

                override fun onCancelled(gestureDescription: GestureDescription?) {
                    result.complete(false)
                }
            },
            null
        )
        if (!started) return false
        return withTimeoutOrNull(2500L) { result.await() } ?: false
    }
}
