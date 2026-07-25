/* ============================================================
   scene1.js — Opening cinematic
   1. Black screen → after 1s, ambient music begins
   2. Roses grow in a circle (stem → petals → bloom → shine)
   3. White tulips gather to form the letter R
   4. Crown descends from sky, half-rotates, sparkles, settles
   5. Phrase types word-by-word with glow + sparkles
   6. Everything freezes → confused emoji → CTA
   ============================================================ */

window.QOF = window.QOF || {};

var scene1State = { done: false, resolve: null };

QOF.getScene1State = function () { return scene1State; };

QOF.runScene1 = function (opts) {
  opts = opts || {};
  var skip = !!opts.skip;

  QOF.showScreen("scene1");

  var svg = document.getElementById("opening-svg");
  var gCircle = document.getElementById("g-circle");
  var gLetter = document.getElementById("g-letter");
  var gCrown = document.getElementById("g-crown");
  var gSparkles = document.getElementById("g-sparkles");
  var gLeavesBack = document.getElementById("g-leaves-back");
  var gLeavesFront = document.getElementById("g-leaves-front");

  var skipBtn = document.getElementById("skip-intro");
  if (QOF.hasSeenIntro()) skipBtn.classList.add("show");

  if (skip) {
    return QOF.sleep(QOF.TIMING.blackScreenMs).then(function () { buildInstant(gCircle, gLeavesBack, gLetter, gCrown); showCTA(); return waitCTA(); });
  }

  return QOF.sleep(QOF.TIMING.blackScreenMs).then(function () {
    // start ambient music
    var music = QOF.MUSIC;
    if (music.scene1) {
      QOF.loadMusicTrack(music.scene1, true);
      QOF.setMusicVolume(music.volume, 3);
    } else {
      QOF.startAmbientPad();
      QOF.setMusicVolume(0.6, 3);
    }
    QOF.SFX.whoosh();
    return growRoseCircle(gCircle, gLeavesBack, gLeavesFront, gSparkles);
  }).then(function () {
    return growLetterR(gLetter);
  }).then(function () {
    return descendCrown(gCrown, gSparkles);
  }).then(function () {
    return typePhrase();
  }).then(function () {
    freezeScene();
    return QOF.sleep(1200);
  }).then(function () {
    return showFreezeMoment();
  }).then(function () {
    showCTA();
    return waitCTA();
  });
};

QOF.resolveScene1 = function () { scene1State.done = true; if (scene1State.resolve) scene1State.resolve(); };

function waitCTA() { return new Promise(function (resolve) { scene1State.resolve = resolve; }); }

/* ---- Phase 1: roses in a circle ---- */
function growRoseCircle(gCircle, gLeavesBack, gLeavesFront, gSparkles) {
  var count = 14, ringR = 170;
  var roses = [];

  for (var i = 0; i < count; i++) {
    var angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    var x = Math.cos(angle) * ringR;
    var y = Math.sin(angle) * ringR;
    var variant = i % 3;
    var scale = 0.85 + (i % 3) * 0.12;

    // Keep positioning and swaying on separate SVG groups.  Animating a CSS
    // rotation on the same element as its SVG translate can reset the
    // translate in some browsers, which made the opening roses appear to
    // disappear after they had grown.
    var wrap = QOF.group(x, y, 0.001, gCircle);
    wrap.setAttribute("class", "rose-wrap");
    wrap.setAttribute("data-angle", angle);
    var sway = QOF.group(0, 0, 1, wrap);
    sway.setAttribute("class", "rose-sway");

    var stemLen = 26 + (i % 3) * 6;
    var stemPath = QOF.el("path", {
      d: "M0," + stemLen + " Q " + (Math.sin(angle) * 4) + "," + (stemLen / 2) + " 0,0",
      stroke: "#2f5a3a", "stroke-width": 3, fill: "none", "stroke-linecap": "round",
      "stroke-dasharray": stemLen + 4, "stroke-dashoffset": stemLen + 4,
    }, sway);
    wrap._stem = stemPath;

    var leafAngle = (angle * 180 / Math.PI) + (i % 2 ? 40 : -40);
    var leaf = QOF.makeLeaf({ x: x, y: y + stemLen * 0.55, size: 16, rotate: leafAngle, color: "#356a44" });
    leaf.style.opacity = 0;
    gLeavesBack.appendChild(leaf);
    wrap._leaf = leaf;

    sway.appendChild(QOF.makeRose({ size: 28 * scale, variant: variant }));
    roses.push({ wrap: wrap, sway: sway, stemPath: stemPath, leaf: leaf, stemLen: stemLen, x: x, y: y });
  }

  // grow them sequentially
  var chain = Promise.resolve();
  roses.forEach(function (r, i) {
    chain = chain.then(function () {
      gsap.to(r.stemPath, { attr: { "stroke-dashoffset": 0 }, duration: 0.5, ease: "power2.out" });
      gsap.to(r.leaf, { opacity: 0.9, duration: 0.4, delay: 0.2 });
      if (i % 2 === 0) QOF.SFX.bloom();
      gsap.to(r.wrap, {
        attr: { transform: "translate(" + r.x + "," + r.y + ") scale(1)" },
        duration: 0.9, ease: "back.out(1.4)", delay: 0.2,
      });
      return QOF.sleep(55);
    });
  });

  return chain.then(function () { return QOF.sleep(320); }).then(function () {
    // sparkles
    for (var i = 0; i < roses.length; i += 2) {
      (function (r, idx) {
        var sp = QOF.makeSparkle({ size: 7, x: r.x + (Math.random() - 0.5) * 16, y: r.y - 8 + (Math.random() - 0.5) * 16 });
        sp.style.opacity = 0;
        gSparkles.appendChild(sp);
        gsap.fromTo(sp, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.4, delay: idx * 0.05, ease: "back.out(2)" });
        gsap.to(sp, { opacity: 0.6, duration: 0.6, delay: 0.5 + idx * 0.05, yoyo: true, repeat: -1 });
      })(roses[i], i);
    }
    // Wind sway is applied to the inner group only, preserving the outer
    // group's translate in every browser.
    roses.forEach(function (r, i) {
      gsap.to(r.sway, {
        rotation: (i % 2 ? 2 : -2), duration: 3 + (i % 3), ease: "sine.inOut", yoyo: true, repeat: -1,
        svgOrigin: "0 " + r.stemLen,
      });
    });
  });
}

