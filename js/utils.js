/* ============================================================
   utils.js — Haptics, toasts, helpers, autosave
   (Global namespace pattern — no import/export)
   ============================================================ */

window.QOF = window.QOF || {};

/* ---------- Haptics ---------- */
QOF.haptic = function (pattern = 10) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
};

/* ---------- Toast ---------- */
QOF.showToast = function (message, duration = 2600) {
  const layer = document.getElementById("toast-layer");
  if (!layer) return;
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = message;
  layer.appendChild(t);
  requestAnimationFrame(() => t.classList.add("show"));
  setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => t.remove(), 700);
  }, duration);
};

/* ---------- sleep ---------- */
QOF.sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

/* ---------- random helpers ---------- */
QOF.rand = function (min, max) { return min + Math.random() * (max - min); };
QOF.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };

/* ---------- Autosave ---------- */
QOF.SAVE_KEY = "queenOfFlowers_save_v1";

QOF.saveProgress = function (state) {
  try {
    localStorage.setItem(QOF.SAVE_KEY, JSON.stringify(Object.assign({}, state, { ts: Date.now() })));
  } catch (e) {}
};

QOF.loadProgress = function () {
  try {
    const raw = localStorage.getItem(QOF.SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) { return null; }
};

QOF.clearProgress = function () {
  try { localStorage.removeItem(QOF.SAVE_KEY); } catch (e) {}
};

QOF.hasSeenIntro = function () {
  const s = QOF.loadProgress();
  return !!(s && s.seenIntro);
};

/* ---------- DOM helpers ---------- */
QOF.showScreen = function (id) {
  document.querySelectorAll(".screen").forEach(function (s) {
    s.classList.remove("active");
    s.classList.add("hidden-fade");
  });
  const el = document.getElementById(id);
  el.classList.remove("hidden-fade");
  el.hidden = false;
  void el.offsetWidth; // force reflow
  el.classList.add("active");
};

QOF.hideEl = function (el) { if (el) el.hidden = true; };
QOF.showEl = function (el) { if (el) el.hidden = false; };

/* ---------- Flash layer ---------- */
QOF.flash = function (opts) {
  opts = opts || {};
  const color = opts.color || "#fff";
  const peak = opts.peak != null ? opts.peak : 0.9;
  const dur = opts.dur || 800;
  const fl = document.getElementById("flash-layer");
  if (!fl) return;
  fl.style.background = color;
  gsap.fromTo(fl, { opacity: 0 }, { opacity: peak, duration: dur / 1000 / 2, yoyo: true, repeat: 1, ease: "power2.inOut" });
};

/* ---------- Lens flare (cinematic sparkle on key moments) ---------- */
QOF.lensFlare = function (opts) {
  opts = opts || {};
  const fl = document.getElementById("lens-flare");
  if (!fl) return;
  // reset
  fl.classList.remove("fire");
  void fl.offsetWidth;
  // optional offset
  if (opts.x != null) fl.style.left = opts.x + "px";
  if (opts.y != null) fl.style.top  = opts.y + "px";
  fl.classList.add("fire");
};

/* ---------- Chromatic aberration (toggle) ---------- */
QOF.toggleChroma = function (on) {
  const ch = document.getElementById("chroma-layer");
  if (!ch) return;
  ch.classList.toggle("on", !!on);
};

/* ---------- Petal transition (Scene 1 -> 2) ---------- */
QOF.petalTransition = async function () {
  const layer = document.getElementById("transition-layer");
  const colors = ["#d63748", "#ffb0b6", "#a51f2e", "#f3ecf4", "#ffffff"];
  const count = window.innerWidth < 600 ? 36 : 64;
  const petals = [];
  for (let i = 0; i < count; i++) {
    const p = document.createElement("div");
    p.className = "transition-petal";
    const size = QOF.rand(10, 26);
    p.style.width = size + "px";
    p.style.height = (size * 1.2) + "px";
    p.style.background = QOF.pick(colors);
    p.style.borderRadius = "60% 60% 60% 60% / 70% 70% 40% 40%";
    p.style.left = QOF.rand(-10, 110) + "%";
    p.style.top = QOF.rand(-10, 110) + "%";
    p.style.opacity = "0";
    p.style.filter = "blur(" + QOF.rand(0, 2) + "px)";
    p.style.boxShadow = "0 0 8px rgba(0,0,0,0.3)";
    layer.appendChild(p);
    petals.push(p);
  }
  await new Promise(function (resolve) {
    gsap.to(petals, {
      opacity: 1, duration: 0.3,
      stagger: { each: 0.008, from: "random" },
    });
    gsap.to(petals, {
      scale: QOF.rand(8, 16), duration: 1.2, ease: "power2.in",
      stagger: { each: 0.01, from: "random" },
      x: function () { return QOF.rand(-300, 300); },
      y: function () { return QOF.rand(-300, 300); },
      rotation: function () { return QOF.rand(-720, 720); },
      opacity: 0, delay: 0.3, onComplete: resolve,
    });
  });
  QOF.flash({ peak: 1, dur: 500 });
  petals.forEach(function (p) { p.remove(); });
};
