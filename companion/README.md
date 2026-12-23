# Ultron + Jarvis 3.7.0

## Website

Open https://ultron-professor.mraprguild-cloud-sync.workers.dev/ directly in Chrome. Reload if you have an older version. Sign in using the existing Ultron password. Tap Apps or say “Open YouTube”, then confirm. Supported shortcuts attempt an Android app and include an HTTPS fallback. Your browser, app installation and link settings determine where a URL opens. For custom HTTPS links use Settings → My app shortcuts.

## Android companion

Build and install out/Ultron-Jarvis-3.7.0.apk on Android 8.0 or later. This is a locally signed direct install. Keep Android System WebView up to date. You can revoke permission for your installer to install unknown apps after installation. This build uses package online.ottguild.ultron and a dedicated local signing key. It requires internet access and loads the live assistant from the URL above. It does not include the assistant password, Cloudflare credentials or any provider keys.

1. Sign in separately in the APK. Allow microphone access for voice. Camera access is requested for live vision or the flashlight. Photos use the system file picker.
2. Select Ultron or Jarvis and Automatic, English or Tamil in Settings. Browser settings and app storage are separate. Saved server notes remain with the same assistant.
3. Tap Apps → All apps, or say “Open calculator” and confirm. The APK checks launchable display names in the current profile locally. When there is no unique match, choose an app from the list. The full installed-app list stays local. Spoken requests still go to the cloud for transcription. Custom shortcut names may be sent with voice requests.
4. Try “Volume up”, “Volume down”, “Torch on”, “Torch off”, “Open Wi-Fi settings”, “Open Bluetooth settings”, “Open phone settings” or “Go home”. Try “யூடியூப் திற”, “டார்ச் ஆன்”, “டார்ச் ஆஃப்” and “சத்தத்தை குறை”. Volume changes media by one step. Settings commands open the phone panel. Close live vision before using the torch.
5. Tap Continue only for a recognized action. Dial and text commands open the phone's dialer or composer. The app does not place a call or send a message automatically. Return to the assistant and tap Start conversation to resume after a launch.

The app runs in the foreground. It does not use Accessibility, root, a background microphone or lock-screen control. It cannot operate other apps' private screens. Android may hide work-profile or restricted apps. Some devices have no torch. If permissions were denied, check Android Settings → Apps → Ultron + Jarvis → Permissions.

## Developer build

The android source uses standard Java and Android SDK tools. On Linux use JDK 17 or 21, platform 35, Build Tools 35.0.0 and zip. Set ANDROID_HOME first. From the companion folder run

    export ANDROID_JAR="$ANDROID_HOME/platforms/android-35/android.jar"
    export BUILD_TOOLS="$ANDROID_HOME/build-tools/35.0.0"
    read -rs -p 'Signing password ' SIGN_PASS
    export SIGN_PASS
    bash build.sh
    unset SIGN_PASS

The first build creates signing.p12. Back up your own key and password privately and reuse them for updates. No signing key is included. A build signed with another key requires removing the existing app first, which clears local app data. The Worker source is in index.mjs alongside this folder. The existing live Worker is already configured. Changing its origin also requires updating the app's HOST constant and rebuilding.

## Verification

Checked compilation, manifest, APK alignment and signatures. Browser tests simulated Android and WebView user agents, shortcut routing, language options, fullscreen and confirmation. Backend tests used simulated provider results. Installation, actual app launches, permissions, native fullscreen, torch, audio, microphone and camera still require a physical device test.
