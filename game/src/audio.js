// All sound is synthesised with WebAudio: no audio files, no network.
// The context is created lazily on the first user gesture; every call is
// guarded so a game running muted, headless, or before any gesture never throws.
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let unlocked = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    // No sound before the first user gesture: creating the context earlier
    // only earns an autoplay warning and no audible sound anyway.
    if (!unlocked) return null;
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      startMusic();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c || !master) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(c.currentTime + dur + 0.02);
    } catch { /* sound is decoration; never break the game */ }
  }

  function noise(dur, vol, lowFreq) {
    if (muted) return;
    const c = ensure();
    if (!c || !master) return;
    try {
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowFreq;
      const gain = c.createGain();
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
    } catch { /* sound is decoration; never break the game */ }
  }

  // A pulsing neon bassline: A minor, 8 steps, one step every 190 ms.
  const bassNotes = [110, 0, 110, 130.81, 98, 0, 98, 146.83];
  function startMusic() {
    if (musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (muted || !ctx || !musicGain) return;
      const freq = bassNotes[musicStep % bassNotes.length];
      musicStep += 1;
      if (!freq) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.5, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
        osc.connect(gain);
        gain.connect(musicGain);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      } catch { /* ignore */ }
    }, 190);
  }

  return {
    unlock() { unlocked = true; ensure(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() { return muted; },
    laser() { tone(880, 0.09, 'square', 0.12, 220); },
    enemyLaser() { tone(320, 0.12, 'sawtooth', 0.06, 140); },
    explosion(big) {
      noise(big ? 0.5 : 0.25, big ? 0.5 : 0.3, big ? 900 : 1400);
      tone(big ? 120 : 180, 0.3, 'sine', 0.25, 40);
    },
    pickup() { tone(660, 0.08, 'sine', 0.18); window.setTimeout(() => tone(990, 0.12, 'sine', 0.18), 70); },
    hit() { noise(0.3, 0.4, 700); tone(90, 0.35, 'sawtooth', 0.25, 30); },
    dash() { noise(0.12, 0.15, 3000); },
    waveHorn() { tone(220, 0.25, 'square', 0.14, 440); window.setTimeout(() => tone(330, 0.3, 'square', 0.14, 660), 160); },
    waveClear() { [523, 659, 784].forEach((f, i) => window.setTimeout(() => tone(f, 0.16, 'triangle', 0.2), i * 90)); },
    gameOver() { [392, 311, 233, 155].forEach((f, i) => window.setTimeout(() => tone(f, 0.35, 'triangle', 0.22), i * 180)); },
  };
}
