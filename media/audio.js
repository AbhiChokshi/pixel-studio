// 100% offline procedural WebAudio studio engine (zero MP3s, zero network, 0 deps).
// Modes: off | rain | lofi | chillhop | ambient | fireplace | cafe | ncs
(function () {
  const MODES = [
    { id: 'off', label: 'Off' },
    { id: 'rain', label: 'Rain' },
    { id: 'lofi', label: 'Lo-Fi' },
    { id: 'chillhop', label: 'Chillhop' },
    { id: 'ambient', label: 'Ambient' },
    { id: 'fireplace', label: 'Fireplace' },
    { id: 'cafe', label: 'Cafe' },
    { id: 'ncs', label: 'NCS' },
  ];

  let ctx = null;
  let masterGain = null;
  let volume = 0.22;
  let activeStop = null;
  let currentMode = 'off';

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = volume;
      masterGain.connect(ctx.destination);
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

  function makeNoiseBuffer(ac, seconds, kind) {
    const len = Math.floor(ac.sampleRate * seconds);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'pink') {
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.05) * 1.3;
      } else if (kind === 'brown') {
        last = (last + 0.02 * w) / 1.02;
        data[i] = last * 2.8;
      } else {
        data[i] = w * 0.35;
      }
    }
    return buf;
  }

  function makeRainLayer(ac, dest, level = 0.55, freq = 850) {
    const src = ac.createBufferSource();
    src.buffer = makeNoiseBuffer(ac, 3, 'pink');
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.45;
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoAmt = ac.createGain();
    lfoAmt.gain.value = 180;
    lfo.connect(lfoAmt);
    lfoAmt.connect(filter.frequency);
    const g = ac.createGain();
    g.gain.value = level;
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start();
    lfo.start();
    return () => { try { src.stop(); lfo.stop(); } catch {} };
  }

  function makeCrackleLayer(ac, dest, level = 0.16, hp = 2600) {
    const src = ac.createBufferSource();
    src.buffer = makeNoiseBuffer(ac, 2, 'pink');
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = hp;
    const g = ac.createGain();
    g.gain.value = level;
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start();
    return () => { try { src.stop(); } catch {} };
  }

  function playNote(ac, dest, freq, type, startTime, dur, peak = 0.14, cutoff = 1200) {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    const filt = ac.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(cutoff, startTime);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.exponentialRampToValueAtTime(peak, startTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  function playKick(ac, dest, t, peak = 0.65, endFreq = 42, dur = 0.22) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur * 0.65);
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function playHat(ac, dest, noiseBuf, t, peak = 0.12, dur = 0.05, hpFreq = 6500) {
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = hpFreq;
    const g = ac.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  function playSnare(ac, dest, noiseBuf, t, peak = 0.24) {
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    bp.Q.value = 0.8;
    const g = ac.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + 0.16);
    playNote(ac, dest, 195, 'triangle', t, 0.09, peak * 0.45, 700);
  }

  function startRain() {
    const ac = ensureCtx();
    if (!ac) return;
    const stopA = makeRainLayer(ac, masterGain, 0.65, 900);
    const stopB = makeRainLayer(ac, masterGain, 0.35, 360);
    activeStop = () => { stopA(); stopB(); };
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
    const stopExtras = [makeCrackleLayer(ac, masterGain, 0.12, 2600)];
    if (withRain) stopExtras.push(makeRainLayer(ac, masterGain, 0.38, 780));
    function trigger() {
      const t = ac.currentTime;
      const ch = chords[step % chords.length];
      ch.forEach((f, idx) => playNote(ac, masterGain, f, 'triangle', t + idx * 0.03, 3.6, 0.14, 620));
      playNote(ac, masterGain, ch[0] * 0.5, 'sine', t, 3.5, 0.18, 280);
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
    const noiseBuf = makeNoiseBuffer(ac, 0.3, 'white');
    const chords = [
      [220.0, 261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66, 349.23],
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 329.63],
    ];
    const stepMs = (60 / 82 / 2) * 1000; // 82 BPM eighth notes
    let step = 0;
    const stopCrackle = makeCrackleLayer(ac, masterGain, 0.09, 3200);
    function tick() {
      const t = ac.currentTime;
      const s = step % 16;
      const bar = Math.floor(step / 16) % chords.length;
      if (s === 0) {
        chords[bar].forEach((f, i) => playNote(ac, masterGain, f, 'triangle', t + i * 0.025, 2.7, 0.11, 740));
        playNote(ac, masterGain, chords[bar][0] * 0.5, 'sine', t, 1.3, 0.2, 260);
      }
      if (s === 0 || s === 5 || s === 10) playKick(ac, masterGain, t, 0.42, 46, 0.22);
      if (s === 4 || s === 12) playSnare(ac, masterGain, noiseBuf, t, 0.17);
      if (s % 2 === 0) playHat(ac, masterGain, noiseBuf, t, 0.055, 0.04, 5200);
      else if (s === 7 || s === 15) playHat(ac, masterGain, noiseBuf, t + 0.03, 0.04, 0.05, 6200);
      step++;
    }
    tick();
    const id = setInterval(tick, stepMs);
    activeStop = () => { clearInterval(id); stopCrackle(); };
    currentMode = 'chillhop';
  }

  function startAmbient() {
    const ac = ensureCtx();
    if (!ac) return;
    const pads = [
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [110.0, 164.81, 220.0, 261.63],  // Am7
      [146.83, 220.0, 261.63, 349.23], // Dm7
      [174.61, 261.63, 329.63, 392.0], // Fmaj9
    ];
    let step = 0;
    const stopAir = makeRainLayer(ac, masterGain, 0.18, 420);
    function trigger() {
      const t = ac.currentTime;
      const ch = pads[step % pads.length];
      ch.forEach((f, i) => {
        playNote(ac, masterGain, f, 'sine', t + i * 0.25, 6.8, 0.11, 520);
        playNote(ac, masterGain, f * 1.003, 'triangle', t + i * 0.25, 6.8, 0.05, 480);
      });
      step++;
    }
    trigger();
    const id = setInterval(trigger, 5800);
    activeStop = () => { clearInterval(id); stopAir(); };
    currentMode = 'ambient';
  }

  function startFireplace() {
    const ac = ensureCtx();
    if (!ac) return;
    const rumble = ac.createBufferSource();
    rumble.buffer = makeNoiseBuffer(ac, 3, 'brown');
    rumble.loop = true;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 210;
    const g = ac.createGain();
    g.gain.value = 0.65;
    rumble.connect(lp);
    lp.connect(g);
    g.connect(masterGain);
    rumble.start();

    const popBuf = makeNoiseBuffer(ac, 0.08, 'white');
    const id = setInterval(() => {
      if (Math.random() < 0.65) {
        const t = ac.currentTime + Math.random() * 0.12;
        playHat(ac, masterGain, popBuf, t, 0.08 + Math.random() * 0.14, 0.015 + Math.random() * 0.025, 1600 + Math.random() * 2400);
      }
    }, 180);
    activeStop = () => { clearInterval(id); try { rumble.stop(); } catch {} };
    currentMode = 'fireplace';
  }

  function startNcs() {
    // Original uplifting 124 BPM melodic electronic synth pulse (100% procedural WebAudio).
    const ac = ensureCtx();
    if (!ac) return;
    const noiseBuf = makeNoiseBuffer(ac, 0.25, 'white');
    const prog = [
      { bass: 110.0, arp: [220.0, 261.63, 329.63, 440.0, 329.63, 261.63, 392.0, 329.63] }, // Am
      { bass: 87.31, arp: [174.61, 220.0, 261.63, 349.23, 261.63, 220.0, 329.63, 261.63] }, // F
      { bass: 130.81, arp: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 493.88, 392.0] }, // C
      { bass: 98.0, arp: [196.0, 246.94, 293.66, 392.0, 293.66, 246.94, 349.23, 293.66] }, // G
    ];
    const stepMs = (60 / 124 / 2) * 1000; // 124 BPM eighth notes
    let step = 0;
    function tick() {
      const t = ac.currentTime;
      const s = step % 8;
      const bar = Math.floor(step / 8) % prog.length;
      const curr = prog[bar];
      if (s % 2 === 0) playKick(ac, masterGain, t, 0.48, 48, 0.21);
      if (s % 2 === 1) playHat(ac, masterGain, noiseBuf, t, 0.08, 0.05, 7000);
      if (s === 2 || s === 6) playSnare(ac, masterGain, noiseBuf, t, 0.14);
      // Driving off-beat melodic pluck arpeggio + bass pulse
      playNote(ac, masterGain, curr.arp[s], 'sawtooth', t, 0.21, 0.085, 2200);
      playNote(ac, masterGain, curr.arp[s] * 2, 'triangle', t, 0.16, 0.035, 3200);
      if (s % 2 === 1) playNote(ac, masterGain, curr.bass, 'sawtooth', t, 0.22, 0.12, 420);
      if (s === 0) playNote(ac, masterGain, curr.bass * 2, 'triangle', t, 1.7, 0.08, 900);
      step++;
    }
    tick();
    const id = setInterval(tick, stepMs);
    activeStop = () => clearInterval(id);
    currentMode = 'ncs';
  }

  function setMode(mode) {
    stop();
    if (mode === 'rain') startRain();
    else if (mode === 'lofi') startLofi(false);
    else if (mode === 'chillhop') startChillhop();
    else if (mode === 'ambient') startAmbient();
    else if (mode === 'fireplace') startFireplace();
    else if (mode === 'cafe') startLofi(true);
    else if (mode === 'ncs') startNcs();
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
