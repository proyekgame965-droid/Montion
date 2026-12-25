# MONTION — Football Career Beta

**Montion** is an Android-ready, 3D first-person football career prototype. It is built with Vite, Three.js and Capacitor.

## Beta 0.2 features

- Player creation: name, nationality, age, shirt number, position and career origin story.
- Career progression: XP, levels, overall rating, goals, wins, fans, money, reputation and trophy cabinet.
- Manual daily life activities: gym, meals, hydration, sleep, football training and recovery.
- Home and family hub.
- 3D stadium scene with pitch markings, goals, stands and instanced crowd.
- First-person POV match camera.
- Touch joystick, drag-to-look and action buttons.
- Control presets: Pro, PlayStation-style labels and Casual (the current beta uses the same core actions with different button labels).
- Keyboard fallback: WASD/arrows to move, Shift to sprint, J pass, K shoot, L through pass, U tackle.
- Match clock, score, shape-aware defensive pressure, timed support runs, lane-aware weighted passing, player attributes in match physics, goalkeeper reactions and dynamic match ratings.
- Career stats, fans, rewards and unlockable milestones are saved locally on the device.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the local Vite URL in a browser. For a production web build:

```bash
npm run build
```

## Build Android APK locally

Install Android Studio / Android SDK and Java 21, then:

```bash
npm install
npm run build
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

The APK is created at `android/app/build/outputs/apk/debug/app-debug.apk`.

## GitHub Actions

- Pushes to `main` build the Android debug APK and upload it as the **Montion-Beta-APK** workflow artifact.
- Pushing a tag that starts with `v` builds the APK and publishes it as a prerelease asset.
- A manual run is also available from the Actions tab.

The APK produced by this beta workflow is a **debug-signed test build**, not a Play Store production-signed release. Keep the debug APK private to test devices if appropriate. A production release needs a protected signing keystore and secrets.

## Current beta scope

This is a playable prototype foundation, not a full PES 2021-scale simulation. Player AI, rules, passing and match statistics are intentionally simplified. Real club/player databases, licensed kits, complete 11v11 tactical systems, referees, fouls, substitutions, online multiplayer, voice/commentary and advanced licensing, online multiplayer and full production motion capture are not included yet. Player bodies are articulated procedural models with kit details, player numbers, first-person arms and locomotion animation. The PlayStation preset changes the displayed action glyphs; controller hardware mapping is a future iteration.

All career progress is stored locally in the app/browser on the device.