/* ---- Phase 2: tulips forming R ---- */
function growLetterR(gLetter) {
  var rPoints = letterRPoints();
  var tulips = [];

  for (var i = 0; i < rPoints.length; i++) {
    var pt = rPoints[i];
    var wrap = QOF.group(pt.x, pt.y, 0.001, gLetter);
    wrap.setAttribute("class", "tulip-wrap");
    wrap.appendChild(QOF.makeTulip({ size: 22, variant: i % 3 }));
    tulips.push({ wrap: wrap, pt: pt });
  }

  var chain = Promise.resolve();
  tulips.forEach(function (t, i) {
    chain = chain.then(function () {
      gsap.to(t.wrap, {
        attr: { transform: "translate(" + t.pt.x + "," + t.pt.y + ") scale(1)" },
        duration: 0.6, ease: "back.out(1.5)",
      });
      if (i % 3 === 0) QOF.SFX.bloom();
      return QOF.sleep(35);
    });
  });

  return chain.then(function () { return QOF.sleep(300); }).then(function () {
    tulips.forEach(function (t, i) {
      gsap.to(t.wrap, {
        rotation: (i % 2 ? 1.5 : -1.5), duration: 2.6 + (i % 3), ease: "sine.inOut", yoyo: true, repeat: -1,
        transformOrigin: t.pt.x + "px " + (t.pt.y + 12) + "px",
      });
    });
  });
}

function letterRPoints() {
  var pts = [];
  var h = 150, w = 100, left = -w / 2, top = -h / 2, cy = 0;
  var i;
  // stem
  for (i = 0; i < 7; i++) { var t = i / 6; pts.push({ x: left, y: top + t * h }); }
  // top
  for (i = 1; i < 4; i++) { var t2 = i / 4; pts.push({ x: left + t2 * w * 0.6, y: top }); }
  // bowl
  var bowlCx = left + w * 0.3, bowlRx = w * 0.35;
  for (i = 0; i < 6; i++) { var a = -Math.PI / 2 + (i / 5) * Math.PI; pts.push({ x: bowlCx + Math.cos(a) * bowlRx, y: top + h * 0.28 + Math.sin(a) * (h * 0.28) }); }
  // mid
  pts.push({ x: left + w * 0.28, y: cy });
  // leg
  for (i = 1; i <= 5; i++) { var t3 = i / 5; pts.push({ x: left + w * 0.28 + t3 * (w * 0.55), y: cy + t3 * (h * 0.5) }); }
  return pts.map(function (p) { return { x: p.x + (Math.random() - 0.5) * 4, y: p.y + (Math.random() - 0.5) * 4 }; });
}

