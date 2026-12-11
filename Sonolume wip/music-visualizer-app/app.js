(() => {
  // --- Elements ---
  const canvas = document.getElementById('visualizer');
  const ctx = canvas.getContext('2d');
  const dropZone = document.getElementById('dropZone');
  const dropOverlay = document.getElementById('dropOverlay');
  const audioFileInput = document.getElementById('audioFile');
  const playBtn = document.getElementById('playBtn');
  const playIcon = document.getElementById('playIcon');
  const playLabel = document.getElementById('playLabel');
  const trackNameEl = document.getElementById('trackName');
  const timeDisplay = document.getElementById('timeDisplay');
  const exportBtn = document.getElementById('exportBtn');
  const exportLabel = document.getElementById('exportLabel');
  const exportNote = document.getElementById('exportNote');

  const themeSelectEl = document.getElementById('themeSelect');
  const particleColorEl = document.getElementById('particleColor');
  const barColorEl = document.getElementById('barColor');
  const tunnelColorEl = document.getElementById('tunnelColor');
  const radialColorEl = document.getElementById('radialColor');
  const showLyricsCanvasEl = document.getElementById('showLyricsCanvas');
  const randomizeBtnEl = document.getElementById('randomizeBtn');

  // MP3 player hardware buttons
  const loadBtn = document.getElementById('loadBtn');
  const menuBtn = document.getElementById('menuBtn');
  const seekBackBtn = document.getElementById('seekBackBtn');
  const seekForwardBtn = document.getElementById('seekForwardBtn');
  const volUpBtn = document.getElementById('volUpBtn');
  const volDownBtn = document.getElementById('volDownBtn');
  const screenStatusEl = document.getElementById('screenStatus');


  const SEEK_STEP = 5; // seconds

  const fxParticlesEl = document.getElementById('fxParticles');
  const fxBarsEl = document.getElementById('fxBars');
  const fxTunnelEl = document.getElementById('fxTunnel');
  const fxRadialEl = document.getElementById('fxRadial');
  const fx3dTerrainEl = document.getElementById('fx3dTerrain');
  const fx3dRingsEl = document.getElementById('fx3dRings');
  const fx3dOrbsEl = document.getElementById('fx3dOrbs');
  const fx3dGlowEl = document.getElementById('fx3dGlow');
  const fx3dSunEl = document.getElementById('fx3dSun');
  const fx3dCityEl = document.getElementById('fx3dCity');
  const fx3dRoadEl = document.getElementById('fx3dRoad');
  const fx3dOrbEl = document.getElementById('fx3dOrb');
  const fxTab2d = document.getElementById('fxTab2d');
  const fxTab3d = document.getElementById('fxTab3d');
  const effects2dEl = document.getElementById('effects2d');
  const effects3dEl = document.getElementById('effects3d');

  const visualModeEl = document.getElementById('visualMode');
  const mappings2dEl = document.getElementById('mappings2d');
  const mappings3dEl = document.getElementById('mappings3d');
  const mapParticleSizeEl = document.getElementById('mapParticleSize');
  const mapParticleCountEl = document.getElementById('mapParticleCount');
  const mapBarsEl = document.getElementById('mapBars');
  const mapTunnelSpeedEl = document.getElementById('mapTunnelSpeed');
  const mapTunnelGlowEl = document.getElementById('mapTunnelGlow');
  const mapRadialEl = document.getElementById('mapRadial');
  const map3dTerrainEl = document.getElementById('map3dTerrain');
  const map3dRingEl = document.getElementById('map3dRing');
  const map3dSpeedEl = document.getElementById('map3dSpeed');
  const map3dGlowEl = document.getElementById('map3dGlow');
  const map3dRotateEl = document.getElementById('map3dRotate');
  const map3dAutoSpinEl = document.getElementById('map3dAutoSpin');
  const map3dAutoRotate360El = document.getElementById('map3dAutoRotate360');

  function setFxTab(tab) {
    const t = tab === '3d' ? '3d' : '2d';
    if (effects2dEl) effects2dEl.style.display = t === '2d' ? '' : 'none';
    if (effects3dEl) effects3dEl.style.display = t === '3d' ? '' : 'none';
    if (fxTab2d) fxTab2d.classList.toggle('active', t === '2d');
    if (fxTab3d) fxTab3d.classList.toggle('active', t === '3d');
  }
  if (fxTab2d) fxTab2d.addEventListener('click', () => setFxTab('2d'));
  if (fxTab3d) fxTab3d.addEventListener('click', () => setFxTab('3d'));

  function syncMappingModeUI() {
    const mode = visualModeEl ? visualModeEl.value : '2d';
    if (mappings2dEl) mappings2dEl.style.display = mode === '3d' ? 'none' : '';
    if (mappings3dEl) mappings3dEl.style.display = mode === '3d' ? '' : 'none';
    // convenience: switch effects tab to match mode (user can still click back)
    setFxTab(mode === '3d' ? '3d' : '2d');
  }
  if (visualModeEl) visualModeEl.addEventListener('change', syncMappingModeUI);
  syncMappingModeUI();
  setFxTab(visualModeEl && visualModeEl.value === '3d' ? '3d' : '2d');

  const sensitivityEl = document.getElementById('sensitivity');
  const smoothnessEl = document.getElementById('smoothness');
  const lyricsInputEl = document.getElementById('lyricsInput');
  const lyricsDisplayEl = document.getElementById('lyricsDisplay');

  let parsedLyrics = []; // {time: seconds, text: string}
  function parseLRC(text) {
    const lines = text.split('\n');
    const result = [];
    const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
    for (const line of lines) {
      const matches = [...line.matchAll(timeRegex)];
      if (matches.length === 0) continue;
      const lyricText = line.replace(timeRegex, '').trim();
      for (const m of matches) {
        const min = parseInt(m[1], 10);
        const sec = parseInt(m[2], 10);
        const ms = m[3] ? parseInt(m[3].padEnd(3, '0'), 10) : 0;
        const time = min * 60 + sec + ms / 1000;
        result.push({ time, text: lyricText });
      }
    }
    result.sort((a, b) => a.time - b.time);
    return result;
  }
  if (lyricsInputEl && lyricsDisplayEl) {
    lyricsInputEl.addEventListener('input', () => {
      const txt = lyricsInputEl.value.trim();
      lyricsDisplayEl.textContent = txt || 'No lyrics loaded.';
      parsedLyrics = parseLRC(txt);
    });
  }

  // --- Audio state ---
  let audioCtx = null;
  let analyser = null;
  let sourceNode = null;
  let audioEl = null;
  let dataArray = null;
  let freqArray = null;
  let audioBufferUrl = null;

  // Smoothed values
  let smoothBass = 0, smoothMids = 0, smoothTreble = 0;
  let beatPulse = 0;
  // Beat detection
  let bassHistory = [];
  const BASS_HISTORY_SIZE = 43; // ~1 second at 60fps
  let lastBeatTime = 0;

  // Particles
  let particles = [];

  // Tunnel
  let tunnelOffset = 0;

  // Theme / MP3 player skins
  const themeBadgeEl = document.getElementById('themeBadge');
  const THEME_PRESETS = {
    // "modern" = Silver (classic silver 2000s MP3 player, green LCD)
    modern: { label: 'Silver MP3',     particle: '#7ef2a6', bar: '#7ef2a6', tunnel: '#a8ffca', radial: '#7ef2a6', bg: [8, 18, 12] },
    // "retro" = Midnight (black player, amber LCD)
    retro:  { label: 'Midnight MP3',   particle: '#ffb04a', bar: '#ffcc66', tunnel: '#ff8a3a', radial: '#ffd28a', bg: [20, 14, 6] },
    // "disco" = Candy Pop (translucent pink/purple, cyan LCD)
    disco:  { label: 'Candy Pop MP3',  particle: '#7df0ff', bar: '#ff8fe6', tunnel: '#9a7dff', radial: '#7df0ff', bg: [16, 10, 30] },
    // "cobalt" = Cobalt (metallic blue player, ice-blue LCD)
    cobalt: { label: 'Cobalt MP3',     particle: '#7fd4ff', bar: '#9be8ff', tunnel: '#5ab8ff', radial: '#b6f0ff', bg: [6, 14, 26] },
    // "lime" = Lime (Y2K lime plastic player, yellow-green LCD)
    lime:   { label: 'Lime MP3',       particle: '#c8ff5a', bar: '#e6ff7a', tunnel: '#a6f04a', radial: '#d8ff8a', bg: [14, 20, 6] }
  };

  function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? { r: parseInt(result[1],16), g: parseInt(result[2],16), b: parseInt(result[3],16) } : {r:126,g:242,b:166};
  }
  function getTheme() {
    return (themeSelectEl && THEME_PRESETS[themeSelectEl.value]) ? themeSelectEl.value : 'modern';
  }
  function getThemeBg() {
    return THEME_PRESETS[getTheme()].bg;
  }
  function setScreenStatus(text) {
    if (screenStatusEl) screenStatusEl.textContent = text;
  }
  function applyTheme(theme, opts) {
    const preset = THEME_PRESETS[theme] || THEME_PRESETS.modern;
    document.body.classList.remove('theme-modern', 'theme-retro', 'theme-disco', 'theme-cobalt', 'theme-lime');
    document.body.classList.add('theme-' + theme);
    if (themeBadgeEl) themeBadgeEl.textContent = preset.label;
    // Sync effect colors to the skin's screen palette when switching skins (not on randomize)
    if (!opts || !opts.keepColors) {
      if (particleColorEl) particleColorEl.value = preset.particle;
      if (barColorEl) barColorEl.value = preset.bar;
      if (tunnelColorEl) tunnelColorEl.value = preset.tunnel;
      if (radialColorEl) radialColorEl.value = preset.radial;
    }
  }
  function randomHex() {
    return '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6,'0');
  }
  function randomFromPalette(palette) {
    // pick a vibrant color biased toward the theme palette
    if (Math.random() < 0.5) return palette[Math.floor(Math.random()*palette.length)];
    return randomHex();
  }
  function randomizeAll() {
    // Keep the current skin/theme; randomize only the visualizer settings.
    const p = THEME_PRESETS[getTheme()] || THEME_PRESETS.modern;
    const palette = [p.particle, p.bar, p.tunnel, p.radial, '#ffffff'];
    // colors
    if (particleColorEl) particleColorEl.value = randomFromPalette(palette);
    if (barColorEl) barColorEl.value = randomFromPalette(palette);
    if (tunnelColorEl) tunnelColorEl.value = randomFromPalette(palette);
    if (radialColorEl) radialColorEl.value = randomFromPalette(palette);
    // toggles
    if (fxParticlesEl) fxParticlesEl.checked = Math.random() > 0.3;
    if (fxBarsEl) fxBarsEl.checked = Math.random() > 0.3;
    if (fxTunnelEl) fxTunnelEl.checked = Math.random() > 0.3;
    if (fxRadialEl) fxRadialEl.checked = Math.random() > 0.3;
    if (fx3dTerrainEl) fx3dTerrainEl.checked = Math.random() > 0.25;
    if (fx3dRingsEl) fx3dRingsEl.checked = Math.random() > 0.25;
    if (fx3dOrbsEl) fx3dOrbsEl.checked = Math.random() > 0.25;
    if (fx3dGlowEl) fx3dGlowEl.checked = Math.random() > 0.25;
    if (fx3dSunEl) fx3dSunEl.checked = Math.random() > 0.25;
    if (fx3dCityEl) fx3dCityEl.checked = Math.random() > 0.25;
    if (fx3dRoadEl) fx3dRoadEl.checked = Math.random() > 0.25;
    if (fx3dOrbEl) fx3dOrbEl.checked = Math.random() > 0.25;
    if (showLyricsCanvasEl) showLyricsCanvasEl.checked = Math.random() > 0.5;
    // mappings
    const sources = ['bass','mids','treble','beat'];
    const randSrc = () => sources[Math.floor(Math.random()*sources.length)];
    if (mapParticleSizeEl) mapParticleSizeEl.value = randSrc();
    if (mapParticleCountEl) mapParticleCountEl.value = randSrc();
    if (mapBarsEl) mapBarsEl.value = randSrc();
    if (mapTunnelSpeedEl) mapTunnelSpeedEl.value = randSrc();
    if (mapTunnelGlowEl) mapTunnelGlowEl.value = randSrc();
    if (mapRadialEl) mapRadialEl.value = randSrc();
    // sliders
    if (sensitivityEl) sensitivityEl.value = (0.5 + Math.random()*2.5).toFixed(1);
    if (smoothnessEl) smoothnessEl.value = (Math.random()*0.9).toFixed(2);
  }
  if (randomizeBtnEl) randomizeBtnEl.addEventListener('click', randomizeAll);

  if (themeSelectEl) {
    themeSelectEl.addEventListener('change', () => applyTheme(themeSelectEl.value));
    applyTheme(themeSelectEl.value);
  }

  // Resize canvas
  function setupCanvasSize() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
  }
  window.addEventListener('resize', () => {
    setupCanvasSize();
  });
  setupCanvasSize();

  // --- Audio setup ---
  function initAudioContext() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function setPlayUI(isPlaying) {
    if (isPlaying) {
      playLabel.textContent = 'PAUSE';
      playIcon.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>';
      setScreenStatus('PLAYING');
    } else {
      playLabel.textContent = 'PLAY';
      playIcon.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"></polygon></svg>';
      setScreenStatus(audioEl ? 'PAUSED' : 'READY');
    }
  }

  // Minimal ID3v2 USLT extractor
  function extractUSLTLyrics(arrayBuffer) {
    try {
      const view = new DataView(arrayBuffer);
      // Check for "ID3"
      if (view.getUint8(0) !== 0x49 || view.getUint8(1) !== 0x44 || view.getUint8(2) !== 0x33) return null;
      const version = view.getUint8(3);
      const size = (view.getUint8(6) & 0x7f) << 21 | (view.getUint8(7) & 0x7f) << 14 | (view.getUint8(8) & 0x7f) << 7 | (view.getUint8(9) & 0x7f);
      let offset = 10;
      const end = 10 + size;
      while (offset + 10 < end && offset + 10 < arrayBuffer.byteLength) {
        const frameId = String.fromCharCode(view.getUint8(offset), view.getUint8(offset+1), view.getUint8(offset+2), view.getUint8(offset+3));
        const frameSize = version >= 4
          ? (view.getUint8(offset+4)&0x7f)<<21 | (view.getUint8(offset+5)&0x7f)<<14 | (view.getUint8(offset+6)&0x7f)<<7 | (view.getUint8(offset+7)&0x7f)
          : view.getUint32(offset+4);
        offset += 10;
        if (frameSize <= 0 || offset + frameSize > arrayBuffer.byteLength) break;
        if (frameId === 'USLT') {
          const enc = view.getUint8(offset);
          // skip lang (3 bytes) + description (null-terminated) - simplify: read rest as text
          let textStart = offset + 1 + 3;
          // find null terminator for description depending on encoding
          if (enc === 0 || enc === 3) { // ISO-8859-1 or UTF-8
            // skip description
            while (textStart < offset + frameSize && view.getUint8(textStart) !== 0) textStart++;
            textStart++; // skip null
            const bytes = new Uint8Array(arrayBuffer, textStart, offset + frameSize - textStart);
            return new TextDecoder(enc === 3 ? 'utf-8' : 'iso-8859-1').decode(bytes).replace(/\0/g, '').trim();
          } else { // UTF-16
            while (textStart + 1 < offset + frameSize) {
              if (view.getUint8(textStart) === 0 && view.getUint8(textStart+1) === 0) { textStart += 2; break; }
              textStart += 2;
            }
            const bytes = new Uint8Array(arrayBuffer, textStart, offset + frameSize - textStart);
            return new TextDecoder('utf-16').decode(bytes).replace(/\0/g, '').trim();
          }
        }
        offset += frameSize;
      }
    } catch (e) { /* ignore parse errors */ }
    return null;
  }

  function wireAudioElement() {
    if (!audioEl) return;
    audioEl.onloadedmetadata = () => {
      playBtn.disabled = false;
      exportBtn.disabled = false;
      dropOverlay.classList.add('hidden');
      updateTimeDisplay();
      setScreenStatus('READY');
    };
    audioEl.ontimeupdate = updateTimeDisplay;
    audioEl.onended = () => {
      setPlayUI(false);
      setScreenStatus('ENDED');
    };
    audioEl.onerror = () => {
      const code = audioEl && audioEl.error ? audioEl.error.code : 0;
      if (code) {
        setScreenStatus('ERROR');
      }
    };
  }

  function loadAudioFile(file) {
    if (!file) return;
    initAudioContext();
    setScreenStatus('LOADING');

    // Clean up previous audio
    if (audioEl) {
      try { audioEl.pause(); } catch (e) {}
      audioEl.removeAttribute('src');
      audioEl.load();
    }
    if (audioBufferUrl) {
      try { URL.revokeObjectURL(audioBufferUrl); } catch (e) {}
      audioBufferUrl = null;
    }

    audioBufferUrl = URL.createObjectURL(file);
    setPlayUI(false);

    audioEl = new Audio();
    audioEl.preload = 'auto';
    audioEl.src = audioBufferUrl;
    wireAudioElement();

    trackNameEl.textContent = file.name.replace(/\.[^/.]+$/, '');

    // Try to extract embedded lyrics from MP3 (ID3v2 USLT)
    if (file.name.toLowerCase().endsWith('.mp3')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const lyrics = extractUSLTLyrics(ev.target.result);
        if (lyrics && lyricsInputEl && lyricsDisplayEl) {
          lyricsInputEl.value = lyrics;
          lyricsDisplayEl.textContent = lyrics;
          parsedLyrics = parseLRC(lyrics);
        }
      };
      reader.readAsArrayBuffer(file.slice(0, 256 * 1024)); // read first 256KB for tags
    }

    // (Re)connect Web Audio graph for this element
    if (sourceNode) {
      try { sourceNode.disconnect(); } catch (e) {}
      sourceNode = null;
    }
    try {
      sourceNode = audioCtx.createMediaElementSource(audioEl);
      if (!analyser) {
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048;
      }
      analyser.smoothingTimeConstant = parseFloat(smoothnessEl.value);
      const bufferLength = analyser.frequencyBinCount;
      dataArray = new Uint8Array(bufferLength);
      freqArray = new Uint8Array(bufferLength);
      sourceNode.connect(analyser);
      analyser.connect(audioCtx.destination);
    } catch (err) {
      console.error('Audio graph setup failed:', err);
      setScreenStatus('ERROR');
    }
  }

  function updateTimeDisplay() {
    if (!audioEl) return;
    const cur = formatTime(audioEl.currentTime || 0);
    const dur = formatTime(audioEl.duration || 0);
    timeDisplay.textContent = `${cur} / ${dur}`;
  }

  function formatTime(s) {
    if (!isFinite(s)) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  }

  // --- Frequency analysis ---
  function getBandLevels() {
    if (!analyser || !freqArray) return { bass: 0, mids: 0, treble: 0 };
    analyser.getByteFrequencyData(freqArray);
    const sampleRate = audioCtx.sampleRate;
    const binCount = analyser.frequencyBinCount;
    const binHz = sampleRate / (analyser.fftSize);

    // Define ranges
    const bassRange = [20, 250];
    const midsRange = [250, 2000];
    const trebleRange = [2000, 8000];

    function avgInRange(lowHz, highHz) {
      const startBin = Math.max(1, Math.floor(lowHz / binHz));
      const endBin = Math.min(binCount - 1, Math.ceil(highHz / binHz));
      let sum = 0, count = 0;
      for (let i = startBin; i <= endBin; i++) {
        sum += freqArray[i];
        count++;
      }
      return count > 0 ? (sum / count) / 255 : 0;
    }

    return {
      bass: avgInRange(bassRange[0], bassRange[1]),
      mids: avgInRange(midsRange[0], midsRange[1]),
      treble: avgInRange(trebleRange[0], trebleRange[1])
    };
  }

  function detectBeat(bassLevel) {
    bassHistory.push(bassLevel);
    if (bassHistory.length > BASS_HISTORY_SIZE) bassHistory.shift();
    const avg = bassHistory.reduce((a, b) => a + b, 0) / bassHistory.length;
    const threshold = avg * 1.35 + 0.02;
    const now = performance.now();
    if (bassLevel > threshold && bassLevel > 0.15 && (now - lastBeatTime) > 180) {
      lastBeatTime = now;
      return 1.0;
    }
    return 0.0;
  }

  function getSourceValue(source) {
    const sens = parseFloat(sensitivityEl.value);
    switch (source) {
      case 'bass': return smoothBass * sens;
      case 'mids': return smoothMids * sens;
      case 'treble': return smoothTreble * sens;
      case 'beat': return beatPulse * sens;
      default: return 0;
    }
  }

  // --- Particles ---
  function initParticles() {
    particles = [];
    const count = 80;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        baseR: 1 + Math.random() * 2
      });
    }
  }

  function drawParticles(bassVal, energyVal) {
    const w = canvas.width;
    const h = canvas.height;
    const sizeMult = 1 + bassVal * 2.5;
    const speedMult = 0.3 + energyVal * 2;
    const col = hexToRgb(particleColorEl ? particleColorEl.value : (barColorEl ? barColorEl.value : '#c8f560'));

    if (particles.length === 0) initParticles();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of particles) {
      p.x += p.vx * speedMult * 2;
      p.y += p.vy * speedMult * 2;
      if (p.x < 0) p.x = w;
      if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h;
      if (p.y > h) p.y = 0;

      const r = p.baseR * sizeMult;
      const alpha = 0.4 + energyVal * 0.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${alpha})`;
      ctx.fill();
    }
    ctx.restore();
  }

  // --- Bars ---
  function drawBars(trebleVal) {
    if (!analyser || !freqArray) return;
    analyser.getByteFrequencyData(freqArray);
    const w = canvas.width;
    const h = canvas.height;
    const barCount = 64;
    const barWidth = w / barCount;
    const step = Math.floor(freqArray.length / barCount);
    const barCol = hexToRgb(barColorEl ? barColorEl.value : '#c8f560');

    ctx.save();
    for (let i = 0; i < barCount; i++) {
      const val = freqArray[i * step] / 255;
      const barH = val * h * 0.6 * (0.5 + trebleVal * 1.5);
      const x = i * barWidth;
      const y = h - barH;
      const grad = ctx.createLinearGradient(x, h, x, y);
      grad.addColorStop(0, `rgba(${barCol.r}, ${barCol.g}, ${barCol.b}, 0.1)`);
      grad.addColorStop(1, `rgba(${barCol.r}, ${barCol.g}, ${barCol.b}, ${0.3 + val * 0.7})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, y, barWidth - 2, barH);
    }
    ctx.restore();
  }
  // --- Radial ---
  function drawRadial(intensityVal) {
    if (!analyser || !freqArray) return;
    analyser.getByteFrequencyData(freqArray);
    const w = canvas.width, h = canvas.height;
    const cx = w / 2, cy = h / 2;
    const col = hexToRgb(radialColorEl ? radialColorEl.value : (barColorEl ? barColorEl.value : '#c8f560'));
    const bars = 80;
    const step = Math.floor(freqArray.length / bars);
    const baseR = Math.min(w, h) * 0.15;
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < bars; i++) {
      const val = freqArray[i * step] / 255;
      const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
      const len = (20 + val * 120) * (0.5 + intensityVal);
      const x1 = Math.cos(angle) * baseR;
      const y1 = Math.sin(angle) * baseR;
      const x2 = Math.cos(angle) * (baseR + len);
      const y2 = Math.sin(angle) * (baseR + len);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${0.4 + val * 0.6})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- Tunnel ---
  function drawTunnel(speedVal, glowVal) {
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const maxR = Math.sqrt(cx * cx + cy * cy);

    tunnelOffset += 0.5 + speedVal * 4;
    if (tunnelOffset > 60) tunnelOffset = 0;

    const col = hexToRgb(tunnelColorEl ? tunnelColorEl.value : (barColorEl ? barColorEl.value : '#c8f560'));
    ctx.save();
    ctx.translate(cx, cy);
    const rings = 18;
    for (let i = 0; i < rings; i++) {
      const t = (i * 60 + tunnelOffset) % (rings * 60);
      const r = (t / (rings * 60)) * maxR;
      const alpha = (1 - t / (rings * 60)) * (0.15 + glowVal * 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${alpha})`;
      ctx.lineWidth = 1 + glowVal * 2;
      ctx.stroke();
    }
    const lines = 24;
    for (let i = 0; i < lines; i++) {
      const angle = (i / lines) * Math.PI * 2 + tunnelOffset * 0.01;
      const innerR = maxR * 0.1;
      const outerR = maxR * (0.6 + glowVal * 0.4);
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * innerR, Math.sin(angle) * innerR);
      ctx.lineTo(Math.cos(angle) * outerR, Math.sin(angle) * outerR);
      ctx.strokeStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${0.1 + glowVal * 0.3})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- Background pixel-art scene (full-page, fills the space around the player) ---
  const bgScene = document.getElementById('bgScene');
  const bgctx = bgScene ? bgScene.getContext('2d') : null;
  let BG_W = 480;
  let BG_H = 270;
  let bgFrame = 0;
  let bgLast = 0;
  let bgLastTheme = '';

  function resizeBgScene() {
    if (!bgScene) return;
    // Low-res internal buffer for crisp pixel art; scaled by CSS to full viewport.
    const scale = 2; // 1/2 resolution for chunky pixels
    const w = Math.max(320, Math.floor(window.innerWidth / scale));
    const h = Math.max(220, Math.floor(window.innerHeight / scale));
    if (bgScene.width !== w || bgScene.height !== h) {
      bgScene.width = w;
      bgScene.height = h;
      BG_W = w;
      BG_H = h;
      bgLastTheme = ''; // force redraw
    } else {
      BG_W = bgScene.width;
      BG_H = bgScene.height;
    }
  }
  window.addEventListener('resize', resizeBgScene);
  resizeBgScene();

  function bpx(x,y,w,h,col){ bgctx.fillStyle = col; bgctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); }
  function btxt(text,x,y,col,size){ bgctx.fillStyle=col; bgctx.font=(size||10)+'px monospace'; bgctx.textBaseline='top'; bgctx.fillText(text,Math.round(x),Math.round(y)); }

  function drawBgScene(now, force) {
    if (!bgctx) return;
    resizeBgScene();
    const theme = getTheme();
    if (!force && theme === bgLastTheme && (now - bgLast) < 90) return; // ~11fps
    bgLast = now;
    bgLastTheme = theme;
    bgFrame += 1;
    bgctx.imageSmoothingEnabled = false;
    bgctx.clearRect(0,0,BG_W,BG_H);

    const playing = !!(audioEl && !audioEl.paused);
    const bass = Math.min(1, smoothBass * 1.8);
    const pulse = Math.min(1, beatPulse);
    const t = bgFrame;

    // Base fill so margins are never empty
    const base = {
      modern: '#c9e4f6',
      retro: '#12162a',
      disco: '#ffdff1',
      cobalt: '#5ea2da',
      lime: '#bfeaff'
    }[theme] || '#c9e4f6';
    bgctx.fillStyle = base;
    bgctx.fillRect(0,0,BG_W,BG_H);

    // Draw the 480x270 scene scaled to COVER the whole viewport
    const S = Math.max(BG_W / 480, BG_H / 270);
    const ox = Math.floor((BG_W - 480*S) / 2);
    const oy = Math.floor((BG_H - 270*S) / 2);
    bgctx.save();
    bgctx.translate(ox, oy);
    bgctx.scale(S, S);

    if (theme === 'modern') drawBgSilver(t, playing, bass, pulse);
    else if (theme === 'retro') drawBgMidnight(t, playing, bass, pulse);
    else if (theme === 'disco') drawBgCandy(t, playing, bass, pulse);
    else if (theme === 'cobalt') drawBgCobalt(t, playing, bass, pulse);
    else drawBgLime(t, playing, bass, pulse);

    bgctx.restore();

    // soft vignette so the center player area stays readable
    const vg = bgctx.createRadialGradient(BG_W*0.5, BG_H*0.42, Math.min(BG_W,BG_H)*0.18, BG_W*0.5, BG_H*0.5, Math.max(BG_W,BG_H)*0.65);
    vg.addColorStop(0, 'rgba(0,0,0,0.0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.18)');
    bgctx.fillStyle = vg;
    bgctx.fillRect(0,0,BG_W,BG_H);

    // subtle dither/scanline texture
    bgctx.fillStyle = 'rgba(0,0,0,0.05)';
    for (let y=0; y<BG_H; y+=3) bgctx.fillRect(0,y,BG_W,1);
  }

  // SILVER: bright morning city / cozy desk window view
  function drawBgSilver(t, playing, bass, pulse) {
    // sky gradient bands
    for (let y=0;y<BG_H;y++){ const c = y<120 ? '#c9e4f6' : (y<180 ? '#d8eaf5' : '#e6ecef'); bpx(0,y,BG_W,1,c); }
    bpx(0,120,BG_W,40,'#d5e6ef');
    // sun
    bpx(372,38,26,26,'#ffe68a'); bpx(376,42,18,18,'#fff4b8');
    // clouds
    const c1 = ((t*0.25) % 560) - 80;
    const c2 = ((t*0.18 + 200) % 560) - 80;
    function cloud(x,y){ bpx(x,y,46,10,'#f4f9fd'); bpx(x+8,y-8,26,10,'#ffffff'); bpx(x+18,y-4,30,10,'#f4f9fd'); }
    cloud(c1,52); cloud(c2,78); cloud(c1+260,64);
    // distant buildings
    const bcol = '#b8c8d6';
    const bcol2 = '#aabccc';
    const buildings = [
      [0,120,50,100],[50,140,40,80],[90,110,55,110],[145,130,35,90],[180,100,60,120],
      [240,135,45,85],[285,115,50,105],[335,128,42,92],[377,108,58,112],[435,138,55,82]
    ];
    for (let i=0;i<buildings.length;i++){
      const b=buildings[i]; bpx(b[0],b[1],b[2],b[3], i%2?bcol2:bcol);
      bpx(b[0],b[1],b[2],3,'#ccd8e2');
      // windows
      for (let wy=b[1]+10; wy<b[1]+b[3]-8; wy+=12){
        for (let wx=b[0]+6; wx<b[0]+b[2]-6; wx+=10){
          bpx(wx,wy,5,6, ((wx+wy+i)%7===0)?'#e8f4ff':'#d7e6f2');
        }
      }
    }
    // midground park/ground
    bpx(0,210,BG_W,110,'#b7cf9a');
    bpx(0,210,BG_W,8,'#c8dcac');
    bpx(0,250,BG_W,70,'#9fbe7e');
    // path
    bpx(0,272, BG_W, 24, '#d8d0b8'); bpx(0,272,BG_W,3,'#e6dfc8');
    // trees
    function tree(x,y,scale){
      const s=scale||1;
      bpx(x+10*s,y+26*s,8*s,22*s,'#7a5a3a');
      bpx(x-2*s,y+10*s,32*s,14*s,'#5ea45a'); bpx(x+2*s,y+2*s,24*s,14*s,'#74bf6a'); bpx(x-6*s,y+16*s,12*s,10*s,'#4e944c'); bpx(x+26*s,y+16*s,12*s,10*s,'#4e944c');
    }
    tree(20,188,1); tree(90,196,0.9); tree(390,186,1.05); tree(440,200,0.85);
    // bench
    bpx(210,254,60,6,'#9a7a58'); bpx(214,260,4,14,'#7a5e42'); bpx(262,260,4,14,'#7a5e42'); bpx(208,248,64,6,'#a88864');
    // small music note sparkles when playing
    if (playing) { btxt('♪', 300, 170 - bass*10, '#7aa888', 14); btxt('♫', 330, 156 + Math.sin(t*0.08)*4, '#8ab898', 14); }
    // foreground flowers
    for(let i=0;i<14;i++){ const fx=10+i*35; const fy=296+((i%3)*6); bpx(fx,fy,3,3,(i%2)?'#f2a8c0':'#ffe07a'); bpx(fx+1,fy+3,1,6,'#6aaa58'); }
  }

  // MIDNIGHT: night village (cozy houses, moon, stars)
  function drawBgMidnight(t, playing, bass, pulse) {
    for (let y=0;y<BG_H;y++){ const c = y<90 ? '#12162a' : (y<170 ? '#171c34' : '#1a2036'); bpx(0,y,BG_W,1,c); }
    // stars
    for(let i=0;i<60;i++){ const sx=(i*53)%BG_W; const sy=(i*29)%130; const tw = ((t+i*9)%70)<6; bpx(sx,sy,2,2, tw?'#fff8c8':'#9fb4da'); if(i%7===0) bpx(sx+1,sy,1,1,'#c8d8f0'); }
    // moon
    bpx(360,28,28,28,'#ffeaa8'); bpx(368,32,24,22,'#171c34'); bpx(384,30,4,4,'#fff6c8');
    // distant hills
    bpx(0,150, BG_W, 40,'#202846'); bpx(0,140,120,30,'#202846'); bpx(100,145,100,30,'#1c2442'); bpx(260,138,140,40,'#202846'); bpx(380,148,120,30,'#1c2442');
    // ground
    bpx(0,185,BG_W,135,'#1a2430'); bpx(0,185,BG_W,5,'#243246');
    // back row houses
    function house(x,y,w,h,roof,wall,lit){
      bpx(x,y,w,h,wall);
      // roof
      for(let r=0;r<Math.floor(w/2);r++){ bpx(x+r, y-Math.floor(r/2), w-r*2, 2, roof); }
      bpx(x-4,y, w+8,4, roof);
      // windows
      for(let wy=y+10; wy<y+h-10; wy+=16){ for(let wx=x+8; wx<x+w-10; wx+=16){ const on = lit ? (((wx+wy)%5)!==0) : (((wx+wy)%7)===0); bpx(wx,wy,8,8, on?'#ffd87a':'#2a3448'); bpx(wx+3,wy,2,8, wall); bpx(wx,wy+3,8,2, wall); } }
      // door
      bpx(x+Math.floor(w/2)-6, y+h-18, 12,18,'#2a1e1a'); bpx(x+Math.floor(w/2)+2, y+h-10,2,2,'#ffcc66');
    }
    house(20,150,58,54,'#5a3a4a','#3a3a52', true);
    house(95,158,46,46,'#4a3a5a','#34344a', true);
    house(160,146,64,58,'#6a3a3a','#3e3a50', true);
    house(240,160,50,44,'#4a405a','#33364a', false);
    house(305,148,62,56,'#5a3048','#3c3852', true);
    house(385,156,54,48,'#4a3a52','#35364c', true);
    // warm window glow spill
    bgctx.fillStyle='rgba(255,210,100,0.08)';
    bgctx.fillRect(28,160,40,20); bgctx.fillRect(168,156,46,22); bgctx.fillRect(312,158,44,20);
    // trees silhouettes
    function pine(x,y){ bpx(x+10,y+30,6,16,'#2a201a'); bpx(x,y+18,26,12,'#1e3328'); bpx(x+4,y+8,18,12,'#223a2c'); bpx(x+8,y,10,10,'#264232'); }
    pine(0,170); pine(140,178); pine(224,182); pine(360,176); pine(448,172);
    // fence
    for(let fx=0; fx<BG_W; fx+=16){ bpx(fx,228,3,18,'#3a2e2a'); bpx(fx-1,226,5,3,'#3a2e2a'); }
    bpx(0,236,BG_W,2,'#3a2e2a'); bpx(0,242,BG_W,2,'#3a2e2a');
    // path
    bpx(180,246,70,74,'#3a3f52'); bpx(190,246,50,74,'#444a5e');
    // notes / fireflies
    if (playing) { btxt('♪', 70, 110-bass*8, '#ffd88a', 14); btxt('♫', 420, 100+Math.sin(t*0.08)*4, '#ffbe7a', 14); }
    for(let i=0;i<6;i++){ const fx=((i*90 + Math.sin(t*0.03+i)*20) % BG_W + BG_W) % BG_W; const fy=200 + Math.sin(t*0.05+i*2)*18; bpx(fx,fy,2,2,'#d8ff90'); }
  }

  // CANDY POP: pastel candy street / cute town
  function drawBgCandy(t, playing, bass, pulse) {
    for (let y=0;y<BG_H;y++){ const c = y<100 ? '#ffdff1' : (y<180 ? '#ffeaf6' : '#f7e6f4'); bpx(0,y,BG_W,1,c); }
    // big sparkles/stars
    for(let i=0;i<18;i++){ const sx=(i*47)%BG_W; const sy=(i*23)%110; const tw=((t+i*5)%40)<8; bpx(sx,sy,3,3, tw?'#ffffff':'#ffc8ec'); bpx(sx+1,sy-1,1,5, tw?'#fff4fb':'rgba(0,0,0,0)'); bpx(sx-1,sy+1,5,1, tw?'#fff4fb':'rgba(0,0,0,0)'); }
    // rainbow stripe clouds
    const c1 = ((t*0.22) % 560) - 80;
    function puff(x,y){ bpx(x,y,44,10,'#ffffff'); bpx(x+8,y-8,24,10,'#fff6fb'); bpx(x+18,y-4,28,10,'#ffffff'); }
    puff(c1,50); puff(c1+240,70);
    // far hills
    bpx(0,150,BG_W,40,'#f2b8d8'); bpx(0,160,160,40,'#eaa8ce'); bpx(140,154,160,50,'#f0b2d6'); bpx(300,162,200,40,'#eaa8ce');
    // ground
    bpx(0,196,BG_W,124,'#f6d5ea'); bpx(0,196,BG_W,6,'#ffdced');
    // candy shops
    function shop(x,y,w,h,body,roof,awning){
      bpx(x,y,w,h,body);
      // roof
      bpx(x-4,y-4,w+8,8,roof);
      bpx(x+2,y-14,w-4,10,roof);
      // awning stripes
      for(let i=0;i<w;i+=8){ bpx(x+i,y+h-36,8,10, ((i/8)%2===0)?awning:'#ffffff'); }
      bpx(x-2,y+h-26,w+4,4,roof);
      // window
      bpx(x+8,y+14,w-16,20,'#dff8ff'); bpx(x+Math.floor(w/2)-1,y+14,2,20,body); bpx(x+8,y+23,w-16,2,body);
      // door
      bpx(x+Math.floor(w/2)-7,y+h-24,14,24,'#ffeef8'); bpx(x+Math.floor(w/2)+3,y+h-14,2,2,'#ff9ad0');
      // sign
      bpx(x+10,y-26,w-20,10,'#fff7fb'); bpx(x+12,y-24,w-24,6,awning);
    }
    shop(18,150,70,70,'#ffd3ea','#ff8ec8','#ffb0da');
    shop(104,156,60,64,'#e7d6ff','#b08cff','#d0b8ff');
    shop(182,146,74,74,'#ffdce8','#ff8ab0','#ffb8cc');
    shop(274,154,64,66,'#d8f0ff','#7ac8ff','#aee0ff');
    shop(356,150,72,70,'#ffe8c8','#ffb06a','#ffd090');
    // lollipops / decor
    function lolli(x,y,c1,c2){ bpx(x+4,y+10,2,18,'#f0f0f0'); bpx(x,y,10,10,c1); bpx(x+2,y+2,6,6,c2); }
    lolli(90,176,'#ff8ec8','#ffffff'); lolli(260,176,'#7ad8ff','#ffffff'); lolli(440,178,'#b08cff','#ffffff');
    // ground tiles
    for(let x=0;x<BG_W;x+=24){ for(let y=236;y<BG_H;y+=16){ bpx(x,y,24,16, ((x/24+y/16)%2===0)?'#f3cfe5':'#efd0e8'); } }
    bpx(0,236,BG_W,3,'#ffdff1');
    // floating notes/hearts
    if (playing) { btxt('♪', 40, 96-bass*8, '#ff7fc0', 16); btxt('♫', 420, 86+Math.sin(t*0.08)*5, '#a07dff', 16); btxt('♥', 230, 90+Math.sin(t*0.1)*4, '#ff9ad0', 12); }
  }

  // COBALT: seaside blue pixel town (calm night/day hybrid blue)
  function drawBgCobalt(t, playing, bass, pulse) {
    for (let y=0;y<BG_H;y++){ const c = y<90 ? '#5ea2da' : (y<160 ? '#79b7e4' : '#8fc3e8'); bpx(0,y,BG_W,1,c); }
    // stars/sparkles faint
    for(let i=0;i<20;i++){ const sx=(i*59)%BG_W; const sy=(i*17)%80; const tw=((t+i*7)%60)<5; bpx(sx,sy,2,2, tw?'#ffffff':'#cfeaff'); }
    // moon
    bpx(60,36,20,20,'#eef8ff'); bpx(66,36,16,18,'#79b7e4');
    // clouds
    const c1=((t*0.16)%560)-80;
    function cloud(x,y){ bpx(x,y,40,8,'#e8f6ff'); bpx(x+8,y-6,20,8,'#f4fbff'); bpx(x+16,y-2,26,8,'#e8f6ff'); }
    cloud(c1,44); cloud(c1+220,68); cloud(c1+380,54);
    // sea
    bpx(0,170,BG_W,60,'#4f93c8'); bpx(0,190,BG_W,40,'#3f84ba');
    for(let x=0;x<BG_W;x+=16){ const wy = 176 + Math.sin((x+t*2)*0.08)*2; bpx(x,wy,10,2,'#a9d8f6'); }
    // boats
    const bx = 80 + Math.sin(t*0.02)*20; bpx(bx,182,28,6,'#f0f4f8'); bpx(bx+4,176,20,6,'#e2eaf2'); bpx(bx+12,160,2,16,'#d0d8e2'); bpx(bx+14,162,10,10,'#ffffff');
    // far shore buildings
    function bld(x,y,w,h,col){ bpx(x,y,w,h,col); bpx(x,y,w,3,'#cfe2f4'); for(let wy=y+8; wy<y+h-6; wy+=10){ for(let wx=x+4; wx<x+w-4; wx+=8){ bpx(wx,wy,4,5, ((wx+wy)%3===0)?'#ffe9a8':'#9fc4e4'); } } }
    bld(10,126,34,44,'#6d93b8'); bld(50,134,28,36,'#5f86ac'); bld(86,122,40,48,'#7298be'); bld(132,136,26,34,'#648cae');
    bld(320,124,38,46,'#6f95ba'); bld(364,132,30,38,'#5f86ac'); bld(400,120,44,50,'#739ac0'); bld(450,136,30,34,'#648cae');
    // pier/ground
    bpx(0,230,BG_W,90,'#8ea5ba'); bpx(0,230,BG_W,6,'#a8bccd');
    bpx(0,270,BG_W,50,'#7f98ae');
    // railing
    for(let x=0;x<BG_W;x+=18){ bpx(x,214,3,16,'#d6e6f2'); }
    bpx(0,214,BG_W,3,'#e4f0f8');
    // street lamps
    function lamp(x){ bpx(x,190,3,40,'#c8d8e8'); bpx(x-3,188,9,3,'#d8e8f4'); bpx(x-2,180,7,8,'#fff4b8'); bpx(x-1,182,5,4,'#fffbe0'); }
    lamp(200); lamp(280);
    // music notes
    if (playing) { btxt('♪', 170, 92-bass*8, '#eaf8ff', 14); btxt('♫', 430, 84+Math.sin(t*0.08)*4, '#ffffff', 14); }
  }

  // LIME: sunny pixel park/village
  function drawBgLime(t, playing, bass, pulse) {
    for (let y=0;y<BG_H;y++){ const c = y<100 ? '#bfeaff' : (y<170 ? '#cfeff8' : '#d8f3da'); bpx(0,y,BG_W,1,c); }
    // sun + rays
    bpx(390,30,26,26,'#ffe86a'); bpx(394,34,18,18,'#fff5a0');
    // clouds
    const c1=((t*0.2)%560)-80;
    function cloud(x,y){ bpx(x,y,42,10,'#ffffff'); bpx(x+8,y-8,22,10,'#ffffff'); bpx(x+18,y-4,26,10,'#f7fdff'); }
    cloud(c1,46); cloud(c1+260,72);
    // hills
    bpx(0,140,BG_W,60,'#97d46a'); bpx(0,150,140,60,'#86c85a'); bpx(120,146,160,60,'#9ad86c'); bpx(260,152,140,60,'#86c85a'); bpx(360,144,140,60,'#93d066');
    // village houses
    function house(x,y,w,h,wall,roof){ bpx(x,y,w,h,wall); bpx(x-4,y,w+8,5,roof); for(let r=0;r<w/2;r+=2){ bpx(x+r,y-4-r/2,w-r*2,2,roof);} bpx(x+6,y+12,10,10,'#dff8ff'); bpx(x+w-16,y+12,10,10,'#dff8ff'); bpx(x+Math.floor(w/2)-6,y+h-18,12,18,'#8a6a4a'); bpx(x+Math.floor(w/2)+2,y+h-10,2,2,'#ffd86a'); }
    house(26,148,52,46,'#fff0d8','#d86a5a');
    house(96,156,44,40,'#f6efd8','#7ab86a');
    house(350,150,54,46,'#fff4dc','#e07a60');
    house(418,158,44,40,'#f2f0d8','#6fb06a');
    // trees
    function tree(x,y){ bpx(x+10,y+28,8,20,'#7a5635'); bpx(x-2,y+12,32,14,'#58b04e'); bpx(x+2,y+2,24,14,'#74c868'); bpx(x-6,y+18,12,10,'#4a9a42'); bpx(x+26,y+18,12,10,'#4a9a42'); }
    tree(160,154); tree(220,146); tree(280,158); tree(458,150); tree(0,160);
    // foreground meadow
    bpx(0,200,BG_W,120,'#8fd060'); bpx(0,200,BG_W,6,'#a6df74');
    bpx(0,255,BG_W,65,'#7fc454');
    // path
    bpx(170,238,120,82,'#e4d39a'); bpx(180,238,100,82,'#ecdca8');
    // flowers
    for(let i=0;i<20;i++){ const fx=(i*24)%BG_W; const fy=230+((i%4)*18); const col=(i%3===0)?'#ff9ac0':(i%3===1)?'#ffe86a':'#ffffff'; bpx(fx,fy,3,3,col); bpx(fx+1,fy+3,1,6,'#62a848'); }
    // butterflies / notes
    const bx = 120 + Math.sin(t*0.05)*26; const by = 120 + Math.cos(t*0.08)*10; bpx(bx,by,2,2,'#ffb0d8'); bpx(bx-2,by-1+((t%10<5)?0:1),2,2,'#ffc8e8'); bpx(bx+2,by-1+((t%10<5)?1:0),2,2,'#ffc8e8');
    if (playing) { btxt('♪', 60, 110-bass*8, '#5f9828', 14); btxt('♫', 420, 102+Math.sin(t*0.08)*4, '#6aa82a', 14); }
  }

  const pixelScene = document.getElementById('pixelScene');
  const pctx = pixelScene ? pixelScene.getContext('2d') : null;
  const pixelSceneLabel = document.getElementById('pixelSceneLabel');
  const SCENE_W = 256;
  const SCENE_H = 112;
  let sceneFrame = 0;
  let sceneLast = 0;

  function px(x,y,w,h,col){ pctx.fillStyle = col; pctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); }
  function pnote(text,x,y,col){ pctx.fillStyle = col; pctx.font = '10px monospace'; pctx.textBaseline='top'; pctx.fillText(text, Math.round(x), Math.round(y)); }
  function sceneLabel(name){ if (pixelSceneLabel) pixelSceneLabel.textContent = name; }

  function drawPixelScene(now) {
    if (!pctx) return;
    if (now - sceneLast < 42) return; // ~24fps
    sceneLast = now;
    sceneFrame += 1;

    const theme = getTheme();
    const playing = !!(audioEl && !audioEl.paused);
    const bass = Math.min(1, smoothBass * 1.8);
    const mids = Math.min(1, smoothMids * 1.8);
    const treble = Math.min(1, smoothTreble * 1.8);
    const pulse = Math.min(1, beatPulse);
    const energy = Math.min(1, bass * 0.5 + mids * 0.3 + treble * 0.2);
    const bob = playing ? Math.sin(sceneFrame * 0.18) * (1 + energy * 2) : 0;
    const step = Math.floor(sceneFrame / 8) % 2;

    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, SCENE_W, SCENE_H);

    if (theme === 'modern') {
      sceneLabel('SILVER DESK');
      // sky/window
      px(0,0,SCENE_W,SCENE_H,'#cfd8e3');
      px(0,0,SCENE_W,72,'#b8d7f2');
      const sunY = 20 - pulse * 2;
      px(196,sunY,14,14,'#ffe68a'); px(198,sunY+2,10,10,'#fff6bf');
      const cloudX = ((sceneFrame * 0.2) % 300) - 40;
      px(cloudX,18,26,6,'#eef6ff'); px(cloudX+6,14,14,6,'#eef6ff');
      px(cloudX+120,28,22,5,'#eef6ff'); px(cloudX+126,24,10,5,'#eef6ff');
      // window frame
      px(150,8,90,58,'#9aa8b6'); px(153,11,84,52,'#cfe6fb');
      px(193,11,3,52,'#9aa8b6'); px(153,35,84,3,'#9aa8b6');
      // wall + desk
      px(0,62,SCENE_W,20,'#d9dde3');
      px(0,80,SCENE_W,32,'#c7b08a'); px(0,80,SCENE_W,4,'#d8c39d');
      px(20,100,10,12,'#8a775d'); px(226,100,10,12,'#8a775d');
      // plant
      px(24,56,6,24,'#7a5a3a');
      px(18,44,18,6,'#4aa05a'); px(14,50,10,6,'#3b8a4c'); px(30,50,10,6,'#3b8a4c'); px(22,38,10,8,'#5fbe70');
      px(12,66,30,6,'#8f98a3'); px(16,72,22,8,'#7b848f');
      // speaker
      px(214,58,24,22,'#aeb7c2'); px(216,60,20,18,'#8f99a5'); px(221,64,10,10,'#5f6975'); px(224,67,4,4,'#3e4650');
      // character
      const cx = 118; const cy = 62 + bob * 0.5;
      px(cx+4,cy+18,4,10,'#556070'); px(cx+12,cy+18,4,10,'#4a5565');
      px(cx+2,cy+28,6,2,'#2f343a'); px(cx+12,cy+28,6,2,'#2f343a');
      px(cx+2,cy+8,16,12,'#7fd6a0');
      px(cx+4,cy-2,12,10,'#f2c9a0');
      px(cx+3,cy-4,14,4,'#5a3e2a'); px(cx+2,cy-2,3,5,'#5a3e2a'); px(cx+15,cy-2,2,4,'#5a3e2a');
      px(cx+7,cy+2,2,2,'#2a2a2a'); px(cx+12,cy+2,2,2,'#2a2a2a');
      // headphones
      px(cx+2,cy-2,2,8,'#707a86'); px(cx+16,cy-2,2,8,'#707a86'); px(cx+4,cy-6,12,2,'#707a86');
      px(cx+1,cy+1,3,5,'#8a949f'); px(cx+16,cy+1,3,5,'#8a949f');
      px(cx-1,cy+10+(step?1:0),3,6,'#7fd6a0'); px(cx+18,cy+10+(step?0:1),3,6,'#7fd6a0');
      px(cx+26,cy+24,8,12,'#dfe5ec'); px(cx+27,cy+25,6,4,'#8fd8a8');
      if (playing) { pnote('?',132,48 - bass*4,'#5a8a6a'); if ((sceneFrame%40)<28) pnote('?',144,40 + mids*3,'#6aa07a'); }

    } else if (theme === 'retro') {
      sceneLabel('MIDNIGHT ROOM');
      px(0,0,SCENE_W,SCENE_H,'#141824');
      for (let i=0;i<18;i++){ const sx=(i*37)%150; const sy=(i*19)%50; const blink=((sceneFrame+i*7)%50)<4 ? '#fff7c8':'#8fa3c8'; px(sx,sy,1,1,blink); }
      px(118,10,12,12,'#ffe9a8'); px(122,12,10,10,'#141824');
      // window skyline
      px(8,10,110,54,'#2a3142'); px(10,12,106,50,'#0f1522');
      for (let b=0;b<8;b++){
        const bw=10+(b%3)*4; const bh=14+((b*5)%22); const bx=12+b*13; const by=62-bh;
        px(bx,by,bw,bh,'#1d2638');
        for (let wy=by+2; wy<60; wy+=4){ for (let wx=bx+2; wx<bx+bw-2; wx+=4){ const on = (((wx*13 + wy*7 + b*3) % 10) > 4); if (on) px(wx,wy,2,2, ((wx+wy+b)%5===0)?'#7fd4ff':'#ffcf7a'); } }
      }
      px(8,10,110,2,'#596274'); px(8,62,110,2,'#596274'); px(8,10,2,54,'#596274'); px(116,10,2,54,'#596274'); px(61,10,2,52,'#596274');
      px(0,64,SCENE_W,16,'#1a2030'); px(0,80,SCENE_W,32,'#2a2230'); px(0,80,SCENE_W,3,'#3a3042');
      // poster
      px(176,16,54,34,'#3a2a5a'); px(178,18,50,30,'#6a3a9a'); px(186,24,10,16,'#ffb04a'); px(200,28,18,2,'#ffd8a0'); px(200,34,14,2,'#ffd8a0');
      // shelf + lava lamp
      px(138,72,108,8,'#4a3a2f'); px(138,72,108,2,'#6a5545');
      px(154,48,10,24,'#5a4a6a'); px(152,68,14,4,'#6a5a7a');
      const blobY = 56 + Math.sin(sceneFrame*0.08)*4;
      px(156,blobY,6,5,'#ff8a4a'); px(157,blobY-5+(bass*3),4,4,'#ffb06a');
      // cat
      const catY = 86 + (playing ? Math.sin(sceneFrame*0.2)*1 : 0);
      px(200,catY,18,10,'#2a2a32'); px(216,catY-4,8,8,'#2a2a32'); px(216,catY-6,2,2,'#2a2a32'); px(221,catY-6,2,2,'#2a2a32');
      px(218,catY-2,1,1,'#9fd4ff'); px(221,catY-2,1,1,'#9fd4ff');
      const tailWag = Math.sin(sceneFrame*0.15)*(2+mids*2);
      px(196,catY+2+tailWag,4,2,'#2a2a32'); px(193,catY+1+tailWag,3,2,'#2a2a32');
      // character
      const cx=58, cy=76+bob*0.4;
      px(cx+2,cy+16,20,6,'#3a3a5a'); px(cx+4,cy+10,4,8,'#2a2a3a'); px(cx+14,cy+10,4,8,'#2a2a3a');
      px(cx+3,cy+2,16,10,'#6a6ad8'); px(cx+6,cy-8,10,10,'#e8c4a0');
      px(cx+5,cy-10,12,4,'#2a2030'); px(cx+4,cy-8,2,5,'#2a2030'); px(cx+16,cy-8,2,4,'#2a2030');
      px(cx+8,cy-4,2,2,'#2a2a2a'); px(cx+13,cy-4,2,2,'#2a2a2a');
      px(cx+3,cy-8,2,8,'#8a8aa8'); px(cx+17,cy-8,2,8,'#8a8aa8'); px(cx+5,cy-12,12,2,'#8a8aa8');
      px(cx+2,cy-5,3,5,'#b0b0d0'); px(cx+17,cy-5,3,5,'#b0b0d0');
      if (playing) { pnote('?',92,50-bass*5,'#ffb06a'); pnote('?',104,42+Math.sin(sceneFrame*0.1)*3,'#7fd4ff'); }

    } else if (theme === 'disco') {
      sceneLabel('CANDY ARCADE');
      px(0,0,SCENE_W,SCENE_H,'#1a1030'); px(0,0,SCENE_W,60,'#2a1850');
      // lights
      const colors=['#ff7ad8','#7df0ff','#ffe36a','#a67dff','#7fffb0','#ff9ad8'];
      for (let i=0;i<6;i++){
        const lx = 20+i*42; const ly = 8 + (i%2)*6;
        const a = 0.25 + 0.25*Math.sin(sceneFrame*0.06+i) + pulse*0.3;
        pctx.fillStyle = colors[i]; pctx.globalAlpha = Math.min(1, Math.max(0.1,a));
        pctx.beginPath(); pctx.moveTo(lx,ly); pctx.lineTo(lx-18,70); pctx.lineTo(lx+18,70); pctx.closePath(); pctx.fill();
        pctx.globalAlpha = 1;
        px(lx-2,ly-2,4,4,colors[i]);
      }
      // floor
      for (let x=0;x<SCENE_W;x+=16){ for (let y=76;y<SCENE_H;y+=12){ const alt=((x/16)+(y/12))%2===0; px(x,y,16,12, alt?'#3a2060':'#2a1848'); if (playing && ((x+y+Math.floor(sceneFrame/6)*4)%32===0)) { pctx.fillStyle = (x%32===0)?'#ff7ad8':'#7df0ff'; pctx.globalAlpha = 0.18 + energy*0.25; pctx.fillRect(x+1,y+1,14,10); pctx.globalAlpha = 1; } } }
      // arcade cabinet
      px(16,34,28,42,'#ff6fcf'); px(18,36,24,14,'#1a1030'); px(20,38,20,10,'#6a40ff'); px(22,40,4,4,'#7df0ff'); px(30,42,6,2,'#ffe36a'); px(20,54,8,4,'#ffd0f0'); px(22,60,4,4,'#ffe36a'); px(14,76,32,4,'#d050b0');
      // speaker
      px(214,40,26,36,'#5a3a8a'); px(218,44,18,10,'#2a1848'); px(218,58,18,14,'#2a1848'); px(223,46,8,6,'#ff7ad8'); px(222,61,10,8,'#7df0ff');
      const bump = bass * 2; pctx.fillStyle = 'rgba(127,240,255,' + (0.15 + bass*0.2) + ')'; pctx.fillRect(222-bump/2,60-bump/2,10+bump,10+bump);
      // dancing character
      const cx=126; const cy=50 + (playing ? (Math.abs(Math.sin(sceneFrame*0.2))*-4*energy - pulse*2) : 0); const lean = playing ? Math.sin(sceneFrame*0.2)*2 : 0;
      pctx.fillStyle='rgba(0,0,0,0.25)'; pctx.fillRect(cx-2+lean,96,24,3);
      const leg = playing && step ? 2 : -2;
      px(cx+4+lean-leg,cy+20,4,10,'#5a5ad8'); px(cx+12+lean+leg,cy+20,4,10,'#4a4ac8');
      px(cx+2+lean-leg,cy+30,6,2,'#ffffff'); px(cx+12+lean+leg,cy+30,6,2,'#ffffff');
      px(cx+2+lean,cy+8,16,12,'#ff8ad8');
      const armY = playing ? (-2 - treble*4) : 2;
      px(cx-3+lean,cy+8+armY,4,3,'#ff8ad8'); px(cx-5+lean,cy+6+armY,3,3,'#f2c9a0');
      px(cx+19+lean,cy+8+armY,4,3,'#ff8ad8'); px(cx+22+lean,cy+6+armY,3,3,'#f2c9a0');
      px(cx+4+lean,cy-2,12,10,'#f2c9a0'); px(cx+3+lean,cy-4,14,4,'#3a2050'); px(cx+2+lean,cy-2,2,6,'#3a2050'); px(cx+16+lean,cy-2,2,6,'#3a2050');
      px(cx+7+lean,cy+2,2,2,'#2a2a2a'); px(cx+12+lean,cy+2,2,2,'#2a2a2a'); px(cx+8+lean,cy+6,5,1,'#c06080');
      px(cx+2+lean,cy-2,2,8,'#7df0ff'); px(cx+16+lean,cy-2,2,8,'#7df0ff'); px(cx+4+lean,cy-6,12,2,'#7df0ff');
      px(cx+1+lean,cy+1,3,5,'#b0f8ff'); px(cx+16+lean,cy+1,3,5,'#b0f8ff');
      if (playing) { pnote('?',90,30-bass*6,'#ff7ad8'); pnote('?',160,26+Math.sin(sceneFrame*0.12)*4,'#7df0ff'); }

    } else if (theme === 'cobalt') {
      sceneLabel('COBALT SKY');
      px(0,0,SCENE_W,SCENE_H,'#6aaee6'); px(0,0,SCENE_W,30,'#4a96d8');
      const cx1=((sceneFrame*0.15)%320)-60; const cx2=((sceneFrame*0.1+120)%320)-60;
      px(cx1,16,34,6,'#eaf6ff'); px(cx1+8,12,18,6,'#f4fbff'); px(cx2,28,28,5,'#e2f2ff'); px(cx2+6,24,14,5,'#eef8ff');
      for (let i=0;i<10;i++){ const bw=18+(i%3)*8; const bh=20+((i*7)%28); const bx=i*26-4; px(bx,72-bh,bw,bh,'#5a86b0'); px(bx,72-bh,bw,2,'#7aa6cc'); }
      px(0,72,SCENE_W,40,'#8a9aaa'); px(0,72,SCENE_W,4,'#a4b2c0'); px(0,92,SCENE_W,2,'#7a8a9a');
      for (let x=0;x<SCENE_W;x+=14){ px(x,60,2,14,'#b8c8d8'); } px(0,60,SCENE_W,2,'#c8d6e4');
      px(210,28,2,32,'#c8d6e4'); px(206,28,10,2,'#c8d6e4'); px(210,22,2,6,'#c8d6e4'); px(209,20,4,3,'#ff6a6a');
      // boombox
      px(30,78,34,18,'#6a7f96'); px(32,80,30,8,'#3a5068'); px(36,90,6,4,'#9ab0c8'); px(52,90,6,4,'#9ab0c8'); px(45,82,4,4,'#7fd4ff');
      const sp = bass*2; pctx.fillStyle='rgba(127,212,255,'+(0.15+bass*0.25)+')'; pctx.fillRect(35-sp/2,81-sp/2,6+sp,6+sp);
      // character on bench
      const cx=132, cy=68+bob*0.4;
      px(cx+2,cy+20,20,6,'#6a7f96'); px(cx+2,cy+26,3,8,'#566a80'); px(cx+19,cy+26,3,8,'#566a80');
      px(cx+5,cy+12,4,10,'#3a4a60'); px(cx+13,cy+12,4,10,'#3a4a60'); px(cx+3,cy+28,7,2,'#2a3442'); px(cx+13,cy+28,7,2,'#2a3442');
      px(cx+4,cy+2,14,12,'#4aa0e8'); px(cx+6,cy-8,10,10,'#f2c9a0');
      px(cx+5,cy-10,12,4,'#6a4a30'); px(cx+4,cy-8,2,5,'#6a4a30'); px(cx+16,cy-8,2,4,'#6a4a30');
      px(cx+8,cy-4,2,2,'#2a2a2a'); px(cx+13,cy-4,2,2,'#2a2a2a');
      px(cx+3,cy-8,2,8,'#c8d8e8'); px(cx+17,cy-8,2,8,'#c8d8e8'); px(cx+5,cy-12,12,2,'#c8d8e8');
      px(cx+2,cy-5,3,5,'#e4f0fb'); px(cx+17,cy-5,3,5,'#e4f0fb');
      if (playing) { pnote('?',100,48-bass*5,'#d8f4ff'); pnote('?',170,40+Math.sin(sceneFrame*0.1)*3,'#ffffff'); }

    } else {
      sceneLabel('LIME PARK');
      px(0,0,SCENE_W,SCENE_H,'#bfeaff'); px(0,0,SCENE_W,36,'#9ad8ff');
      px(210,10,16,16,'#ffe86a'); px(212,12,12,12,'#fff6a8');
      const cx1=((sceneFrame*0.18)%320)-60;
      px(cx1,14,30,6,'#ffffff'); px(cx1+8,10,14,6,'#ffffff'); px(cx1+150,24,26,5,'#ffffff'); px(cx1+156,20,12,5,'#ffffff');
      px(0,44,SCENE_W,28,'#8fd06a');
      for (let x=0;x<SCENE_W;x+=20){ px(x,40,20,10,'#7fc85a'); }
      px(0,70,SCENE_W,42,'#8ac85a'); px(0,70,SCENE_W,4,'#a4dc70'); px(0,92,SCENE_W,10,'#d8c78a'); px(0,92,SCENE_W,2,'#eadb9a');
      // trees
      function tree(x,y){ px(x+8,y+18,6,16,'#7a5635'); px(x,y+6,22,10,'#4fa84a'); px(x+3,y,16,10,'#66c060'); px(x-2,y+10,8,8,'#3e9640'); px(x+16,y+10,8,8,'#3e9640'); }
      tree(10,36); tree(60,42); tree(190,34);
      for (let i=0;i<8;i++){ const fx=20+i*30; const fy=84+(i%2)*6; px(fx,fy,2,2,(i%2)?'#ff8ac0':'#ffe86a'); px(fx,fy+2,1,4,'#5aaa40'); }
      // character
      const cx=124; const cy=66 + (playing ? (Math.abs(Math.sin(sceneFrame*0.22))*-5*energy) : 0); const step2 = playing ? Math.sin(sceneFrame*0.22)*3 : 0;
      pctx.fillStyle='rgba(0,0,0,0.18)'; pctx.fillRect(cx-1,100,22,3);
      px(cx+4+step2,cy+20,4,10,'#5a78c8'); px(cx+12-step2,cy+20,4,10,'#4a68b8');
      px(cx+2+step2,cy+30,6,2,'#f0f0f0'); px(cx+12-step2,cy+30,6,2,'#f0f0f0');
      px(cx+2,cy+8,16,12,'#c8f05a');
      const arm = playing ? Math.sin(sceneFrame*0.22)*2 : 0;
      px(cx-2,cy+9-arm,4,3,'#c8f05a'); px(cx+18,cy+9+arm,4,3,'#c8f05a');
      px(cx+4,cy-2,12,10,'#f2c9a0'); px(cx+3,cy-4,14,4,'#7a5235'); px(cx+2,cy-2,2,5,'#7a5235'); px(cx+16,cy-2,2,4,'#7a5235');
      px(cx+7,cy+2,2,2,'#2a2a2a'); px(cx+12,cy+2,2,2,'#2a2a2a'); px(cx+9,cy+6,3,1,'#c07060');
      px(cx+2,cy-2,2,8,'#8ad84a'); px(cx+16,cy-2,2,8,'#8ad84a'); px(cx+4,cy-6,12,2,'#8ad84a');
      px(cx+1,cy+1,3,5,'#d8ff90'); px(cx+16,cy+1,3,5,'#d8ff90');
      if (playing) { pnote('?',94,42-bass*6,'#4f8a20'); pnote('?',154,36+Math.sin(sceneFrame*0.1)*4,'#6aa82a'); }
      // butterfly
      const bx = 170 + Math.sin(sceneFrame*0.05)*18; const by = 50 + Math.cos(sceneFrame*0.08)*8;
      px(bx,by,2,2,'#ffb0d8'); px(bx-2,by-1+((sceneFrame%10<5)?0:1),2,2,'#ffc8e8'); px(bx+2,by-1+((sceneFrame%10<5)?1:0),2,2,'#ffc8e8');
    }

    // scanlines
    pctx.fillStyle = 'rgba(0,0,0,0.10)';
    for (let y=0; y<SCENE_H; y+=2) pctx.fillRect(0,y,SCENE_W,1);
  }

  // --- 3D visualizer mode (perspective depth + audio-reactive shapes) ---
  let zCam = 0;
  let camYaw = 0;
  let camYawManual = 0;
  let zStars = [];
  function ensureZStars() {
    if (zStars.length) return;
    for (let i = 0; i < 160; i++) {
      zStars.push({
        x: (Math.random() - 0.5) * 2.4,
        y: (Math.random() - 0.5) * 1.8,
        z: Math.random() * 1.6 + 0.1
      });
    }
  }

  function rotateY3D(x, y, z, yaw) {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return { x: x * c - z * s, y, z: x * s + z * c };
  }

  function project3D(x, y, z, w, h, fov) {
    const zz = Math.max(0.08, z);
    const scale = fov / (fov + zz);
    return { x: w * 0.5 + x * scale * w * 0.45, y: h * 0.56 + y * scale * w * 0.45, s: scale };
  }

  function draw3D() {
    const w = canvas.width;
    const h = canvas.height;
    const t = performance.now() / 1000;
    ensureZStars();

    const terrainDrive = getSourceValue(map3dTerrainEl ? map3dTerrainEl.value : 'bass');
    const ringDrive = getSourceValue(map3dRingEl ? map3dRingEl.value : 'mids');
    const speedDrive = getSourceValue(map3dSpeedEl ? map3dSpeedEl.value : 'beat');
    const glowDrive = getSourceValue(map3dGlowEl ? map3dGlowEl.value : 'bass');
    const sensitivity = parseFloat(sensitivityEl.value);

    const barCol = hexToRgb(barColorEl ? barColorEl.value : '#7ef2a6');
    const radCol = hexToRgb(radialColorEl ? radialColorEl.value : '#7ef2a6');
    const tunCol = hexToRgb(tunnelColorEl ? tunnelColorEl.value : '#7ef2a6');
    const parCol = hexToRgb(particleColorEl ? particleColorEl.value : '#7ef2a6');

    const showTerrain = !fx3dTerrainEl || fx3dTerrainEl.checked;
    const showRings = !fx3dRingsEl || fx3dRingsEl.checked;
    const showBalls = !fx3dOrbsEl || fx3dOrbsEl.checked;
    const showGlow = !fx3dGlowEl || fx3dGlowEl.checked;
    const showSun = !fx3dSunEl || fx3dSunEl.checked;
    const showCity = !fx3dCityEl || fx3dCityEl.checked;
    const showRoad = !fx3dRoadEl || fx3dRoadEl.checked;
    const showOrb = !fx3dOrbEl || fx3dOrbEl.checked;

    zCam += 0.004 + speedDrive * 0.012 + beatPulse * 0.004;
    // camera rotation (manual + optional auto spin + optional full 360 orbit)
    const rotControl = map3dRotateEl ? parseFloat(map3dRotateEl.value) : 0.25;
    const autoSpin = !!(map3dAutoSpinEl && map3dAutoSpinEl.checked);
    const autoRotate360 = !!(map3dAutoRotate360El && map3dAutoRotate360El.checked);
    const targetYaw = rotControl * 1.2;
    camYawManual += (targetYaw - camYawManual) * 0.08;
    if (autoRotate360) {
      const spinDir = rotControl < 0 ? -1 : 1;
      const spinSpeed = 0.15 + Math.abs(rotControl) * 0.75; // radians/sec
      camYaw = (t * spinSpeed * spinDir) + camYawManual * 0.3;
    } else if (autoSpin) {
      // gentle oscillation (only when explicitly enabled)
      camYaw = camYawManual + Math.sin(t * 0.25) * (0.25 + Math.abs(rotControl) * 0.8);
    } else {
      // no auto-rotation: hold the manual angle
      camYaw = camYawManual;
    }
    const yaw = camYaw;
    const P = (x, y, z, fov) => {
      const r = rotateY3D(x, y - 0.02, z - 0.75, yaw);
      return project3D(r.x, r.y, r.z + 0.75, w, h, fov);
    };

    // deeper clear for 3D trails
    const bg = getThemeBg();
    ctx.fillStyle = `rgba(${bg[0]}, ${bg[1]}, ${bg[2]}, 0.30)`;
    ctx.fillRect(0, 0, w, h);

    // horizon glow
    if (showGlow) {
      const glow = ctx.createRadialGradient(w*0.5, h*0.58, 10, w*0.5, h*0.58, Math.max(w,h)*0.48);
      glow.addColorStop(0, `rgba(${radCol.r},${radCol.g},${radCol.b},${0.16 + Math.min(0.8, glowDrive)*0.30})`);
      glow.addColorStop(0.45, `rgba(${tunCol.r},${tunCol.g},${tunCol.b},${0.06 + Math.min(0.8, glowDrive)*0.10})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0,0,w,h);
    }

    // Synthwave sun + horizon (new 3D effect)
    if (showSun) {
      const sunX = w * 0.5;
      const sunY = h * 0.36;
      const sunR = Math.min(w, h) * (0.13 + Math.min(0.6, glowDrive) * 0.05 + beatPulse * 0.01);
      const sunG = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
      sunG.addColorStop(0, `rgba(255, 220, 120, ${0.75 + Math.min(0.3, ringDrive)*0.2})`);
      sunG.addColorStop(0.55, `rgba(${radCol.r},${radCol.g},${radCol.b},0.85)`);
      sunG.addColorStop(1, `rgba(${tunCol.r},${tunCol.g},${tunCol.b},0.15)`);
      ctx.save();
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = sunG;
      ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);
      // sun stripes
      for (let i = 0; i < 9; i++) {
        const yy = sunY + i * (sunR * 0.18) - sunR * 0.1;
        const stripeH = 2 + i * 0.7;
        ctx.fillStyle = `rgba(${bg[0]},${bg[1]},${bg[2]},${0.25 + i*0.03})`;
        ctx.fillRect(sunX - sunR, yy, sunR * 2, stripeH);
      }
      ctx.restore();
      // sun outline
      ctx.strokeStyle = `rgba(${radCol.r},${radCol.g},${radCol.b},0.5)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.stroke();

      // horizon line
      const hy = h * 0.56;
      ctx.strokeStyle = `rgba(${tunCol.r},${tunCol.g},${tunCol.b},${0.35 + Math.min(0.6, glowDrive)*0.3})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, hy);
      ctx.lineTo(w, hy);
      ctx.stroke();
    }

    // 3D Road Grid (synthwave-style moving grid)
    if (showRoad) {
      const hy2 = h * 0.56;
      // vertical perspective lines
      for (let i = -10; i <= 10; i++) {
        const xBottom = w * 0.5 + i * (w * 0.07);
        ctx.strokeStyle = `rgba(${tunCol.r},${tunCol.g},${tunCol.b},${0.12 + Math.min(0.6, glowDrive)*0.12})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + i * (w * 0.01), hy2);
        ctx.lineTo(xBottom, h);
        ctx.stroke();
      }
      // horizontal moving lines
      const speed = 0.02 + speedDrive * 0.08;
      const offset = (t * speed * 40) % 1;
      for (let i = 0; i < 18; i++) {
        const p = (i + offset) / 18;
        const persp = p * p;
        const y = hy2 + persp * (h - hy2);
        const alpha = 0.05 + persp * (0.18 + Math.min(0.6, ringDrive)*0.15);
        ctx.strokeStyle = `rgba(${radCol.r},${radCol.g},${radCol.b},${alpha})`;
        ctx.lineWidth = 1 + persp * 1.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    }

    // 3D Pulse Orb (audio-reactive sphere/halo)
    if (showOrb) {
      const cxOrb = w * 0.5;
      const cyOrb = h * 0.46;
      const baseR = Math.min(w, h) * (0.07 + Math.min(0.8, ringDrive) * 0.05);
      // halo
      const halo = ctx.createRadialGradient(cxOrb, cyOrb, baseR*0.2, cxOrb, cyOrb, baseR*2.6);
      halo.addColorStop(0, `rgba(${parCol.r},${parCol.g},${parCol.b},${0.18 + Math.min(0.6, glowDrive)*0.2})`);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(cxOrb-baseR*3, cyOrb-baseR*3, baseR*6, baseR*6);

      // orb rings
      for (let ring = 0; ring < 5; ring++) {
        const rr = baseR * (0.55 + ring*0.22) + Math.sin(t*2 + ring)*2;
        ctx.strokeStyle = `rgba(${tunCol.r},${tunCol.g},${tunCol.b},${0.18 - ring*0.02 + ringDrive*0.15})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(cxOrb, cyOrb, rr*1.4, rr*0.55, 0, 0, Math.PI*2);
        ctx.stroke();
      }
      // reactive dots around orb
      const dots = 64;
      for (let i = 0; i < dots; i++) {
        const a = (i / dots) * Math.PI * 2 + t * 0.4;
        const idx = Math.floor((i / dots) * (freqArray.length * 0.6));
        const v = (freqArray[idx] || 0) / 255;
        const rr = baseR * (0.9 + v * (0.8 + terrainDrive * 0.8));
        const x = cxOrb + Math.cos(a) * rr * 1.5;
        const y = cyOrb + Math.sin(a) * rr * 0.65;
        ctx.fillStyle = `rgba(${barCol.r},${barCol.g},${barCol.b},${0.2 + v*0.7})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.2 + v*2.2, 0, Math.PI*2);
        ctx.fill();
      }
    }

    // 3D City / frequency skyline bars (new 3D effect)
    if (showCity) {
      const bins = 24;
      const maxH = 0.28 + Math.min(1.2, terrainDrive) * 0.25;
      const baseY = 0.34;
      const zBack = 0.28;
      const zFront = 0.95;
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < bins; i++) {
          const idx = Math.floor((i / bins) * (freqArray.length * 0.55));
          const v = (freqArray[idx] || 0) / 255;
          const hgt = (0.02 + v * maxH) * (0.75 + sensitivity * 0.25);
          const xOuter = side * (0.28 + (i / bins) * 0.95);
          const xInner = side * (0.22 + (i / bins) * 0.85);
          const z0 = zBack + (i / bins) * (zFront - zBack);
          const z1 = z0 + 0.035;
          const y0 = baseY;
          const y1 = baseY - hgt;
          // front face quad
          const p1 = P(xInner, y0, z0, w, h, 0.95);
          const p2 = P(xOuter, y0, z0, w, h, 0.95);
          const p3 = P(xOuter, y1, z0, w, h, 0.95);
          const p4 = P(xInner, y1, z0, w, h, 0.95);
          // top face
          const p5 = P(xInner, y1, z1, w, h, 0.95);
          const p6 = P(xOuter, y1, z1, w, h, 0.95);
          const alpha = 0.10 + v * 0.55;
          ctx.fillStyle = `rgba(${barCol.r},${barCol.g},${barCol.b},${alpha * 0.25})`;
          ctx.strokeStyle = `rgba(${tunCol.r},${tunCol.g},${tunCol.b},${0.12 + v * 0.55})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p1.x,p1.y); ctx.lineTo(p2.x,p2.y); ctx.lineTo(p3.x,p3.y); ctx.lineTo(p4.x,p4.y); ctx.closePath();
          ctx.fill(); ctx.stroke();
          // top
          ctx.fillStyle = `rgba(${radCol.r},${radCol.g},${radCol.b},${alpha * 0.18})`;
          ctx.beginPath();
          ctx.moveTo(p4.x,p4.y); ctx.lineTo(p3.x,p3.y); ctx.lineTo(p6.x,p6.y); ctx.lineTo(p5.x,p5.y); ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
      }

      // center mirrored equalizer bars (like a 3D music visualizer)
      const centerBins = 32;
      for (let i = 0; i < centerBins; i++) {
        const tNorm = i / (centerBins - 1);
        const x = -0.55 + tNorm * 1.1;
        const idx = Math.floor(tNorm * (freqArray.length * 0.7));
        const v = (freqArray[idx] || 0) / 255;
        const hgt = (0.03 + v * (0.22 + Math.min(1.5, terrainDrive) * 0.25)) * (0.7 + sensitivity * 0.3);
        const z0 = 0.42;
        const z1 = 0.50;
        const bw = 0.012;
        const yBase = 0.10;
        const yTop = yBase - hgt;
        const a = 0.10 + v * 0.7;
        // front face
        const p1 = P(x-bw, yBase, z0, w, h, 1.0);
        const p2 = P(x+bw, yBase, z0, w, h, 1.0);
        const p3 = P(x+bw, yTop, z0, w, h, 1.0);
        const p4 = P(x-bw, yTop, z0, w, h, 1.0);
        const p5 = P(x-bw, yTop, z1, w, h, 1.0);
        const p6 = P(x+bw, yTop, z1, w, h, 1.0);
        ctx.fillStyle = `rgba(${parCol.r},${parCol.g},${parCol.b},${a*0.22})`;
        ctx.strokeStyle = `rgba(${radCol.r},${radCol.g},${radCol.b},${0.15 + v*0.65})`;
        ctx.beginPath();
        ctx.moveTo(p1.x,p1.y); ctx.lineTo(p2.x,p2.y); ctx.lineTo(p3.x,p3.y); ctx.lineTo(p4.x,p4.y); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = `rgba(${barCol.r},${barCol.g},${barCol.b},${a*0.18})`;
        ctx.beginPath();
        ctx.moveTo(p4.x,p4.y); ctx.lineTo(p3.x,p3.y); ctx.lineTo(p6.x,p6.y); ctx.lineTo(p5.x,p5.y); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    }

    // starfield / depth particles
    for (let i = 0; i < zStars.length; i++) {
      const st = zStars[i];
      st.z -= 0.004 + speedDrive * 0.015;
      if (st.z <= 0.08) { st.z = 1.6; st.x = (Math.random()-0.5)*2.4; st.y = (Math.random()-0.5)*1.8; }
      const p = P(st.x, st.y, st.z, w, h, 0.85);
      const alpha = Math.max(0, (1 - st.z / 1.6)) * (0.20 + Math.min(1, ringDrive) * 0.55);
      const size = Math.max(0.5, (1 - st.z / 1.6) * (1.2 + Math.min(1, glowDrive) * 2.8));
      ctx.fillStyle = `rgba(${parCol.r},${parCol.g},${parCol.b},${alpha})`;
      ctx.fillRect(p.x, p.y, size, size);
    }

    // perspective floor terrain (frequency-driven wave)
    if (showTerrain) {
    const cols = 44;
    const rows = 24;
    const fov = 0.9;
    const spacingX = 2.4 / cols;
    const depthStep = 1.7 / rows;
    for (let r = 0; r < rows - 1; r++) {
      const z0 = 0.12 + r * depthStep;
      const z1 = 0.12 + (r + 1) * depthStep;
      const fade = 1 - r / rows;
      ctx.strokeStyle = `rgba(${barCol.r},${barCol.g},${barCol.b},${0.04 + fade * (0.18 + Math.min(1.2, terrainDrive) * 0.25)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const x = -1.2 + c * spacingX;
        const freqIndex = Math.floor((c / cols) * (freqArray.length * 0.65));
        const freqVal = (freqArray[freqIndex] || 0) / 255;
        const wave = Math.sin(c * 0.35 + t * 2.0 + z0 * 4 - zCam * 6) * 0.05;
        const audioH = (freqVal * (0.16 + Math.min(1.5, terrainDrive) * 0.50)) + wave;
        const y = 0.34 - audioH * (0.7 + fade * 0.6);
        const p = P(x, y, z0, w, h, fov);
        if (c === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();

      if (r % 3 === 0) {
        for (let c = 0; c <= cols; c += 4) {
          const x = -1.2 + c * spacingX;
          const freqIndex = Math.floor((c / cols) * (freqArray.length * 0.65));
          const freqVal = (freqArray[freqIndex] || 0) / 255;
          const wave0 = Math.sin(c * 0.35 + t * 2.0 + z0 * 4 - zCam * 6) * 0.05;
          const wave1 = Math.sin(c * 0.35 + t * 2.0 + z1 * 4 - zCam * 6) * 0.05;
          const y0 = 0.34 - ((freqVal * (0.16 + Math.min(1.5, terrainDrive) * 0.50)) + wave0) * (0.7 + fade * 0.6);
          const y1 = 0.34 - ((freqVal * (0.12 + Math.min(1.5, terrainDrive) * 0.38)) + wave1) * (0.7 + (1 - (r+1)/rows) * 0.6);
          const p0 = P(x, y0, z0, w, h, fov);
          const p1 = P(x, y1, z1, w, h, fov);
          ctx.strokeStyle = `rgba(${tunCol.r},${tunCol.g},${tunCol.b},${0.03 + fade * 0.09})`;
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        }
      }
    }

    // ceiling mirror lines
    ctx.save();
    ctx.globalAlpha = 0.35;
    for (let r = 0; r < rows - 1; r += 2) {
      const z0 = 0.12 + r * depthStep;
      const fade = 1 - r / rows;
      ctx.strokeStyle = `rgba(${radCol.r},${radCol.g},${radCol.b},${0.02 + fade * (0.08 + Math.min(1, ringDrive) * 0.14)})`;
      ctx.beginPath();
      for (let c = 0; c <= cols; c++) {
        const x = -1.2 + c * spacingX;
        const freqIndex = Math.floor((c / cols) * (freqArray.length * 0.5));
        const freqVal = (freqArray[freqIndex] || 0) / 255;
        const y = -0.44 + (freqVal * 0.08) + Math.sin(c*0.25 + t*1.8 + z0*3) * 0.02;
        const p = P(x, y, z0, w, h, fov);
        if (c === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    ctx.restore();
    }

    // central 3D audio rings
    if (showRings) {
    const ringCount = 6;
    for (let i = 0; i < ringCount; i++) {
      const z = 0.22 + ((i / ringCount + (zCam * 0.22)) % 1) * 1.45;
      const fade = 1 - (z - 0.22) / 1.45;
      const baseR = 0.10 + i * 0.01;
      const wobble = Math.min(1.2, ringDrive) * 0.14;
      ctx.strokeStyle = `rgba(${tunCol.r},${tunCol.g},${tunCol.b},${0.05 + Math.max(0,fade) * (0.16 + Math.min(1.2, ringDrive) * 0.35)})`;
      ctx.lineWidth = 1 + Math.max(0,fade) * 2;
      ctx.beginPath();
      const segs = 72;
      for (let sIdx = 0; sIdx <= segs; sIdx++) {
        const a = (sIdx / segs) * Math.PI * 2;
        const idx = Math.floor((sIdx / segs) * (dataArray.length * 0.6));
        const v = (dataArray[idx] || 0) / 255;
        const r = baseR + v * wobble + Math.sin(a * 3 + t * 2 + i) * 0.01;
        const x = Math.cos(a) * r * 1.45;
        const y = Math.sin(a) * r * 0.48 - 0.03;
        const p = P(x, y, z, w, h, 0.95);
        if (sIdx === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }

    }
    // 3D ball field / orb (inspired by CC Ball Action-style audio-reactive spheres)
    if (showBalls) {
    const ballCols = 18;
    const ballRows = 10;
    for (let row = 0; row < ballRows; row++) {
      for (let col = 0; col < ballCols; col++) {
        const idx = Math.floor(((row * ballCols + col) / (ballCols * ballRows)) * (freqArray.length * 0.7));
        const v = (freqArray[idx] || 0) / 255;
        const x = -0.9 + (col / (ballCols - 1)) * 1.8;
        const z = 0.25 + (row / (ballRows - 1)) * 1.2;
        const yBase = -0.28 + (row / (ballRows - 1)) * 0.35;
        const y = yBase - v * (0.10 + Math.min(1.5, terrainDrive) * 0.28);
        const p = P(x, y, z, w, h, 1.0);
        const size = (0.8 + v * (2.5 + Math.min(1.2, glowDrive) * 2.0)) * p.s * 2.2;
        const alpha = (0.08 + v * 0.55) * (0.6 + (1 - row / ballRows) * 0.4);
        ctx.fillStyle = `rgba(${parCol.r},${parCol.g},${parCol.b},${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.6, size), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    }
    // floating spectrum ribbon
    if (showGlow) {
    ctx.beginPath();
    for (let i = 0; i < 96; i++) {
      const x = -1.0 + (i / 95) * 2.0;
      const idx = Math.floor((i / 96) * (freqArray.length * 0.75));
      const v = (freqArray[idx] || 0) / 255;
      const y = -0.05 - v * (0.25 + Math.min(1.5, terrainDrive) * 0.30) + Math.sin(t*1.5 + i*0.18) * 0.01;
      const z = 0.45 + Math.sin(i*0.12 + t*1.2) * 0.08;
      const p = P(x, y, z, w, h, 1.0);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = `rgba(${radCol.r},${radCol.g},${radCol.b},${0.35 + Math.min(1.2, glowDrive) * 0.45})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    }

    if (beatPulse > 0.02) {
      ctx.fillStyle = `rgba(${radCol.r},${radCol.g},${radCol.b},${beatPulse * 0.08})`;
      ctx.fillRect(0,0,w,h);
    }
  }

  // --- Main animation loop ---
  function animate(now) {
    requestAnimationFrame(animate);
    const t = (now || performance.now()) / 1000;
    const w = canvas.width;
    const h = canvas.height;

    // Clear (theme-aware trail)
    const bg = getThemeBg();
    ctx.fillStyle = `rgba(${bg[0]}, ${bg[1]}, ${bg[2]}, 0.25)`;
    ctx.fillRect(0, 0, w, h);

    if (!analyser || !audioEl) {
      drawBgScene(now || performance.now());
      drawPixelScene(now || performance.now());
      const barCol = hexToRgb(barColorEl ? barColorEl.value : '#c8f560');
      ctx.save();
      ctx.fillStyle = `rgba(${barCol.r}, ${barCol.g}, ${barCol.b}, 0.06)`;
      ctx.beginPath();
      ctx.arc(w/2, h/2, 80 + Math.sin(Date.now()*0.001)*10, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const levels = getBandLevels();
    const smoothFactor = parseFloat(smoothnessEl.value);
    smoothBass += (levels.bass - smoothBass) * (1 - smoothFactor);
    smoothMids += (levels.mids - smoothMids) * (1 - smoothFactor);
    smoothTreble += (levels.treble - smoothTreble) * (1 - smoothFactor);

    const beatDetected = detectBeat(levels.bass);
    if (beatDetected > 0) beatPulse = 1.0;
    beatPulse *= 0.92; // decay

    // Read mappings
    const pSizeSrc = mapParticleSizeEl.value;
    const pCountSrc = mapParticleCountEl.value;
    const barsSrc = mapBarsEl.value;
    const tunnelSpeedSrc = mapTunnelSpeedEl.value;
    const tunnelGlowSrc = mapTunnelGlowEl.value;
    const radialSrc = mapRadialEl ? mapRadialEl.value : 'bass';

    const visualMode = visualModeEl ? visualModeEl.value : '2d';
    if (visualMode === '3d') {
      draw3D();
    } else {
      if (fxTunnelEl.checked) {
        drawTunnel(getSourceValue(tunnelSpeedSrc), getSourceValue(tunnelGlowSrc));
      }
      if (fxRadialEl && fxRadialEl.checked) {
        drawRadial(getSourceValue(radialSrc));
      }
      if (fxBarsEl.checked) {
        drawBars(getSourceValue(barsSrc));
      }
      if (fxParticlesEl.checked) {
        drawParticles(getSourceValue(pSizeSrc), getSourceValue(pCountSrc));
      }
    }

    // Draw lyrics overlay
    if (showLyricsCanvasEl && showLyricsCanvasEl.checked && lyricsInputEl) {
      const lyricsText = lyricsInputEl.value.trim();
      if (lyricsText) {
        ctx.save();
        ctx.font = '16px "DM Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lineH = 26;
        if (parsedLyrics.length > 0 && audioEl) {
          const t = audioEl.currentTime || 0;
          // find current index
          let idx = 0;
          for (let i = 0; i < parsedLyrics.length; i++) {
            if (parsedLyrics[i].time <= t) idx = i;
            else break;
          }
          const start = Math.max(0, idx - 2);
          const end = Math.min(parsedLyrics.length, idx + 3);
          const totalH = (end - start) * lineH;
          let y = h - 40 - totalH / 2;
          for (let i = start; i < end; i++) {
            const isCurrent = (i === idx);
            ctx.fillStyle = isCurrent ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,0.45)';
            ctx.font = isCurrent ? 'bold 18px "DM Sans", sans-serif' : '16px "DM Sans", sans-serif';
            const txt = parsedLyrics[i].text || '...';
            ctx.fillText(txt.slice(0, 90), w / 2, y + (i - start) * lineH + lineH / 2);
          }
        } else {
          // plain text fallback
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          const lines = lyricsText.split('\n').slice(0, 6);
          const startY = h - 30 - (lines.length - 1) * lineH;
          lines.forEach((line, i) => {
            const text = line.length > 90 ? line.slice(0, 90) + '…' : line;
            ctx.fillText(text, w / 2, startY + i * lineH);
          });
        }
        ctx.restore();
      }
    }

    // Update theme pixel-art scenes (reacts to smoothed audio)
    drawBgScene(now || performance.now());
    drawPixelScene(now || performance.now());
  }

  // --- Event handlers ---
  dropZone.addEventListener('click', () => {
    // In fullscreen the screen is for watching.
    if (getFullscreenElement()) return;
    // No track yet: tapping the screen opens the file picker (like LOAD).
    if (!audioEl) {
      audioFileInput.click();
      return;
    }
    // When a track is loaded, tapping the screen toggles play/pause.
    togglePlay();
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('audio/')) {
      loadAudioFile(file);
    }
  });

  audioFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) loadAudioFile(file);
  });

  // --- Try-me demo tracks (hosted locally in assets/demo) ---
  const DEMO_TRACKS = [
    { name: 'Drake - Hotline Bling', url: 'assets/demo/Drake - Hotline Bling.mp3' }
  ];
  const tryMeBtn = document.getElementById('tryMeBtn');

  async function loadDemoTrack(index) {
    const track = DEMO_TRACKS[index || 0];
    if (!track) return;
    initAudioContext();
    setScreenStatus('LOADING');
    if (tryMeBtn) { tryMeBtn.disabled = true; tryMeBtn.textContent = 'LOADING...'; }
    try {
      const res = await fetch(encodeURI(track.url));
      if (!res.ok) throw new Error('Demo track not found (' + res.status + ')');
      const blob = await res.blob();
      const name = track.name || track.url.split('/').pop();
      const file = new File([blob], name + (name.toLowerCase().endsWith('.mp3') ? '' : '.mp3'), { type: blob.type || 'audio/mpeg' });
      loadAudioFile(file);
      // auto-play on user gesture
      try {
        if (audioCtx.state === 'suspended') await audioCtx.resume();
        await audioEl.play();
        setPlayUI(true);
      } catch (e) {
        // user can press play
      }
    } catch (err) {
      console.error('Demo track load failed:', err);
      setScreenStatus('ERROR');
      alert('Could not load the demo track. Make sure you are running the local server (python -m http.server 8080) and that assets/demo contains the file.');
    } finally {
      if (tryMeBtn) { tryMeBtn.disabled = false; tryMeBtn.textContent = 'TRY A DEMO TRACK'; }
    }
  }

  if (tryMeBtn) {
    tryMeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      loadDemoTrack(0);
    });
  }

  // --- MP3 player hardware controls ---
  if (loadBtn) loadBtn.addEventListener('click', () => audioFileInput.click());
  if (menuBtn) menuBtn.addEventListener('click', () => {
    const panel = document.getElementById('settingsPanel');
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  if (seekBackBtn) seekBackBtn.addEventListener('click', () => seekBy(-SEEK_STEP));
  if (seekForwardBtn) seekForwardBtn.addEventListener('click', () => seekBy(SEEK_STEP));
  function adjustVolume(delta) {
    if (!audioEl) return;
    const next = Math.min(1, Math.max(0, (audioEl.volume || 1) + delta));
    audioEl.volume = next;
    setScreenStatus('VOL ' + Math.round(next * 100) + '%');
    clearTimeout(adjustVolume._t);
    adjustVolume._t = setTimeout(() => {
      if (!audioEl) return;
      setScreenStatus(audioEl.paused ? (audioEl.currentTime > 0 ? 'PAUSED' : 'READY') : 'PLAYING');
    }, 900);
  }
  if (volUpBtn) volUpBtn.addEventListener('click', () => adjustVolume(0.1));
  if (volDownBtn) volDownBtn.addEventListener('click', () => adjustVolume(-0.1));



  async function togglePlay() {
    if (!audioEl) return;
    initAudioContext();
    if (audioCtx.state === 'suspended') await audioCtx.resume();
    if (audioEl.paused) {
      await audioEl.play();
      setPlayUI(true);
    } else {
      audioEl.pause();
      setPlayUI(false);
    }
  }
  playBtn.addEventListener('click', togglePlay);

  // --- Fullscreen ---
  const fullscreenBtn = document.getElementById('fullscreenBtn');

  function getFullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function toggleFullscreen() {
    if (getFullscreenElement()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      // Fullscreen the wrapper (not just the canvas) so the lyrics overlay and
      // drop overlay keep their layout.
      const req = dropZone.requestFullscreen || dropZone.webkitRequestFullscreen;
      if (req) {
        const result = req.call(dropZone);
        if (result && result.catch) result.catch(() => {});
      }
    }
  }

  function onFullscreenChange() {
    // Wait a frame so the new layout size is applied before measuring.
    requestAnimationFrame(() => {
      setupCanvasSize();
      initParticles();
    });
  }
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);

  if (fullscreenBtn) fullscreenBtn.addEventListener('click', toggleFullscreen);

  // --- Keyboard shortcuts ---


  function isTypingTarget(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  function seekBy(delta) {
    if (!audioEl || !isFinite(audioEl.duration)) return;
    audioEl.currentTime = Math.min(audioEl.duration, Math.max(0, audioEl.currentTime + delta));
    updateTimeDisplay();
  }

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (isTypingTarget(e.target)) return;

    switch (e.code) {
      case 'Space':
        e.preventDefault(); // don't scroll or re-click a focused button
        togglePlay();
        break;
      case 'KeyF':
        e.preventDefault();
        toggleFullscreen();
        break;
      case 'ArrowLeft':
        if (!audioEl) return;
        e.preventDefault();
        seekBy(-SEEK_STEP);
        break;
      case 'ArrowRight':
        if (!audioEl) return;
        e.preventDefault();
        seekBy(SEEK_STEP);
        break;
      case 'KeyR':
        e.preventDefault();
        randomizeAll();
        break;
    }
  });

  // --- Export (MediaRecorder) ---
  // Records the current canvas visuals + the playing audio as a WebM.
  // Click once to start recording, click again to stop & download immediately.
  let mediaRecorder = null;
  let recordedChunks = [];
  let exportDestNode = null;
  let exportMimeType = 'video/webm';

  function setExportIdleUI(message) {
    exportLabel.textContent = 'Export Video';
    exportBtn.disabled = false;
    exportNote.textContent = message || 'Records canvas + audio as WebM.';
    exportNote.classList.remove('recording');
  }

  function stopExportRecording() {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      exportNote.textContent = 'Finalizing video... download will start shortly.';
      mediaRecorder.stop();
    }
  }

  exportBtn.addEventListener('click', async () => {
    if (!audioEl) return;

    // Toggle: if recording, stop now and download (no waiting for song end)
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      stopExportRecording();
      return;
    }

    // Setup recording (captures current visuals/effects + audio)
    initAudioContext();
    if (audioCtx.state === 'suspended') await audioCtx.resume();

    const canvasStream = canvas.captureStream(30);
    // Capture audio by fanning out sourceNode to a MediaStreamDestination
    exportDestNode = audioCtx.createMediaStreamDestination();
    try { sourceNode.connect(exportDestNode); } catch (e) { /* may already be connected */ }

    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...exportDestNode.stream.getAudioTracks()
    ]);

    recordedChunks = [];
    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm'
    ];
    exportMimeType = mimeCandidates.find(t => (window.MediaRecorder && MediaRecorder.isTypeSupported(t))) || 'video/webm';

    try {
      mediaRecorder = new MediaRecorder(combinedStream, { mimeType: exportMimeType });
    } catch (err) {
      alert('MediaRecorder not supported or failed: ' + err.message);
      setExportIdleUI('Export unavailable in this browser.');
      return;
    }

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordedChunks.push(e.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: exportMimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sonolume-export.webm';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      recordedChunks = [];
      // disconnect export tap
      try { if (sourceNode && exportDestNode) sourceNode.disconnect(exportDestNode); } catch (e) {}
      exportDestNode = null;
      setExportIdleUI('Export complete. WebM download started.');
      // Keep current playback/effects as-is so user can continue previewing.
    };

    // Start recording from the current position with the currently selected effects.
    // If not playing, start playback so the exported video includes motion + audio.
    try {
      mediaRecorder.start(250); // collect chunks periodically
    } catch (err) {
      alert('Could not start recording: ' + err.message);
      setExportIdleUI('Export failed to start.');
      return;
    }

    if (audioEl.paused) {
      try {
        await audioEl.play();
        setPlayUI(true);
        setScreenStatus('PLAYING');
      } catch (e) {
        // Recording will still capture canvas frames; audio may start when user presses play.
      }
    }

    exportLabel.textContent = 'Stop & Download';
    exportBtn.disabled = false;
    exportNote.textContent = 'Recording with your current effects. Click "Stop & Download" anytime to save the WebM.';
    exportNote.classList.add('recording');

    // Auto-stop at end of track (downloads automatically) but user is not forced to wait.
    audioEl.onended = () => {
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        stopExportRecording();
      }
      setPlayUI(false);
      setScreenStatus('ENDED');
      if (playPauseBtn) playPauseBtn.textContent = 'PLAY';
    };
  });

  // Init
  initParticles();
  animate();
})();
