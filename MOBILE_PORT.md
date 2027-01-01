# Bandicoot Island '96 — Mobile Port (4GB RAM Optimized)

This branch/repo includes a dedicated mobile port tuned for budget and low-end **4GB RAM Android phones**, packaged both as a downloadable **Android APK** via GitHub Actions and an **offline-installable PWA**.

## Download the Android APK from GitHub

1. Push or sync this project to your GitHub repository.
2. Open the **Actions** tab → **Build Mobile 4GB APK**.
3. Wait for the build to finish (it runs unit tests, typechecks, and builds with `VITE_MOBILE_PORT=1`).
4. Download the **`Bandicoot-Island-96-Mobile-4GB-APK`** artifact, unzip it, and install `Bandicoot-Island-96-Mobile-4GB.apk` on your Android phone.
   - Tip: Push a git tag like `v1.0.0` (or trigger **Run workflow** with *Attach APK to a GitHub Release* checked) to publish the APK directly on your **Releases** page.

## Or Install as an Offline Web App (Android / iOS)

- Open the hosted game URL in Chrome (Android) or Safari (iOS).
- Tap **INSTALL MOBILE** on the title screen (or Safari **Share → Add to Home Screen**).
- The game caches assets locally for offline play and hides browser chrome.

## What's Optimized for 4GB RAM Phones

- **Auto 4GB profile (`AUTO`)**: Automatically detects `VITE_MOBILE_PORT=1`, `deviceMemory <= 4`, low core counts, or `?perf=low`.
- **Lean internal WebGL buffer**: Renders at `368×208` on `LOW` (52% fewer pixels than desktop `512×288`) with nearest-neighbor scaling for crisp PS1 visuals.
- **Adaptive dynamic resolution**: Steps down smoothly (`1.0 → 0.86 → 0.74`) when frame times spike, then recovers when headroom returns.
- **Zero shadow-map overhead on mobile**: Uses authentic PS1 ground contact blob shadows instead of costly dynamic shadow maps.
- **Tighter corridor culling & memory caps**: Smaller sector draw radius, capped particle pool (`96`), bounded baked 3D text cache (`110`), and DPR capped to `1` with no AA on the 3D world map.
- **Background suspension**: Completely pauses game WebGL rendering when full-screen menus are open or the app is backgrounded.
- **Hardware Android WebView tuning**: Keeps screen awake, disables overscroll/zoom overhead, locks text zoom to `100%`, and forces hardware compositing.

## Switching Performance Mode In-Game

Open **Options → PERF MODE** to cycle between:
- **`AUTO`** — Picks the right tier automatically (defaults to `LOW` in the mobile APK build)
- **`LOW`** — Best smoothness and lowest RAM use for 4GB phones
- **`BAL`** — Mid-tier `426×240` for 6GB+ phones
- **`HIGH`** — Full desktop `512×288` with shadow maps

You can also append `?perf=low`, `?perf=balanced`, or `?perf=high` to the URL when testing in a browser.

## Building the APK Locally

```bash
npm install --legacy-peer-deps
npm run android:sync:mobile
cd android && ./gradlew assembleDebug
```

The APK will be generated at `android/app/build/outputs/apk/debug/app-debug.apk`.
