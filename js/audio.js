/* ============================================================
   audio.js — Synthesized SFX via Web Audio API
   + file://-safe music playback (no createMediaElementSource)
   Global namespace pattern.
   ============================================================ */

window.QOF = window.QOF || {};

let ctx = null;
let masterGain = null;
let musicGain = null;
let sfxGain = null;
let enabled = false;
let started = false;
let musicEl = null;
let muted = false;

QOF.initAudio = function () {
  if (started) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.7;
    masterGain.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0;
    musicGain.connect(masterGain);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.6;
    sfxGain.connect(masterGain);
    started = true;
    enabled = true;
  } catch (e) { console.warn("Audio init failed", e); }
};

QOF.resumeAudio = function () {
  if (ctx && ctx.state === "suspended") ctx.resume();
};

QOF.resumeMusic = function () {
  if (!musicEl || muted) return;
  var playPromise = musicEl.play();
  if (playPromise && playPromise.catch) playPromise.catch(function () {});
};

QOF.toggleMute = function () {
  muted = !muted;
  if (musicEl) musicEl.muted = muted;
  if (masterGain && ctx) {
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(muted ? 0 : 0.7, ctx.currentTime + 0.16);
  }
  if (!muted) QOF.resumeMusic();
  return muted;
};

QOF.isMuted = function () { return muted; };

/* ---------- low-level tone helper ---------- */
function tone(opts) {
  if (!enabled || !ctx) return;
  opts = opts || {};
  const freq = opts.freq || 440;
  const dur = opts.dur || 0.3;
  const type = opts.type || "sine";
  const gain = opts.gain != null ? opts.gain : 0.2;
  const attack = opts.attack || 0.02;
  const release = opts.release || 0.2;
  const glideTo = opts.glideTo || null;
  const when = opts.when || 0;

  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + release);
  osc.connect(g); g.connect(sfxGain);
  osc.start(t0);
  osc.stop(t0 + dur + release + 0.05);
}

function noiseBurst(opts) {
  if (!enabled || !ctx) return;
  opts = opts || {};
  const dur = opts.dur || 0.2;
  const gain = opts.gain != null ? opts.gain : 0.15;
  const filterFreq = opts.filterFreq || 1000;
  const when = opts.when || 0;
  const t0 = ctx.currentTime + when;
  const bufferSize = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(g); g.connect(sfxGain);
  src.start(t0);
}

/* ---------- SFX library ---------- */
QOF.SFX = {
  tap: function () { tone({ freq: 880, dur: 0.06, type: "sine", gain: 0.12, attack: 0.005, release: 0.05 }); },
  whoosh: function () { noiseBurst({ dur: 0.35, gain: 0.08, filterFreq: 600 }); },
  sparkle: function () { tone({ freq: 1318, dur: 0.15, type: "triangle", gain: 0.12 }); tone({ freq: 1760, dur: 0.2, type: "triangle", gain: 0.08, when: 0.05 }); },
  bloom: function () { tone({ freq: 523, dur: 0.4, type: "sine", gain: 0.1, glideTo: 784 }); tone({ freq: 659, dur: 0.4, type: "sine", gain: 0.07, glideTo: 988, when: 0.08 }); },
  crownLand: function () { tone({ freq: 392, dur: 0.6, type: "sine", gain: 0.15, glideTo: 523 }); tone({ freq: 587, dur: 0.5, type: "triangle", gain: 0.08, when: 0.1 }); tone({ freq: 784, dur: 0.4, type: "sine", gain: 0.06, when: 0.2 }); },
  type: function () { tone({ freq: 1200, dur: 0.03, type: "square", gain: 0.04, release: 0.02 }); },
  correct: function () { tone({ freq: 523, dur: 0.15, type: "triangle", gain: 0.14 }); tone({ freq: 659, dur: 0.15, type: "triangle", gain: 0.14, when: 0.1 }); tone({ freq: 784, dur: 0.3, type: "triangle", gain: 0.16, when: 0.2 }); tone({ freq: 1047, dur: 0.4, type: "sine", gain: 0.1, when: 0.3 }); },
  wrong: function () { tone({ freq: 311, dur: 0.3, type: "sawtooth", gain: 0.1, glideTo: 220 }); tone({ freq: 233, dur: 0.4, type: "sine", gain: 0.06, when: 0.1 }); },
  tear: function () { tone({ freq: 1800, dur: 0.4, type: "sine", gain: 0.05, glideTo: 800 }); },
  heartbeat: function (strong) { const g = strong ? 0.22 : 0.1; tone({ freq: 60, dur: 0.12, type: "sine", gain: g }); tone({ freq: 50, dur: 0.18, type: "sine", gain: g * 0.7, when: 0.16 }); },
  bandageStick: function () { tone({ freq: 440, dur: 0.1, type: "sine", gain: 0.1, glideTo: 660 }); noiseBurst({ dur: 0.08, gain: 0.04, filterFreq: 2000 }); },
  heal: function () { tone({ freq: 392, dur: 0.5, type: "sine", gain: 0.1, glideTo: 880 }); tone({ freq: 523, dur: 0.5, type: "triangle", gain: 0.06, when: 0.1 }); },
  wind: function () { noiseBurst({ dur: 2.0, gain: 0.06, filterFreq: 400 }); },
  shatter: function () { for (let i = 0; i < 8; i++) { noiseBurst({ dur: 0.15, gain: 0.1, filterFreq: 2000 + Math.random() * 3000, when: i * 0.04 }); } tone({ freq: 200, dur: 0.6, type: "sawtooth", gain: 0.08, glideTo: 80 }); },
  finale: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone({ freq: f, dur: 1.2, type: "triangle", gain: 0.1, when: i * 0.12 }); }); tone({ freq: 1568, dur: 1.5, type: "sine", gain: 0.08, when: 0.5 }); },
};

