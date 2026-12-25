# MONTION — Football Career Beta 0.3

Landscape-first 3D football career game built with Vite, Three.js and Capacitor.

## This upgrade

- Native Android activity is patched to `screenOrientation="landscape"`.
- Original animated MONTION studio intro (not copied from another game's logo/animation).
- 3D city exploration with third-person character movement, touch joystick, drag look, sprint, streets, buildings, apartments, gym, cafe, academy, park, stadium, NPCs and minimap.
- City hotspots trigger the existing career activities: gym, food, recovery, sleep, training and match entry.
- Mixamo FBX runtime integration: loads a skinned player FBX and separate idle/walk/run/sprint/pass/shoot/tackle/celebrate animation clips when the account-exported files are present.
- If Mixamo exports are absent, the existing procedural rig remains as a fallback. See `public/assets/mixamo/README.md`.

## Mixamo asset setup

Mixamo requires an Adobe ID. Export one character as FBX Binary / With Skin and compatible animation clips as FBX Binary / Without Skin. Use the same Mixamo skeleton. Put the exports at the exact paths in `public/assets/mixamo/README.md`.

The repository does not pretend to contain Mixamo files that were not downloaded from the account. The loader is ready, but the exported FBX files still need to be supplied from the user's Mixamo session before the realistic animated character can replace the fallback.

## Build

```bash
npm install
npm run dev
npm run build
```

Android build via GitHub Actions installs the Android SDK, generates the Capacitor project, patches MainActivity to landscape, then runs Gradle assembleDebug and uploads a prerelease APK.

```bash
npx cap add android
npx cap sync android
node scripts/patch-android.mjs
cd android && ./gradlew assembleDebug
```

APK: `android/app/build/outputs/apk/debug/app-debug.apk`.

The GitHub Actions APK is a debug-signed test build, not a Play Store release-signed package.