/* ---- Phase 3: crown descends ---- */
function descendCrown(gCrown, gSparkles) {
  var crown = QOF.makeCrown({ size: 70 });
  crown.setAttribute("transform", "translate(0,-380) scale(1) rotate(-180)");
  crown.style.opacity = 0;
  gCrown.appendChild(crown);

  return QOF.sleep(180).then(function () {
    gsap.to(crown, { opacity: 1, duration: 0.35, ease: "power2.out" });
    return new Promise(function (resolve) {
      gsap.to(crown, {
        attr: { transform: "translate(0,-200) scale(1) rotate(0)" },
        duration: 1.1, ease: "power3.out",
        onComplete: function () { QOF.SFX.crownLand(); resolve(); },
      });
    });
  }).then(function () { return QOF.sleep(70); }).then(function () {
    for (var i = 0; i < 8; i++) {
      (function (idx) {
        var sp = QOF.makeSparkle({ size: 8, x: (Math.random() - 0.5) * 70, y: -200 + (Math.random() - 0.5) * 50 });
        sp.style.opacity = 0; gSparkles.appendChild(sp);
        gsap.fromTo(sp, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.5, delay: idx * 0.06, ease: "back.out(2)" });
        gsap.to(sp, { opacity: 0, duration: 1, delay: 0.5 });
      })(i);
    }
    gsap.to(crown, { attr: { transform: "translate(0,-195) scale(1) rotate(0)" }, duration: 0.5, ease: "elastic.out(1, 0.5)" });
    return QOF.sleep(320);
  });
}

/* ---- Phase 4: typed phrase ---- */
function typePhrase() {
  var box = document.getElementById("opening-text");
  box.classList.add("show");
  var words = QOF.OPENING_PHRASE.split(" ");
  var chain = Promise.resolve();
  words.forEach(function (w, i) {
    chain = chain.then(function () {
      var span = document.createElement("span");
      span.className = "word"; span.textContent = w;
      box.appendChild(span);
      if (i < words.length - 1) box.appendChild(document.createTextNode(" "));
      gsap.to(span, { opacity: 1, filter: "blur(0px)", duration: 0.5, ease: "power2.out" });
      if (i % 2 === 0) QOF.SFX.type();
      return QOF.sleep(120);
    });
  });
  return chain.then(function () { return QOF.sleep(300); });
}

/* ---- Freeze ---- */
function freezeScene() {
  var scene = document.getElementById("scene1");
  scene.querySelectorAll(".rose-wrap, .rose-sway, .tulip-wrap, .crown").forEach(function (el) { gsap.killTweensOf(el); });
  QOF.SFX.whoosh();
}

/* ---- Confused emoji moment ---- */
function showFreezeMoment() {
  var fm = document.getElementById("freeze-moment");
  fm.hidden = false;
  fm.classList.add("show");
  var line = document.getElementById("freeze-line");
  var text = QOF.FREEZE_LINE;
  line.textContent = "";
  var chain = Promise.resolve();
  for (var i = 0; i < text.length; i++) {
    (function (ch, idx) {
      chain = chain.then(function () {
        line.textContent += ch;
        if (idx % 3 === 0) QOF.SFX.type();
        return QOF.sleep(45);
      });
    })(text[i], i);
  }
  return chain.then(function () { QOF.haptic(20); return QOF.sleep(900); });
}

/* ---- CTA ---- */
function showCTA() {
  var cta = document.getElementById("cta-discover");
  cta.hidden = false;
  requestAnimationFrame(function () { cta.classList.add("show"); });
}

/* ---- Instant (skip) ---- */
function buildInstant(gCircle, gLeavesBack, gLetter, gCrown) {
  var count = 14, ringR = 170;
  for (var i = 0; i < count; i++) {
    var angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    var x = Math.cos(angle) * ringR, y = Math.sin(angle) * ringR;
    var wrap = QOF.group(x, y, 1, gCircle);
    QOF.el("path", { d: "M0,26 Q " + (Math.sin(angle) * 4) + ",13 0,0", stroke: "#2f5a3a", "stroke-width": 3, fill: "none" }, wrap);
    wrap.appendChild(QOF.makeRose({ size: 28, variant: i % 3 }));
  }
  letterRPoints().forEach(function (pt) {
    var wrap = QOF.group(pt.x, pt.y, 1, gLetter);
    wrap.appendChild(QOF.makeTulip({ size: 22 }));
  });
  var crown = QOF.makeCrown({ size: 70 });
  crown.setAttribute("transform", "translate(0,-195)");
  gCrown.appendChild(crown);
  var box = document.getElementById("opening-text");
  box.classList.add("show"); box.textContent = QOF.OPENING_PHRASE;
}