/* ---------- Music — file:// safe (no createMediaElementSource) ---------- */

// Ambient pad (synthesized fallback when no music file exists)
let padNodes = [];
QOF.stopAmbientPad = function () {
  if (!ctx) { padNodes = []; return; }
  padNodes.forEach(function (node) {
    try {
      node.g.gain.cancelScheduledValues(ctx.currentTime);
      node.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      node.osc.stop(ctx.currentTime + 0.35);
      node.lfo.stop(ctx.currentTime + 0.35);
    } catch (e) {}
  });
  padNodes = [];
};

QOF.startAmbientPad = function () {
  if (!enabled || !ctx || padNodes.length > 0) return;
  const notes = [130.81, 196.0, 261.63, 329.63];
  notes.forEach(function (freq, i) {
    const osc = ctx.createOscillator();
    osc.type = "sine"; osc.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08 + i * 0.03;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.015;
    lfo.connect(lfoGain); lfoGain.connect(g.gain);
    osc.connect(g); g.connect(musicGain);
    osc.start(); lfo.start();
    g.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 3);
    padNodes.push({ osc: osc, g: g, lfo: lfo });
  });
};

QOF.fadeMusic = function (to, dur) {
  to = to != null ? to : 0; dur = dur || 2;
  // Fade the active file track as well as synthesized music.
  if (musicEl) {
    var track = musicEl;
    gsap.to(track, { volume: Math.max(0, Math.min(1, to)), duration: dur, ease: "power1.out" });
  }
  if (!enabled || !ctx || !musicGain) return;
  // fade Web Audio music gain
  musicGain.gain.cancelScheduledValues(ctx.currentTime);
  musicGain.gain.setValueAtTime(musicGain.gain.value, ctx.currentTime);
  musicGain.gain.linearRampToValueAtTime(to, ctx.currentTime + dur);
};

QOF.setMusicVolume = function (v, dur) {
  v = v != null ? v : 0.5; dur = dur || 1.5;
  QOF.fadeMusic(v, dur);
};

QOF.isAudioEnabled = function () { return enabled; };

/** Load a music track. file:// safe — plays via <audio> element directly,
 *  NOT routed through createMediaElementSource (which requires CORS).
 */
QOF.loadMusicTrack = function (url, loop) {
  // There must only ever be one active music element. Calling load() after
  // clearing src releases the old file immediately instead of leaving it
  // playing while the next track buffers.
  if (musicEl) {
    gsap.killTweensOf(musicEl);
    musicEl.pause();
    musicEl.removeAttribute("src");
    musicEl.load();
    musicEl = null;
  }
  QOF.stopAmbientPad();

  var track = new Audio(url);
  musicEl = track;
  track.loop = !!loop;
  track.muted = muted;
  track.volume = 0;
  track.preload = "auto";
  track.addEventListener("error", function () {
    // Ignore an error from a track that has already been replaced.
    if (musicEl !== track) return;
    musicEl = null;
    QOF.startAmbientPad();
    QOF.setMusicVolume((QOF.MUSIC && QOF.MUSIC.volume) || 0.5, 1);
  }, { once: true });
  var playPromise = track.play();
  if (playPromise && playPromise.catch) {
    playPromise.catch(function () {
      // Autoplay blocked — will play on next user gesture
    });
  }
};

/** Stop current music track */
QOF.stopMusic = function () {
  QOF.stopAmbientPad();
  if (!musicEl) return;
  gsap.killTweensOf(musicEl);
  musicEl.pause();
  musicEl.currentTime = 0;
  musicEl.removeAttribute("src");
  musicEl.load();
  musicEl = null;
};
