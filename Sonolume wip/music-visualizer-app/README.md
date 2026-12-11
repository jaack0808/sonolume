# Sonolume — Browser Music Visualizer (WIP)

A browser-based music visualizer styled like a 2000s MP3 player. Load a track (or use the built-in demo), switch skins, and watch 2D/3D audio-reactive visuals.

## Features

- **2000s MP3-player UI** with 5 full-device skins/themes:
  - Silver, Midnight, Candy Pop, Cobalt, Lime
- **Per-theme pixel-art** mini scene on the player + full-page pixel-art background
- **2D visualizer (Classic):** Particles, Bars, Tunnel, Radial pulse
- **3D visualizer (Depth):** perspective terrain grid, rings, orb field, glow/ribbon, sun+horizon, city/bars, road grid, pulse orb
- **3D camera controls:** rotate slider, auto spin, 360° auto-rotate
- **Audio analysis (Web Audio API):** bass / mids / treble levels, smoothing, sensitivity, simple beat detection
- **Mappings:** choose which audio band/beat drives each visual parameter (separate 2D/3D mapping sets)
- **Effect toggles:** separate 2D and 3D effect tabs
- **Demo track:** “Try a demo track” button (no file needed)
- **Local audio loading:** drag & drop or file picker (MP3/WAV/OGG, local files)
- **Export:** record the canvas + audio to WebM

## Quick start (easiest)

### Windows
1. Download/copy this folder.
2. Double-click **`start-windows.bat`**.
3. Your browser will open at `http://localhost:8080`.

> Requires Python installed (`python` in PATH). If you don't have Python, install it from https://www.python.org/downloads/ (check “Add Python to PATH”).

### Mac / Linux
```bash
cd music-visualizer-app
chmod +x start-mac-linux.sh
./start-mac-linux.sh
```
Then open http://localhost:8080 (the script tries to open it automatically).

### Manual (any OS)
```bash
cd music-visualizer-app
python -m http.server 8080
```
Open: http://localhost:8080

## Usage

1. Start the local server (see above) and open the app.
2. Click **TRY A DEMO TRACK** or load your own audio file (LOAD / drag & drop).
3. Press **Play**.
4. Use **Skin** to change the device theme (pixel art/background changes with it).
5. In **Settings**:
   - **Effects**: toggle 2D / 3D layers
   - **Mappings**: switch **Visual mode** (2D/3D), map Bass/Mids/Treble/Beat to visuals
   - **3D controls**: camera rotate, auto spin, 360° auto-rotate
   - **Sensitivity / Smoothing**: tune responsiveness
6. Click **Export** to start recording a WebM with the current visuals/audio. Click **Stop & Download** anytime to save it (or let it auto-finish at track end).

## Notes

- The app must be served over HTTP (not opened as `file://`) because browser media APIs are restricted on local files.
- The included demo track (`assets/demo/Drake - Hotline Bling.mp3`) is for **local/personal testing only**. Do not redistribute or host it publicly unless you have the rights. You can replace it with your own royalty-free demo audio.
- WebM export support depends on your browser/codec support. Export captures the on-screen canvas + audio as a WebM file.

## Project structure

```text
music-visualizer-app/
  index.html
  style.css
  app.js
  README.md
  HANDOFF.md
  .gitignore
  .gitattributes
  start-windows.bat
  start-mac-linux.sh
  assets/
    demo/
      Drake - Hotline Bling.mp3
      README.txt
```

## Tech

- HTML, CSS, vanilla JavaScript
- Web Audio API (FFT/analyser)
- Canvas 2D rendering
- MediaRecorder API (WebM export)

No build step, no dependencies.
