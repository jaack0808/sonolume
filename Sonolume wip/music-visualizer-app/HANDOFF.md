# Handoff / Dev Notes (for future AI or contributors)

This file is meant to help another AI/developer pick up the project quickly after downloading the folder.

## What this project is

**Sonolume** is a static (no-build) browser music visualizer with a **2000s MP3-player** UI.

- Runs locally as static files served over HTTP.
- No npm build, no bundler, no backend.
- Main stack: vanilla HTML/CSS/JS + Web Audio API + Canvas 2D + MediaRecorder.

## Run locally

Because media APIs are restricted on `file://`, serve the folder over HTTP.

- Windows: double-click `start-windows.bat`
- Mac/Linux: `./start-mac-linux.sh`
- Manual: `python -m http.server 8080` then open `http://localhost:8080`

After code changes, do a hard refresh (`Ctrl+F5`).

## File map

- `index.html` — UI markup (MP3 player device, settings panel, canvases, controls)
- `style.css` — all styling, including 5 full-device skins/themes and layout
- `app.js` — all logic (audio loading/analyser, 2D/3D rendering, mappings, UI wiring, export, pixel-art scenes)
- `assets/demo/` — demo audio file(s) for the "Try a demo track" button
- `start-windows.bat` / `start-mac-linux.sh` — local static-server launchers
- `README.md` — user-facing run/usage docs

## Current product decisions (important)

These were explicit user requests; preserve them unless asked to change:

1. **5 full-device skins/themes** (not just color tweaks): `Silver` (`modern`), `Midnight` (`retro`), `Candy Pop` (`disco`), `Cobalt` (`cobalt`), `Lime` (`lime`).
   - Theme changes the whole device look (body/buttons/screen/bezel) and visualization palette.
2. **Randomize All must NOT change the selected skin/theme** (and should not force-switch visual mode). It randomizes effect colors/toggles/mappings/sensitivity/smoothing.
3. **Per-theme 2D pixel art**:
   - Small pixel scene above the player (`#pixelScene`) drawn by `drawPixelScene()`.
   - Full-page pixel background behind the app (`#bgScene`) drawn by `drawBgScene()` to fill the blank space around the player.
   - Pixel art is procedural (canvas-drawn) so no image assets are required.
4. **Demo track button** loads a hosted local file from `assets/demo/` through the same pipeline as user-loaded files.
5. **2D and 3D modes**:
   - Mappings panel has a **Visual mode** switch: `2D (Classic)` / `3D (Depth)`.
   - 2D and 3D mappings are separate.
   - Effects panel has **separate tabs** for **2D Effects** and **3D Effects** (2D toggles must remain available).
6. **3D rotation controls**:
   - `3D camera rotate` slider (manual angle / direction-speed influence)
   - `3D auto spin` (gentle oscillation, only when enabled)
   - `3D 360 auto-rotate` (continuous orbit when enabled)
   - When auto-rotation toggles are off, rotation should stop/hold manual angle.

## How the code is organized (`app.js`)

High-level sections (search these labels):
- DOM refs / state
- Theme presets + theme application (`THEME_PRESETS`, `applyTheme()`, `getThemeBg()`)
- Full-page background pixel art (`resizeBgScene()`, `drawBgScene()`)
- Device pixel scene (`resizePixelScene()`, `drawPixelScene()`)
- Audio loading / Web Audio graph (`initAudioContext()`, `ensureMediaElementSource()`, `connectAnalyserToCurrentAudio()`, `loadAudioFile()`)
- Band levels / beat detection / mapping helpers (`getBandLevels()`, `detectBeat()`, `getSourceValue()`)
- Visual effects (2D): `drawParticles()`, `drawBars()`, `drawTunnel()`, `drawRadial()`
- 3D visualizer: `draw3D()` (pseudo-3D perspective projection + rotation)
- Main loop: `animate()` (updates audio levels, draws 2D or 3D, then draws pixel scenes)
- Controls/UI wiring (transport, sliders, file load, demo track, randomize, export)

## Where to edit common things

### Add/change skins
- `app.js`: `THEME_PRESETS` (colors/labels) and theme class handling in `applyTheme()`
- `style.css`: `body.theme-<name> ...` rules for device/screen/buttons/panels
- `index.html`: `<option>` in `#themeSelect` and `data-theme` on the `.device`
- Pixel scenes: update `drawBgScene()` and `drawPixelScene()` for the new theme key

### Add demo tracks
- Put audio files in `assets/demo/`
- Add entries to `DEMO_TRACKS` in `app.js`:
  ```js
  const DEMO_TRACKS = [
    { name: 'Track Name', url: 'assets/demo/file.mp3' }
  ];
  ```
- Current UI loads the first demo track (button). A picker/random selector would be a good enhancement.

### Tweak visuals
- 2D: edit `drawParticles/drawBars/drawTunnel/drawRadial`
- 3D: edit `draw3D()` (look for `show*` toggles and scene sections)
- 3D camera behavior: search for `camera rotation` inside `draw3D()`

## Known limitations / gotchas

- **Must be served over HTTP** (not `file://`).
- **Demo audio copyright:** `assets/demo/Drake - Hotline Bling.mp3` is included for local/personal testing only. Do **not** publish it in a public repo unless you have rights. Replace with royalty-free audio for public sharing.
- **Browser cache:** changes to JS/CSS may require hard refresh.
- **3D is pseudo-3D** (Canvas 2D projection math), not WebGL/Three.js.
- **Pixel art is procedural**, intentionally (no external image dependency). The style can be refined to better match specific references.
- There is intentionally **no YouTube/backend integration** in this version (a previous experiment was removed).

## Good next improvements (if requested)

- Refine per-theme pixel backgrounds/scenes to match specific reference images more closely.
- Add a demo-track picker (multiple tracks) / random demo button.
- Add more 3D camera controls (zoom, pitch, reset) or a true WebGL mode.
- Improve mobile layout and touch controls.
- Add a small "no-audio loaded" 3D idle animation.
- Replace copyrighted demo with royalty-free demo for public deployment.

## Export behavior (current)

- Export uses `MediaRecorder` to capture the live canvas + audio as a WebM.
- Click **Export Video** to start recording with the currently selected effects (from current playback position).
- Click **Stop & Download** anytime to finalize and download immediately (does not force waiting until track end).
- If the track ends while recording, export auto-stops and downloads.
- Playback/visual preview is not forcibly reset after export.

## Quick smoke test checklist

- Page loads over local server (no console errors)
- "Try a demo track" loads and plays
- Local MP3 drag/drop + file picker work
- Play/Pause/seek/volume work
- Skin switch changes device + pixel scene + full-page background
- 2D mode effects/mappings work
- 3D mode effects tab/mappings work
- 3D rotate / auto spin / 360 auto-rotate work (and stop when off)
- Randomize All does **not** change skin/mode
- Export produces a WebM
