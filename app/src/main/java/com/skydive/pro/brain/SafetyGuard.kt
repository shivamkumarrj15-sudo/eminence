package com.skydive.pro.brain

import com.skydive.pro.state.AgentStateHub
import com.skydive.pro.state.AgentStatus
import com.skydive.pro.state.GuardPrompt
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.withTimeoutOrNull

/**
 * Proactive mobile safety guard.
 * Blocks autonomous taps/typing on banking, UPI, password, or destructive screens
 * unless explicitly approved by the user via the floating confirmation card.
 */
object SafetyGuard {

    private val sensitivePackages = listOf(
        "com.google.android.apps.nbu.paisa.user", // GPay
        "com.phonepe.app",
        "net.one97.paytm",
        "in.org.npci.upiapp", // BHIM
        "com.paypal.android.p2pmobile",
        "com.whatsapp.w4b"
    )

    private val sensitiveKeywords = listOf(
        "enter upi pin",
        "upi pin",
        "cvv",
        "card number",
        "pay now",
        "send money",
        "confirm payment",
        "transfer money",
        "bank transfer",
        "enter otp",
        "factory reset",
        "erase all data",
        "delete account",
        "uninstall"
    )

    suspend fun checkAndConfirmIfSensitive(
        actionName: String,
        actionDetail: String,
        currentPackage: String,
        uiSummary: String
    ): Boolean {
        val pkgLower = currentPackage.lowercase()
        val uiLower = uiSummary.lowercase()
        val detailLower = actionDetail.lowercase()

        val matchedPackage = sensitivePackages.firstOrNull { pkgLower.contains(it) }
        val matchedKeyword = sensitiveKeywords.firstOrNull { kw ->
            uiLower.contains(kw) || detailLower.contains(kw)
        }

        if (matchedPackage == null && matchedKeyword == null) {
            return true
        }

        val reason = when {
            matchedPackage != null -> "Protected payment/financial app ($matchedPackage)"
            else -> "Sensitive action/screen detected (\"$matchedKeyword\")"
        }

        AgentStateHub.setStatus(AgentStatus.GUARDED, "Guard: Approval needed")
        AgentStateHub.log("Guard", "Paused $actionName ($actionDetail): $reason", isWarning = true)

        val decision = CompletableDeferred<Boolean>()
        AgentStateHub.setGuardPrompt(
            GuardPrompt(
                actionSummary = "$actionName: $actionDetail",
                reason = reason,
                decision = decision
            )
        )

        val allowed = withTimeoutOrNull(25_000L) { decision.await() } ?: false
        if (!allowed) {
            AgentStateHub.setGuardPrompt(null)
            AgentStateHub.log("Guard", "Blocked $actionName", isWarning = true)
        } else {
            AgentStateHub.log("Guard", "User allowed $actionName once")
        }
        return allowed
    }
}
