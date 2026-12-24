package com.skydive.pro.brain

import com.skydive.pro.state.AgentStateHub
import com.skydive.pro.state.AgentStatus
import com.skydive.pro.state.GuardPrompt
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.withTimeoutOrNull

/**
 * Freefall-grade Safety Gate for Android.
 * Always pauses and asks before payments/UPI, logins/OTP/passwords, deletes, or irreversible sends.
 */
object SafetyGuard {

    private val sensitivePackages = listOf(
        "com.google.android.apps.nbu.paisa.user", // GPay
        "com.phonepe.app",
        "net.one97.paytm",
        "in.org.npci.upiapp", // BHIM
        "com.paypal.android.p2pmobile"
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
        "place order",
        "buy now",
        "checkout",
        "enter otp",
        "factory reset",
        "erase all data",
        "delete account",
        "uninstall",
        "delete permanently"
    )

    private val sensitiveActionTargets = listOf(
        "pay", "send", "delete", "remove", "uninstall", "buy", "order", "confirm", "submit"
    )

    suspend fun checkAndConfirmIfSensitive(
        actionName: String,
        actionDetail: String,
        currentPackage: String,
        uiSummary: String,
        targetLabel: String = ""
    ): Boolean {
        val pkgLower = currentPackage.lowercase()
        val uiLower = uiSummary.lowercase()
        val detailLower = actionDetail.lowercase()
        val targetLower = targetLabel.lowercase()

        val matchedPackage = sensitivePackages.firstOrNull { pkgLower.contains(it) }
        val matchedKeyword = sensitiveKeywords.firstOrNull { kw ->
            uiLower.contains(kw) || detailLower.contains(kw)
        }
        val matchedTarget = sensitiveActionTargets.firstOrNull { kw ->
            targetLower.contains(kw)
        }

        if (matchedPackage == null && matchedKeyword == null && matchedTarget == null) {
            return true
        }

        val reason = when {
            matchedPackage != null -> "Protected payment/financial app ($matchedPackage)"
            matchedKeyword != null -> "Sensitive screen/action (\"$matchedKeyword\")"
            else -> "Potentially irreversible action on \"$targetLabel\""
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
            AgentStateHub.log("Guard", "Approved $actionName once")
        }
        return allowed
    }
}
