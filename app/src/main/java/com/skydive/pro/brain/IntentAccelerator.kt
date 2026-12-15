package com.skydive.pro.brain

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build

/**
 * Direct Android Intent shortcuts for instant app & URL launches
 * without slow multi-step menu navigation.
 */
object IntentAccelerator {

    fun launchApp(context: Context, appQuery: String): String {
        val query = appQuery.trim().lowercase()
        if (query.isEmpty()) return "Error: app_name is empty."

        val pm = context.packageManager
        val mainIntent = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }

        val resolveInfos = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.queryIntentActivities(mainIntent, PackageManager.ResolveInfoFlags.of(0L))
        } else {
            @Suppress("DEPRECATION")
            pm.queryIntentActivities(mainIntent, 0)
        }

        val bestMatch = resolveInfos.firstOrNull { info ->
            val label = info.loadLabel(pm).toString().lowercase()
            val pkg = info.activityInfo.packageName.lowercase()
            label == query || label.contains(query) || pkg.contains(query)
        } ?: return "App '$appQuery' not found among installed launcher apps."

        val pkgName = bestMatch.activityInfo.packageName
        val launchIntent = pm.getLaunchIntentForPackage(pkgName)?.apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        } ?: return "Cannot launch $pkgName."

        context.startActivity(launchIntent)
        return "Launched ${bestMatch.loadLabel(pm)} ($pkgName)"
    }

    fun openUrl(context: Context, rawUrl: String): String {
        val normalized = if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
            rawUrl
        } else {
            "https://$rawUrl"
        }
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(normalized)).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return "Opened URL: $normalized"
    }
}
