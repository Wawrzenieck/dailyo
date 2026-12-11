# Dailyo

**[Português](README.pt-BR.md) · English**

Dailyo is a weekly routine planner for Android. Give each activity a time block and repeat it on the days you choose. See your schedule one day at a time or compare all seven days in the weekly grid.

## Install on Android

1. Download the signed **Dailyo APK** from [Releases](https://github.com/Wawrzenieck/dailyo/releases/latest) on your phone.
2. Open the APK. If Android asks for permission, allow the browser or file manager you used to install it.
3. Open **Dailyo** and follow the introduction or start with a blank routine.

Dailyo requires Android 8.0 (API 26) or later and an up-to-date Android System WebView. It works offline and stores the routine on the device.

## How it works

- Tap **+** to create a block. Set the start and end, pick one or more days, and choose a category. You can add an optional description below the block title.
- Tap a block to edit its schedule, duplicate it onto other days, or remove it. A block can run overnight, and Dailyo flags time conflicts before saving.
- Drag a block by its six-dot handle, or tap the handle and choose a position on any day. Moving a recurring block changes only the chosen occurrence. Dailyo shows and confirms any later start times needed to make room.
- In **Categories**, create a category with a name, a background color, and one of 24 animated icons. A custom category can be edited or removed.
- Open **Week** to see the whole schedule with an icon in each block. Tap a day heading to open that day.
- In **Settings → Language**, follow your device language or choose English, Portuguese, Spanish, French, German, or Italian. Dailyo uses English when the device language is unavailable.
- In **Settings → Routine backup**, save a JSON file or share it through the Android share sheet. Backups include descriptions and custom categories. Restore supports files from Dailyo 1.0.0 and asks for confirmation before replacing the current routine.

## Visual family

Graphite surfaces, two-sided rim lighting, a floating dock and short motion define the shared Liquid Glass material in [glass.css](dist/glass.css). Dailyo’s blue highlights, amber detail and stacked time-block mark are defined separately in [style.css](dist/style.css).

## Build on Windows

Install JDK 17, Android SDK Platform 35, Android SDK Build-Tools 35.0.0, and PowerShell 7. Set JAVA_HOME and ANDROID_HOME to their installation directories. Run from the repository root.

    pwsh -File ./build.ps1

The script writes an unsigned APK to build/Dailyo-unsigned.apk. To build an installable APK, set DAILYO_STORE_PASSWORD and run the same command with -Keystore and -KeyAlias using your own signing key. Updates to an installed copy must be signed with the same key as that copy.

The interface is bundled from dist/ and runs offline in Android WebView. The Android layer in android/ handles system language, the Android share sheet, and document pickers. Manrope is bundled under the [SIL Open Font License](dist/fonts/OFL.txt).
