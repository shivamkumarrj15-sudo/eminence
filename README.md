# Skydive Pro (Android Edition)

An Android phone-control & multimodal AI assistant inspired by OpenAI Skydive, enhanced specifically for mobile speed, precision, and safety.

## What Makes It Better Than Desktop-Style Agents on Mobile
1. **Hybrid UI Tree + Live Vision (`SkydiveAccessibilityService`):** Combines live `MediaProjection` screen frames with Android's `AccessibilityNodeInfo` hierarchy (exact labels & center coordinates) so taps don't miss.
2. **Direct Intent Accelerator (`IntentAccelerator`):** Opens installed apps and URLs in milliseconds via Android Intents instead of multi-step menu tapping.
3. **Full-Duplex Voice + Teaching Overlay (`SkydiveOverlayService`):** Streams 16kHz echo-cancelled mic audio + plays 24kHz Gemini Live voice responses with instant barge-in interruption, plus glowing on-screen target rings (`annotate_screen`) and a 1-tap **STOP** HUD button.
4. **Proactive Mobile Safety Guard (`SafetyGuard`):** Automatically detects banking/UPI/OTP/destructive screens and pauses autonomous touch/typing until you explicitly tap **Allow Once**.

## How to Build the APK
> Note: This project was created on a PC without a local JDK/Android SDK (`java` blocked by Windows Application Control), so no local `.apk` binary was compiled here.

### Option A: Android Studio (Recommended)
1. Open `skydive-android/` in **Android Studio**.
2. Wait for Gradle Sync (`AGP 8.7.3`, `Kotlin 2.0.21`, `compileSdk 35`).
3. Connect your Android phone (USB Debugging ON) and click **Run** (or **Build > Build Bundle(s) / APK(s) > Build APK(s)**).

### Option B: GitHub Actions (No Android Studio Needed)
1. Push this folder to GitHub (move `.github/workflows/build-apk.yml` to your repo root `.github/workflows/` if needed).
2. Open the **Actions** tab -> **Build Skydive Pro Android APK** -> download `skydive-pro-debug-apk`.

## Setup on Your Android Phone
1. Install and open **Skydive Pro**.
2. Enable **Microphone**, **Notifications**, **Floating Overlay**, and **Accessibility Control Engine**.
3. Paste your **Gemini API Key** (from Google AI Studio) and verify the **Live Model ID** (default `models/gemini-3.8-live`).
4. Tap **START LIVE AGENT** and allow screen recording.
