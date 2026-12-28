// 100% offline procedural WebAudio studio engine (zero MP3s, zero network, 0 deps).
// Smooth crossfaded noise buffers + soft dynamics compressor — zero static hiss, zero clipping.
// Modes: off | rain | lofi | chillhop | cafe | ambient | fireplace | piano | ocean | forest | synthwave | beats
(function () {
  const MODES = [
    { id: 'off', label: 'Off' },
    { id: 'rain', label: 'Rain' },
    { id: 'lofi', label: 'Lo-Fi' },
    { id: 'chillhop', label: 'Chillhop' },
    { id: 'cafe', label: 'Cafe' },
    { id: 'ambient', label: 'Ambient' },
    { id: 'fireplace', label: 'Fireplace' },
    { id: 'piano', label: 'Piano' },
    { id: 'ocean', label: 'Ocean' },
    { id: 'forest', label: 'Forest' },
    { id: 'synthwave', label: 'Synthwave' },
    { id: 'beats', label: 'Beats' },
  ];

  let ctx = null;
  let masterGain = null;
  let volume = 0.25;
  let activeStop = null;
  let currentMode = 'off';

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // Master limiter + gentle warmth filter prevents harsh peaks or digital static ever clipping.
      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.value = 6500;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.01;
      comp.release.value = 0.2;
      masterGain = ctx.createGain();
      masterGain.gain.value = volume * 0.65;
      masterGain.connect(warmth);
      warmth.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function setVolume(val) {
    const v = Number(val);
    if (!Number.isFinite(v)) return volume;
    volume = Math.max(0, Math.min(1, v));
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(volume * 0.65, ctx.currentTime, 0.04);
    }
    return volume;
  }

  function stop() {
    if (activeStop) {
      try { activeStop(); } catch {}
      activeStop = null;
    }
    currentMode = 'off';
  }

  // Seamless crossfaded & peak-normalized noise buffer (zero loop clicks, zero clipping).
  function makeNoiseBuffer(ac, seconds, kind) {
    const len = Math.floor(ac.sampleRate * seconds);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'pink') {
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        data[i] = (b0 + b1 + b2 + b3 + w * 0.1) * 0.12;
      } else if (kind === 'brown') {
        last = (last + 0.018 * w) / 1.018;
        data[i] = last * 1.8;
      } else {
        data[i] = w * 0.25;
      }
    }
    // Crossfade end into start for seamless looping (no pop every N seconds).
    const fade = Math.min(4096, Math.floor(len * 0.08));
    for (let i = 0; i < fade; i++) {
      const a = 0.5 - 0.5 * Math.cos((Math.PI * i) / fade);
      data[i] = data[i] * a + data[len - fade + i] * (1 - a);
    }
    let peak = 0.001;
    for (let i = 0; i < len; i++) {
      const v = Math.abs(data[i]);
      if (v > peak) peak = v;
    }
    const norm = Math.min(1, 0.55 / peak);
    for (let i = 0; i < len; i++) data[i] *= norm;
    return buf;
  }

  // Sparse gentle vinyl dust ticks — 99.9% silence, NO continuous radio static hiss!
  function makeVinylDustLayer(ac, dest, level = 0.04) {
    const id = setInterval(() => {
      if (Math.random() > 0.32) return;
      const t = ac.currentTime + Math.random() * 0.08;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1400 + Math.random() * 1400, t);
      osc.frequency.exponentialRampToValueAtTime(280, t + 0.006);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(level * (0.4 + Math.random() * 0.6), t + 0.001);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.008);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.01);
    }, 260);
    return () => clearInterval(id);
  }

  // Smooth warm rain bed using low-passed brown + muted pink noise (zero harsh hiss).
  function makeRainLayer(ac, dest, level = 0.42, cutoff = 720, droplets = true) {
    const srcA = ac.createBufferSource();
    srcA.buffer = makeNoiseBuffer(ac, 4, 'brown');
    srcA.loop = true;
    const lpA = ac.createBiquadFilter();
    lpA.type = 'lowpass';
    lpA.frequency.value = cutoff * 0.65;
    lpA.Q.value = 0.7;

    const srcB = ac.createBufferSource();
    srcB.buffer = makeNoiseBuffer(ac, 4.5, 'pink');
    srcB.loop = true;
    const lpB = ac.createBiquadFilter();
    lpB.type = 'lowpass';
    lpB.frequency.value = cutoff;
    lpB.Q.value = 0.5;

    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoAmt = ac.createGain();
    lfoAmt.gain.value = 95;
    lfo.connect(lfoAmt);
    lfoAmt.connect(lpB.frequency);

    const gA = ac.createGain();
    gA.gain.value = level * 0.85;
    const gB = ac.createGain();
    gB.gain.value = level * 0.42;

    srcA.connect(lpA); lpA.connect(gA); gA.connect(dest);
    srcB.connect(lpB); lpB.connect(gB); gB.connect(dest);
    srcA.start(); srcB.start(); lfo.start();

    let dropTimer = null;
    if (droplets) {
      dropTimer = setInterval(() => {
        if (Math.random() > 0.45) return;
        const t = ac.currentTime + Math.random() * 0.1;
        const f = 520 + Math.random() * 480;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.055);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.03 * level, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
        osc.connect(g); g.connect(dest);
        osc.start(t); osc.stop(t + 0.07);
      }, 280);
    }

    return () => {
      if (dropTimer) clearInterval(dropTimer);
      try { srcA.stop(); srcB.stop(); lfo.stop(); } catch {}
    };
  }

  function playNote(ac, dest, freq, type, startTime, dur, peak = 0.14, cutoff = 1200, attack = 0.025) {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    const filt = ac.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(cutoff, startTime);
    filt.Q.value = 0.6;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peak, startTime + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.04);
  }

  function playElectricPiano(ac, dest, freq, t, dur, peak = 0.11) {
    // Smooth Rhodes-like tone: warm sine fundamental + gentle damped triangle harmonic
    playNote(ac, dest, freq, 'sine', t, dur, peak, 1100, 0.02);
    playNote(ac, dest, freq * 2, 'sine', t, dur * 0.45, peak * 0.2, 950, 0.015);
  }

  function playKick(ac, dest, t, peak = 0.42, endFreq = 46, dur = 0.22) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur * 0.65);
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function playBrush(ac, dest, noiseBuf, t, peak = 0.08, dur = 0.07, bpFreq = 1400) {
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = bpFreq;
    bp.Q.value = 0.7;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp); bp.connect(lp); lp.connect(g); g.connect(dest);
    src.start(t); src.stop(t + dur + 0.02);
  }

  function startRain() {
    const ac = ensureCtx();
    if (!ac) return;
    activeStop = makeRainLayer(ac, masterGain, 0.52, 680, true);
    currentMode = 'rain';
  }

  function startLofi(withRain = false) {
    const ac = ensureCtx();
    if (!ac) return;
    const chords = [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 196.0, 246.94, 329.63],
    ];
    let step = 0;
    const stopExtras = [makeVinylDustLayer(ac, masterGain, 0.03)];
    if (withRain) stopExtras.push(makeRainLayer(ac, masterGain, 0.28, 560, true));
    function trigger() {
      const t = ac.currentTime;
      const ch = chords[step % chords.length];
      ch.forEach((f, idx) => playElectricPiano(ac, masterGain, f, t + idx * 0.04, 3.6, 0.11));
      playNote(ac, masterGain, ch[0] * 0.5, 'sine', t, 3.5, 0.16, 240, 0.06);
      step++;
    }
    trigger();
    const id = setInterval(trigger, 3800);
    activeStop = () => { clearInterval(id); stopExtras.forEach((fn) => fn()); };
    currentMode = withRain ? 'cafe' : 'lofi';
  }

  function startChillhop() {
    const ac = ensureCtx();
    if (!ac) return;
    const noiseBuf = makeNoiseBuffer(ac, 0.4, 'pink');
    const chords = [
      [220.0, 261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66, 349.23],
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 329.63],
    ];
    const stepMs = (60 / 80 / 2) * 1000; // smooth 80 BPM eighth notes
    let step = 0;
    const stopDust = makeVinylDustLayer(ac, masterGain, 0.025);
    function tick() {
      const t = ac.currentTime;
      const s = step % 16;
      const bar = Math.floor(step / 16) % chords.length;
      if (s === 0) {
        chords[bar].forEach((f, i) => playElectricPiano(ac, masterGain, f, t + i * 0.03, 2.8, 0.095));
        playNote(ac, masterGain, chords[bar][0] * 0.5, 'sine', t, 1.5, 0.18, 220, 0.04);
      }
      if (s === 8) playNote(ac, masterGain, chords[bar][2] * 0.25, 'sine', t, 1.1, 0.14, 200, 0.04);
      if (s === 0 || s === 10) playKick(ac, masterGain, t, 0.34, 48, 0.2);
      if (s === 4 || s === 12) playBrush(ac, masterGain, noiseBuf, t, 0.11, 0.11, 1100);
      if (s % 2 === 0) playBrush(ac, masterGain, noiseBuf, t, 0.03, 0.035, 2200);
      step++;
    }
    tick();
    const id = setInterval(tick, stepMs);
    activeStop = () => { clearInterval(id); stopDust(); };
    currentMode = 'chillhop';
  }

  function startAmbient() {
    const ac = ensureCtx();
    if (!ac) return;
    const pads = [
      [130.81, 196.0, 246.94, 329.63],
      [110.0, 164.81, 220.0, 261.63],
      [146.83, 220.0, 261.63, 349.23],
      [174.61, 261.63, 329.63, 392.0],
    ];
    let step = 0;
    function trigger() {
      const t = ac.currentTime;
      const ch = pads[step % pads.length];
      ch.forEach((f, i) => {
        playNote(ac, masterGain, f, 'sine', t + i * 0.35, 6.8, 0.1, 480, 1.1);
        playNote(ac, masterGain, f * 1.003, 'triangle', t + i * 0.35, 6.8, 0.035, 420, 1.4);
      });
      step++;
    }
    trigger();
    const id = setInterval(trigger, 5800);
    activeStop = () => clearInterval(id);
    currentMode = 'ambient';
  }

  function startFireplace() {
    const ac = ensureCtx();
    if (!ac) return;
    const rumble = ac.createBufferSource();
    rumble.buffer = makeNoiseBuffer(ac, 4, 'brown');
    rumble.loop = true;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 185;
    const g = ac.createGain();
    g.gain.value = 0.55;
    rumble.connect(lp); lp.connect(g); g.connect(masterGain);
    rumble.start();
    const stopPop = makeVinylDustLayer(ac, masterGain, 0.065);
    activeStop = () => { stopPop(); try { rumble.stop(); } catch {} };
    currentMode = 'fireplace';
  }

  function startPiano() {
    // Gentle felt-piano notes cycling across peaceful C major / A minor pentatonic phrases.
    const ac = ensureCtx();
    if (!ac) return;
    const phrases = [
      [261.63, 329.63, 392.0, 523.25, 493.88, 392.0],
      [220.0, 261.63, 329.63, 392.0, 329.63, 261.63],
      [174.61, 220.0, 261.63, 349.23, 329.63, 261.63],
      [196.0, 246.94, 293.66, 392.0, 329.63, 293.66],
    ];
    let step = 0;
    function tick() {
      const t = ac.currentTime;
      const phrase = phrases[Math.floor(step / 6) % phrases.length];
      const f = phrase[step % phrase.length];
      if (step % 6 === 0) playNote(ac, masterGain, f * 0.5, 'sine', t, 3.8, 0.12, 420, 0.04);
      playElectricPiano(ac, masterGain, f, t, 2.5, 0.13);
      step++;
    }
    tick();
    const id = setInterval(tick, 920);
    activeStop = () => clearInterval(id);
    currentMode = 'piano';
  }

  function startOcean() {
    // Slow rolling shoreline waves rising and ebbing smoothly every 8.5 seconds.
    const ac = ensureCtx();
    if (!ac) return;
    const src = ac.createBufferSource();
    src.buffer = makeNoiseBuffer(ac, 6, 'brown');
    src.loop = true;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380;
    const waveGain = ac.createGain();
    waveGain.gain.value = 0.25;
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.115; // ~8.7s wave cycle
    const lfoGain = ac.createGain();
    lfoGain.gain.value = 0.18;
    const lfoFilt = ac.createGain();
    lfoFilt.gain.value = 180;
    lfo.connect(lfoGain); lfoGain.connect(waveGain.gain);
    lfo.connect(lfoFilt); lfoFilt.connect(lp.frequency);
    src.connect(lp); lp.connect(waveGain); waveGain.connect(masterGain);
    src.start(); lfo.start();
    activeStop = () => { try { src.stop(); lfo.stop(); } catch {} };
    currentMode = 'ocean';
  }

  function startForest() {
    // Soft breeze through trees + occasional gentle distant bird chirp.
    const ac = ensureCtx();
    if (!ac) return;
    const stopWind = makeRainLayer(ac, masterGain, 0.18, 420, false);
    const id = setInterval(() => {
      if (Math.random() > 0.35) return;
      const t = ac.currentTime;
      const base = 1650 + Math.random() * 650;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.28, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(base * 0.94, t + 0.18);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.028, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      osc.connect(g); g.connect(masterGain);
      osc.start(t); osc.stop(t + 0.22);
    }, 1600);
    activeStop = () => { clearInterval(id); stopWind(); };
    currentMode = 'forest';
  }

  function startSynthwave() {
    // Dreamy 92 BPM retro night-drive pads & warm pulsing bass.
    const ac = ensureCtx();
    if (!ac) return;
    const prog = [
      { bass: 110.0, chord: [220.0, 261.63, 329.63] },
      { bass: 87.31, chord: [174.61, 220.0, 261.63] },
      { bass: 130.81, chord: [261.63, 329.63, 392.0] },
      { bass: 98.0, chord: [196.0, 246.94, 293.66] },
    ];
    const stepMs = (60 / 92 / 2) * 1000;
    let step = 0;
    function tick() {
      const t = ac.currentTime;
      const s = step % 8;
      const curr = prog[Math.floor(step / 8) % prog.length];
      playNote(ac, masterGain, curr.bass, 'sawtooth', t, 0.28, 0.12, 340, 0.015);
      if (s === 0) {
        curr.chord.forEach((f) => {
          playNote(ac, masterGain, f, 'sawtooth', t, 2.5, 0.04, 680, 0.18);
          playNote(ac, masterGain, f * 1.004, 'triangle', t, 2.5, 0.035, 620, 0.22);
        });
      }
      if (s === 0 || s === 4) playKick(ac, masterGain, t, 0.28, 50, 0.2);
      step++;
    }
    tick();
    const id = setInterval(tick, stepMs);
    activeStop = () => clearInterval(id);
    currentMode = 'synthwave';
  }

  function startBeats() {
    // Uplifting original electronic melody pulse (smooth, zero static, 100% procedural).
    const ac = ensureCtx();
    if (!ac) return;
    const noiseBuf = makeNoiseBuffer(ac, 0.3, 'pink');
    const prog = [
      { bass: 110.0, arp: [220.0, 261.63, 329.63, 440.0, 329.63, 261.63, 392.0, 329.63] },
      { bass: 87.31, arp: [174.61, 220.0, 261.63, 349.23, 261.63, 220.0, 329.63, 261.63] },
      { bass: 130.81, arp: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 493.88, 392.0] },
      { bass: 98.0, arp: [196.0, 246.94, 293.66, 392.0, 293.66, 246.94, 349.23, 293.66] },
    ];
    const stepMs = (60 / 120 / 2) * 1000;
    let step = 0;
    function tick() {
      const t = ac.currentTime;
      const s = step % 8;
      const curr = prog[Math.floor(step / 8) % prog.length];
      if (s % 2 === 0) playKick(ac, masterGain, t, 0.42, 48, 0.2);
      if (s % 2 === 1) playBrush(ac, masterGain, noiseBuf, t, 0.045, 0.045, 3200);
      if (s === 2 || s === 6) playBrush(ac, masterGain, noiseBuf, t, 0.09, 0.09, 1300);
      playNote(ac, masterGain, curr.arp[s], 'triangle', t, 0.22, 0.11, 1800, 0.012);
      playNote(ac, masterGain, curr.arp[s] * 2, 'sine', t, 0.15, 0.03, 2400, 0.01);
      if (s % 2 === 1) playNote(ac, masterGain, curr.bass, 'triangle', t, 0.22, 0.14, 380, 0.015);
      if (s === 0) playNote(ac, masterGain, curr.bass * 2, 'sine', t, 1.7, 0.08, 700, 0.05);
      step++;
    }
    tick();
    const id = setInterval(tick, stepMs);
    activeStop = () => clearInterval(id);
    currentMode = 'beats';
  }

  function setMode(mode) {
    stop();
    if (mode === 'rain') startRain();
    else if (mode === 'lofi') startLofi(false);
    else if (mode === 'chillhop') startChillhop();
    else if (mode === 'cafe') startLofi(true);
    else if (mode === 'ambient') startAmbient();
    else if (mode === 'fireplace') startFireplace();
    else if (mode === 'piano') startPiano();
    else if (mode === 'ocean') startOcean();
    else if (mode === 'forest') startForest();
    else if (mode === 'synthwave') startSynthwave();
    else if (mode === 'beats') startBeats();
    return currentMode;
  }

  function cycle() {
    const idx = MODES.findIndex((m) => m.id === currentMode);
    const next = MODES[(idx + 1) % MODES.length];
    return setMode(next.id);
  }

  window.StudioAudio = {
    MODES,
    cycle,
    setMode,
    setVolume,
    stop,
    mode: () => currentMode,
    volume: () => volume,
  };
})();
