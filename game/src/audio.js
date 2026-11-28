// All sound is generated with WebAudio — no audio files, no network.
// Gobbles, thuds, dings, the farmer's shout and the win jingle are all
// oscillators and filtered noise, built fresh on every play.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch (e) {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol, lowFreq, delay = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + delay;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    // The turkey's gobble: three quick descending clucks.
    gobble() {
      tone(320, 0.09, 'square', 0.16, 180);
      tone(280, 0.09, 'square', 0.16, 160, 0.1);
      tone(240, 0.14, 'square', 0.18, 120, 0.2);
    },
    jump() { tone(300, 0.14, 'sine', 0.12, 620); },
    land() { noiseBurst(0.08, 0.1, 500); },
    // Corn pickup: a bright two-note ding.
    ding() {
      tone(880, 0.1, 'sine', 0.16);
      tone(1318, 0.16, 'sine', 0.14, null, 0.08);
    },
    // Stumble: a low thud plus a squawk.
    thud() {
      noiseBurst(0.18, 0.3, 300);
      tone(200, 0.22, 'sawtooth', 0.18, 70);
    },
    // The farmer shouts when he closes in: a harsh "HEY!".
    shout() {
      tone(180, 0.16, 'sawtooth', 0.2, 320);
      tone(220, 0.16, 'sawtooth', 0.2, 380, 0.14);
    },
    // Escape fanfare: a rising major arpeggio.
    winJingle() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, null, i * 0.12));
    },
    // Caught: a sad descending slide.
    caughtSting() {
      tone(392, 0.3, 'triangle', 0.18, 370);
      tone(370, 0.3, 'triangle', 0.18, 330, 0.28);
      tone(311, 0.6, 'triangle', 0.2, 220, 0.56);
    },
    tick() { tone(1200, 0.05, 'sine', 0.08); },
  };
}
