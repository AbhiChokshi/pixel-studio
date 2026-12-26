// 100% offline procedural WebAudio ambience synth (zero audio files, 0 deps).
(function () {
  let ctx = null;
  let gainNode = null;
  let activeStop = null;
  let currentMode = 'off';

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      gainNode = ctx.createGain();
      gainNode.gain.value = 0.14;
      gainNode.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function stop() {
    if (activeStop) {
      try { activeStop(); } catch {}
      activeStop = null;
    }
    currentMode = 'off';
  }

  function makeNoiseBuffer(ac, seconds, pink) {
    const len = ac.sampleRate * seconds;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (pink) {
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.05) * 1.4;
      } else {
        data[i] = w * 0.25;
      }
    }
    return buf;
  }

  function startRain() {
    const ac = ensureCtx();
    if (!ac) return;
    const src = ac.createBufferSource();
    src.buffer = makeNoiseBuffer(ac, 3, true);
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 880;
    filter.Q.value = 0.45;
    src.connect(filter);
    filter.connect(gainNode);
    src.start();
    activeStop = () => src.stop();
    currentMode = 'rain';
  }

  function startLofi() {
    const ac = ensureCtx();
    if (!ac) return;
    const chords = [
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0],  // G6
      [164.81, 196.0, 246.94, 329.63], // Em7
    ];
    let step = 0;
    let oscs = [];
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;
    const padGain = ac.createGain();
    padGain.gain.value = 0.22;
    filter.connect(padGain);
    padGain.connect(gainNode);

    function playChord() {
      oscs.forEach((o) => { try { o.stop(); } catch {} });
      oscs = chords[step % chords.length].map((freq) => {
        const osc = ac.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        osc.connect(filter);
        osc.start();
        return osc;
      });
      step++;
    }
    playChord();
    const id = setInterval(playChord, 3800);
    // Gentle vinyl crackle layer
    const crackle = ac.createBufferSource();
    crackle.buffer = makeNoiseBuffer(ac, 2, true);
    crackle.loop = true;
    const cFilter = ac.createBiquadFilter();
    cFilter.type = 'highpass';
    cFilter.frequency.value = 2600;
    const cGain = ac.createGain();
    cGain.gain.value = 0.12;
    crackle.connect(cFilter);
    cFilter.connect(cGain);
    cGain.connect(gainNode);
    crackle.start();

    activeStop = () => {
      clearInterval(id);
      oscs.forEach((o) => { try { o.stop(); } catch {} });
      try { crackle.stop(); } catch {}
    };
    currentMode = 'lofi';
  }

  function cycle() {
    const prev = currentMode;
    stop();
    if (prev === 'off') startRain();
    else if (prev === 'rain') startLofi();
    return currentMode;
  }

  window.StudioAudio = { cycle, stop, mode: () => currentMode };
})();
