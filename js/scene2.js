/* ============================================================
   scene2.js — The Game (v2 — uses upgraded SVG library)
   - Sad royal rose character (breathing, tears, petal drops)
   - Realistic glass heart (cracks, weak pulse, heals with bandages)
   - Floating flowers (tap → question)
   - Question flow + bandage mechanics
   - Lens flare / chromatic aberration on key moments
   Global namespace pattern.
   ============================================================ */

window.QOF = window.QOF || {};

var state = {
  heal: 0, bandages: 0, qIndex: 0, activeFloater: null,
  queenNodes: null, heartNodes: null, floaters: [],
  bandageWarnTimer: null, started: false, endingTriggered: false, restored: false,
  crackSlots: [], // positions of cracks on the heart
};

QOF.getScene2State = function () { return state; };

/* ============================================================
   ENTRY
   ============================================================ */
QOF.runScene2 = function () {
  restoreProgress();
  QOF.showScreen("scene2");
  QOF.setBackgroundMood("calm");

  buildQueen();
  buildHeart();
  buildFloaters();
  wireBandageHand();
  updateGameHud();
  restoreVisualProgress();

  if (!state.started) {
    var music = QOF.MUSIC;
    if (music.scene2_first) {
      QOF.loadMusicTrack(music.scene2_first, true);
      QOF.setMusicVolume(music.volume, 3);
    } else {
      QOF.startAmbientPad();
      QOF.setMusicVolume(0.5, 3);
    }
    state.started = true;
  }

  return QOF.sleep(800).then(function () {
    if (state.heal > 0 || state.bandages > 0 || state.qIndex > 0) {
      QOF.showToast("تمت استعادة تقدّمك في الحديقة الملكية", 2600);
      return QOF.sleep(500);
    }
    return runIntroNotes();
  }).then(function () {
    if (state.heal >= QOF.HEAL_STEPS) {
      triggerHappyEnding();
      return;
    }
    enableFloaters();
  });
};

function restoreProgress() {
  if (state.restored) return;
  state.restored = true;
  var saved = QOF.loadProgress();
  if (!saved || saved.finished) return;
  state.heal = Math.max(0, Math.min(QOF.HEAL_STEPS, Number(saved.heal) || 0));
  state.bandages = Math.max(0, Math.min(1, Number(saved.bandages) || 0));
  state.qIndex = Math.max(0, Math.min(QOF.QUESTIONS.length - 1, Number(saved.qIndex) || 0));
}

function persistProgress() {
  QOF.saveProgress({ seenIntro: true, heal: state.heal, bandages: state.bandages, qIndex: state.qIndex });
}

function restoreVisualProgress() {
  if (state.heal > 0) {
    for (var i = 0; i < state.heal; i++) stickBandageOnHeart(i);
    QOF.updateQueenMood(state.heal / QOF.HEAL_STEPS);
    heartbeatLoop();
  }
  if (state.bandages > 0) {
    var hand = document.getElementById("bandage-hand");
    var svg = prepareBandageSvg(hand);
    svg.appendChild(QOF.makeBandage());
    hand.hidden = false;
    gsap.set(hand, { opacity: 1, scale: 1, y: 0 });
  }
}

/* ============================================================
   QUEEN ROSE
   ============================================================ */
function buildQueen() {
  var svg = document.getElementById("queen-rose");
  svg.innerHTML = "";
  // The SVG already has <defs> from index.html; makeQueenRose will register its
  // own radial gradients inside.
  var queen = QOF.makeQueenRose({ host: svg });
  svg.appendChild(queen);

  state.queenNodes = {
    root: queen,
    head: queen.querySelector(".queen-head"),
    crown: queen.querySelector(".queen-crown"),
    stem: queen.querySelector(".queen-stem"),
    tear: queen.querySelector(".queen-tear"),
    tearGlow: queen.querySelector(".queen-tear-glow"),
    roseInner: queen.querySelector(".rose"),
  };

  // breathing — slight rotation, like a real flower in a breeze
  gsap.to(queen, { rotation: 1.4, duration: 4.8, ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "center bottom" });
  gsap.to(state.queenNodes.head, { rotation: "+=2.2", duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "center bottom" });
  gsap.to(state.queenNodes.crown, { y: "+=1.5", duration: 3.0, ease: "sine.inOut", yoyo: true, repeat: -1 });

  // tear glow breathing
  if (state.queenNodes.tearGlow) {
    gsap.to(state.queenNodes.tearGlow, { attr: { r: 7 }, duration: 2.2, ease: "sine.inOut", yoyo: true, repeat: -1 });
  }

  scheduleTear();
  schedulePetalDrop();
}

function scheduleTear() {
  setTimeout(function () { dropTear(); scheduleTear(); }, QOF.rand(5000, 9000));
}

function dropTear() {
  if (!state.queenNodes || state.heal >= QOF.HEAL_STEPS) return;
  var tear = state.queenNodes.tear;
  var glow = state.queenNodes.tearGlow;
  QOF.SFX.tear();
  if (glow) gsap.fromTo(glow, { opacity: 0, attr: { cy: -120 } }, { opacity: 0.9, attr: { cy: -90 }, duration: 0.2 });
  gsap.fromTo(tear, { attr: { cy: -122 }, opacity: 0 }, {
    attr: { cy: -60 }, opacity: 1, duration: 0.5, ease: "power2.in",
    onComplete: function () {
      gsap.to(tear, { attr: { cy: 20 }, opacity: 0, duration: 1.4, ease: "power1.in",
        onComplete: function () { if (glow) gsap.to(glow, { opacity: 0, duration: 0.4 }); }
      });
    }
  });
}

function schedulePetalDrop() {
  setTimeout(function () { dropPetal(); schedulePetalDrop(); }, QOF.rand(7000, 12000));
}

function dropPetal() {
  if (!state.queenNodes || state.heal >= QOF.HEAL_STEPS) return;
  var head = state.queenNodes.head;
  var rect = head.getBoundingClientRect();
  var petal = document.createElement("div");
  var color = QOF.pick(["#a51f2e", "#7c1422", "#5e0d18", "#d63748"]);
  petal.style.cssText = "position:fixed;left:" + (rect.left + rect.width / 2) + "px;top:" + (rect.top + rect.height * 0.3) + "px;width:14px;height:18px;background:radial-gradient(ellipse at 30% 30%, #ff8a96, " + color + " 70%);border-radius:60% 60% 60% 60%/70% 70% 40% 40%;opacity:0.9;z-index:5;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,0.5);";
  document.body.appendChild(petal);
  gsap.to(petal, { y: window.innerHeight * 0.5, x: QOF.rand(-40, 40), rotation: QOF.rand(-180, 180), opacity: 0, duration: 3.5, ease: "sine.in", onComplete: function () { petal.remove(); } });
}

QOF.updateQueenMood = function (progress) {
  if (!state.queenNodes) return;
  var head = state.queenNodes.head, crown = state.queenNodes.crown, stem = state.queenNodes.stem;
  var droopAngle = 38 * (1 - progress);
  gsap.to(head, { rotation: -droopAngle, duration: 1.5, ease: "power2.out", transformOrigin: "center bottom" });
  gsap.to(stem, { attr: { d: stemPathForProgress(progress) }, duration: 1.5, ease: "power2.out" });
  var crownAngle = -14 * (1 - progress);
  gsap.to(crown, { rotation: crownAngle, duration: 1.5, transformOrigin: "center center" });
  gsap.to(crown, { filter: "brightness(" + (1 + progress * 0.8) + ") drop-shadow(0 0 " + (4 + progress * 14) + "px rgba(231,198,106," + (0.3 + progress * 0.5) + "))", duration: 1.5 });
};

function stemPathForProgress(p) {
  var b = (1 - p);
  return "M0,90 C " + (4 * b) + ",40 " + (-6 * b) + ",-10 0," + (-60 + p * 10) + " C " + (6 * b) + "," + (-100 + p * 20) + " " + (14 * b) + "," + (-120 + p * 25) + " 24," + (-130 + p * 30);
}

/* ============================================================
   BROKEN GLASS HEART (uses QOF.makeHeart v2)
   ============================================================ */
function buildHeart() {
  var svg = document.getElementById("heart-svg");
  // Keep the gradient/filter definitions declared in index.html. Clearing the
  // whole SVG also cleared heartGlass/heartCore, leaving the heart unpainted.
  Array.prototype.slice.call(svg.children).forEach(function (child) {
    if (child.tagName.toLowerCase() !== "defs") child.remove();
  });

  var heartGroup = QOF.makeHeart({ brokenness: 1.0 });
  svg.appendChild(heartGroup);

  // pre-defined crack slot positions so we can attach bandages to them
  state.crackSlots = [
    { x: -38, y: -50 },
    { x:  38, y: -50 },
    { x: -28, y:  20 },
    { x:  28, y:  20 },
  ];

  state.heartNodes = {
    svg: svg,
    root: heartGroup,
    halo: heartGroup.querySelector(".heart-halo"),
    body: heartGroup.querySelector(".heart-body"),
    innerPulse: heartGroup.querySelector(".heart-inner-pulse"),
    coreGlow: heartGroup.querySelector(".heart-core-glow"),
    cracksG: heartGroup.querySelector(".heart-cracks"),
  };

  // initial pulse
  heartbeatLoop();
}

function heartbeatLoop() {
  if (!state.heartNodes) return;
  var pulse = state.heartNodes.innerPulse;
  var glow = state.heartNodes.coreGlow;
  var halo = state.heartNodes.halo;
  var progress = state.heal / QOF.HEAL_STEPS;
  var strength = 0.15 + progress * 0.7;
  var rate = 1.6 - progress * 0.5; // seconds between beats

  gsap.killTweensOf(pulse);
  gsap.killTweensOf(glow);
  // breathing: subtle scale + opacity
  gsap.to(pulse, {
    scale: 0.9 + progress * 0.4, transformOrigin: "center",
    duration: rate, ease: "sine.inOut", yoyo: true, repeat: -1,
  });
  gsap.to(glow, {
    scale: 0.9 + progress * 0.3, transformOrigin: "center",
    duration: rate, ease: "sine.inOut", yoyo: true, repeat: -1,
  });

  // strong beat (visible flash) every cycle
  gsap.timeline({ repeat: -1, repeatDelay: rate })
    .to([pulse, glow], { opacity: strength, duration: 0.18, ease: "power2.out",
      onStart: function () { if (progress > 0.05) QOF.SFX.heartbeat(progress > 0.6); } })
    .to([pulse, glow], { opacity: strength * 0.4, duration: 0.45, ease: "power2.in" });

  if (halo) gsap.to(halo, { attr: { opacity: 0.3 + progress * 0.55, r: 130 + progress * 30 }, duration: 1.5 });
}

/* ============================================================
   FLOATING FLOWERS
   ============================================================ */
function buildFloaters() {
  var wrap = document.getElementById("floaters");
  wrap.innerHTML = "";
  state.floaters = [];
  for (var i = 0; i < 5; i++) {
    var type = QOF.randomFloaterType();
    var result = QOF.makeFloater(type, i);
    var f = document.createElement("div");
    f.className = "floater"; f.dataset.idx = i;
    f.style.left = QOF.rand(8, 78) + "%";
    f.style.top = QOF.rand(20, 75) + "%";
    var svgEl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svgEl.setAttribute("viewBox", "-30 -30 60 60");
    svgEl.appendChild(result.svg);
    f.appendChild(svgEl);
    wrap.appendChild(f);
    gsap.to(f, { x: "+=" + QOF.rand(-20, 20), y: "+=" + QOF.rand(-20, 20), duration: QOF.rand(6, 10), ease: "sine.inOut", yoyo: true, repeat: -1 });
    if (result.wobble !== false) {
      gsap.to(result.svg, { rotation: QOF.rand(-15, 15), duration: QOF.rand(3, 5), ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "center" });
    }
    if (result.breathe !== false) {
      gsap.to(result.svg, { scale: 1.08, duration: QOF.rand(2.5, 4), ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "center" });
    }
    state.floaters.push({ el: f, svg: result.svg });
  }
}

function enableFloaters() {
  state.floaters.forEach(function (item) {
    item.el.addEventListener("click", onFloaterClick);
    gsap.to(item.el, { scale: 1.06, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: -1 });
  });
}

function onFloaterClick(e) {
  var f = e.currentTarget;
  if (state.activeFloater) return;
  QOF.SFX.tap(); QOF.haptic(15);
  state.activeFloater = f;
  gsap.killTweensOf(f);
  var rect = f.getBoundingClientRect();
  var targetX = window.innerWidth / 2 - rect.left - rect.width / 2;
  var targetY = window.innerHeight / 2 - rect.top - rect.height / 2 - 40;
  gsap.to(f, { x: targetX, y: targetY, scale: 2.2, duration: 0.8, ease: "back.out(1.2)" });
  state.floaters.forEach(function (item) { if (item.el !== f) gsap.to(item.el, { opacity: 0.2, filter: "blur(6px)", duration: 0.6 }); });
  gsap.to([".queen-wrap", ".heart-wrap"], { filter: "blur(4px)", opacity: 0.6, duration: 0.6 });
  QOF.sleep(400).then(function () { return askCurrentQuestion(f); });
}

/* ============================================================
   QUESTIONS
   ============================================================ */
function askCurrentQuestion(floaterEl) {
  var q = QOF.QUESTIONS[state.qIndex];
  if (!q) return;
  var overlay = document.getElementById("question-overlay");
  var qText = document.getElementById("question-text");
  var answersEl = document.getElementById("answers");
  var feedback = document.getElementById("answer-feedback");
  var talkingRose = document.getElementById("talking-rose");

  talkingRose.innerHTML = "";
  talkingRose.appendChild(QOF.makeRose({ size: 26, variant: 1, host: talkingRose }));
  qText.textContent = "";
  answersEl.innerHTML = "";
  feedback.hidden = true;
  overlay.hidden = false;
  requestAnimationFrame(function () { overlay.classList.add("show"); });

  return QOF.sleep(500).then(function () {
    return typeText(qText, q.text, 35);
  }).then(function () {
    gsap.to(talkingRose.firstChild, { rotation: 4, duration: 0.3, yoyo: true, repeat: 6, transformOrigin: "center" });
    var chain = Promise.resolve();
    q.answers.forEach(function (ans) {
      chain = chain.then(function () {
        var b = document.createElement("button");
        b.className = "answer-btn"; b.textContent = ans.text;
        b.addEventListener("click", function () { onAnswer(b, ans, q, floaterEl, answersEl, feedback); });
        answersEl.appendChild(b);
        gsap.from(b, { opacity: 0, y: 10, duration: 0.4, ease: "power2.out" });
        return QOF.sleep(120);
      });
    });
    return chain;
  });
}

function typeText(targetEl, text, speed) {
  speed = speed || 35;
  targetEl.textContent = "";
  var chain = Promise.resolve();
  for (var i = 0; i < text.length; i++) {
    (function (ch, idx) {
      chain = chain.then(function () {
        targetEl.textContent += ch;
        if (ch !== " " && idx % 2 === 0) QOF.SFX.type();
        return QOF.sleep(speed);
      });
    })(text[i], i);
  }
  return chain;
}

function onAnswer(btn, ans, q, floaterEl, answersEl, feedback) {
  answersEl.querySelectorAll(".answer-btn").forEach(function (b) { b.disabled = true; });

  if (ans.correct) {
    QOF.SFX.correct(); QOF.haptic([10, 30, 10]);
    btn.classList.add("correct");
    gsap.to(floaterEl, { rotation: 8, duration: 0.1, yoyo: true, repeat: 5, transformOrigin: "center" });
    flyPetalsFrom(floaterEl);
    feedback.hidden = false;
    typeText(feedback, q.correctMsg, 25);

    if (q.isFinal) {
      setTimeout(function () {
        closeQuestion().then(function () {
          showMaybeIntermediate().then(function () {
            grantBandage().then(function () {
              QOF.sleep(600).then(function () { triggerHappyEnding(); });
            });
          });
        });
      }, 800);
      return;
    }

    setTimeout(function () {
      closeQuestion().then(function () {
        state.qIndex++;
        persistProgress();
        grantBandage().then(function () {
          resetFloaterVisual(floaterEl);
          state.activeFloater = null;
        });
      });
    }, 800);
  } else {
    // «أبدًا» is a terminal choice, not an ordinary wrong answer.  Cut the
    // music immediately, then move straight into its cinematic message.
    if (ans.terminal === "sad") {
      QOF.stopMusic();
      QOF.haptic([20, 40, 20]);
      btn.classList.add("wrong");
      gsap.to(floaterEl, { rotation: -5, opacity: 0.45, duration: 0.7, ease: "power2.in" });
      setTimeout(function () { closeQuestion().then(function () { triggerSadEnding(); }); }, 450);
      return;
    }

    QOF.SFX.wrong(); QOF.haptic([20, 40, 20]);
    btn.classList.add("wrong");
    feedback.hidden = false;
    feedback.textContent = q.wrongMsg || "";
    gsap.to(floaterEl, { x: "+=8", duration: 0.08, yoyo: true, repeat: 5 });

    setTimeout(function () {
      answersEl.querySelectorAll(".answer-btn").forEach(function (b) { b.disabled = false; });
      btn.disabled = true;
      feedback.hidden = true;
    }, 1600);
  }
}

function closeQuestion() {
  var overlay = document.getElementById("question-overlay");
  overlay.classList.remove("show");
  return QOF.sleep(700).then(function () {
    overlay.hidden = true;
    gsap.to([".queen-wrap", ".heart-wrap"], { filter: "blur(0px)", opacity: 1, duration: 0.6 });
  });
}

function resetFloaterVisual(f) {
  state.floaters.forEach(function (item) { gsap.to(item.el, { opacity: 1, filter: "blur(0px)", duration: 0.6 }); });
  gsap.to(f, { scale: 1, x: 0, y: 0, duration: 0.6, ease: "power2.out",
    onComplete: function () { gsap.to(f, { x: "+=" + QOF.rand(-20, 20), y: "+=" + QOF.rand(-20, 20), duration: QOF.rand(6, 10), ease: "sine.inOut", yoyo: true, repeat: -1 }); },
  });
}

/* ============================================================
   BANDAGE
   ============================================================ */
function wireBandageHand() {
  var heart = document.getElementById("heart-wrap");
  heart.addEventListener("click", function () { if (state.bandages > 0) useBandage(); });
  var hand = document.getElementById("bandage-hand");
  hand.addEventListener("click", function () { if (state.bandages > 0) useBandage(); });
}

function grantBandage() {
  state.bandages++;
  persistProgress();
  var hand = document.getElementById("bandage-hand");
  var svg = prepareBandageSvg(hand);
  svg.appendChild(QOF.makeBandage());
  hand.hidden = false;
  gsap.fromTo(hand, { opacity: 0, y: 40, scale: 0.6 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: "back.out(1.6)" });
  QOF.showToast("ضمادة جديدة في يدكِ — المسِ القلب لتضعيها");
  if (state.bandageWarnTimer) clearTimeout(state.bandageWarnTimer);
  state.bandageWarnTimer = setTimeout(function () {
    if (state.bandages > 0) {
      gsap.to(state.heartNodes.root, { scale: 1.04, duration: 0.2, yoyo: true, repeat: 3, transformOrigin: "center" });
      QOF.SFX.heartbeat(false);
      QOF.showToast("يبدو أن القلب ما زال ينتظر ضمادته…", 3200);
    }
  }, QOF.TIMING.bandageWaitWarnMs);
  return QOF.sleep(100);
}

function prepareBandageSvg(hand) {
  var svg = document.getElementById("bandage-svg");
  if (!svg) {
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.id = "bandage-svg";
    svg.setAttribute("viewBox", "-40 -28 80 56");
    hand.appendChild(svg);
  }
  Array.prototype.slice.call(svg.children).forEach(function (child) {
    if (child.tagName.toLowerCase() !== "defs") child.remove();
  });
  return svg;
}

function useBandage() {
  if (state.bandages <= 0) return;
  state.bandages--;
  persistProgress();
  if (state.bandageWarnTimer) clearTimeout(state.bandageWarnTimer);

  var hand = document.getElementById("bandage-hand");
  var heartRect = document.getElementById("heart-wrap").getBoundingClientRect();
  var handRect = hand.getBoundingClientRect();
  var flyer = hand.cloneNode(true);
  flyer.style.position = "fixed";
  flyer.style.left = handRect.left + "px";
  flyer.style.top = handRect.top + "px";
  flyer.style.width = handRect.width + "px";
  flyer.style.zIndex = "25";
  flyer.style.pointerEvents = "none";
  document.body.appendChild(flyer);

  gsap.to(flyer, {
    left: heartRect.left + heartRect.width / 2 - handRect.width / 2,
    top: heartRect.top + heartRect.height / 2 - handRect.height / 2,
    scale: 0.5, duration: 0.7, ease: "power2.in",
    onComplete: function () {
      flyer.remove();
      QOF.SFX.bandageStick(); QOF.SFX.heal();
      QOF.flash({ color: "#ffd0d4", peak: 0.3, dur: 500 });
      QOF.haptic([10, 20, 10]);
      stickBandageOnHeart(state.heal);
      if (state.bandages <= 0) gsap.to(hand, { opacity: 0, scale: 0.6, duration: 0.4, onComplete: function () { hand.hidden = true; } });
      healStep();
    },
  });
}

/** place a glowing bandage sticker on the heart at a pre-defined slot */
function stickBandageOnHeart(slotIdx) {
  slotIdx = slotIdx == null ? 0 : slotIdx;
  var svg = document.getElementById("heart-svg");
  var slot = state.crackSlots[slotIdx] || { x: 0, y: 0 };
  var ox = slot.x + QOF.rand(-3, 3);
  var oy = slot.y + QOF.rand(-3, 3);
  var rot = QOF.rand(-20, 20);
  var g = QOF.group(0, 0, 1, svg);
  g.setAttribute("opacity", "0");
  g.setAttribute("transform", "translate(" + ox + "," + oy + ") rotate(" + rot + ") scale(0.5)");

  // soft halo
  QOF.el("circle", { cx: 0, cy: 0, r: 24, fill: "url(#bandageHalo)", opacity: 0.7 }, g);
  // shadow
  QOF.el("rect", { x: -22, y: -8, width: 44, height: 16, rx: 6, fill: "#000", opacity: 0.3, transform: "translate(0,2)" }, g);
  // body
  QOF.el("rect", { x: -22, y: -8, width: 44, height: 16, rx: 6, fill: "url(#bandageGold)", stroke: "#9a6f1e", "stroke-width": 0.6 }, g);
  // top sheen
  QOF.el("rect", { x: -20, y: -6, width: 40, height: 5, rx: 2.5, fill: "#fff3c4", opacity: 0.55 }, g);
  // bottom shadow
  QOF.el("rect", { x: -20, y: 4, width: 40, height: 4, rx: 2, fill: "#9a6f1e", opacity: 0.4 }, g);
  // central cross
  QOF.el("rect", { x: -2, y: -10, width: 4, height: 20, rx: 1, fill: "#fff3c4", opacity: 0.5 }, g);
  QOF.el("rect", { x: -10, y: -2, width: 20, height: 4, rx: 1, fill: "#fff3c4", opacity: 0.5 }, g);

  gsap.to(g, { opacity: 1, scale: 1, transform: "translate(" + ox + "," + oy + ") rotate(" + rot + ") scale(1)", duration: 0.55, ease: "back.out(1.6)" });
}

function healStep() {
  state.heal++;
  var progress = state.heal / QOF.HEAL_STEPS;
  // fade the corresponding crack layer as it heals
  var cracksG = state.heartNodes.cracksG;
  if (cracksG) {
    var totalCracks = state.crackSlots.length;
    // gradually fade ALL cracks as we progress (so the heart looks whole at the end)
    var targetOpacity = Math.max(0, 1 - progress);
    gsap.to(cracksG, { attr: { opacity: targetOpacity }, duration: 1.0, ease: "power2.out" });
  }
  // bloom flash
  var bloom = document.getElementById("bloom-layer");
  if (bloom) {
    gsap.killTweensOf(bloom);
    gsap.fromTo(bloom, { opacity: 0 }, { opacity: 0.6, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" });
  }
  // lens flare on every other heal for a sense of drama
  if (state.heal % 1 === 0) QOF.lensFlare();

  heartbeatLoop();
  QOF.updateQueenMood(progress);
  updateGameHud();
  persistProgress();

  // at 50%+ add a subtle chromatic aberration for cinematic feel
  if (progress >= 0.5) {
    var ch = document.getElementById("chroma-layer");
    if (ch) { gsap.killTweensOf(ch); gsap.fromTo(ch, { opacity: 0 }, { opacity: 0.4, duration: 0.5, yoyo: true, repeat: 1 }); }
  }
  if (state.heal >= QOF.HEAL_STEPS) QOF.sleep(900).then(function () { triggerHappyEnding(); });
}

function updateGameHud() {
  var progressEl = document.getElementById("heal-progress");
  if (!progressEl) return;
  progressEl.textContent = "شفاء القلب " + toArabic(state.heal) + " / " + toArabic(QOF.HEAL_STEPS);
}

/* ============================================================
   INTRO NOTES
   ============================================================ */
function runIntroNotes() {
  var overlay = document.getElementById("note-overlay");
  var card = document.getElementById("note-card");
  var chain = Promise.resolve();

  QOF.INTRO_NOTES.forEach(function (note) {
    chain = chain.then(function () {
      card.innerHTML = "";
      var line = document.createElement("div");
      line.className = "note-line"; line.textContent = note.text;
      card.appendChild(line);
      if (note.sub) {
        var sub = document.createElement("div");
        sub.className = "note-line dim"; sub.textContent = note.sub;
        card.appendChild(sub);
      }
      overlay.hidden = false;
      requestAnimationFrame(function () { overlay.classList.add("show"); });
      gsap.to(card.querySelectorAll(".note-line"), { opacity: 1, duration: 0.8, stagger: 0.3, delay: 0.2 });

      if (note.countdown) {
        var cd = document.createElement("div");
        cd.className = "note-countdown";
        card.appendChild(cd);
        gsap.to(cd, { opacity: 1, duration: 0.5, delay: 0.6 });
        var cdChain = Promise.resolve();
        for (var c = note.countdown; c > 0; c--) {
          (function (n) {
            cdChain = cdChain.then(function () { cd.textContent = "تبقّى " + toArabic(n) + "…"; return QOF.sleep(1000); });
          })(c);
        }
        return cdChain.then(function () { return QOF.sleep(400); }).then(function () {
          overlay.classList.remove("show");
          return QOF.sleep(700);
        }).then(function () { overlay.hidden = true; });
      } else if (note.button) {
        return new Promise(function (resolve) {
          var btn = document.createElement("button");
          btn.className = "note-btn"; btn.textContent = note.button;
          card.appendChild(btn);
          gsap.to(btn, { opacity: 1, duration: 0.5, delay: 0.6 });
          btn.addEventListener("click", function () {
            QOF.SFX.tap(); QOF.haptic(15);
            overlay.classList.remove("show");
            setTimeout(function () { overlay.hidden = true; resolve(); }, 700);
          });
        });
      }
      return QOF.sleep(200);
    });
  });
  return chain;
}

function toArabic(n) {
  var map = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  return String(n).split("").map(function (d) { return map[+d] || d; }).join("");
}

/* ============================================================
   PETAL effects
   ============================================================ */
function flyPetalsFrom(floaterEl) {
  var rect = floaterEl.getBoundingClientRect();
  var colors = ["#d63748", "#ffb0b6", "#f3ecf4", "#ffffff", "#a51f2e"];
  for (var i = 0; i < 14; i++) {
    (function () {
      var p = document.createElement("div");
      var c = QOF.pick(colors);
      p.style.cssText = "position:fixed;left:" + (rect.left + rect.width / 2) + "px;top:" + (rect.top + rect.height / 2) + "px;width:" + QOF.rand(8, 14) + "px;height:" + QOF.rand(10, 18) + "px;background:radial-gradient(ellipse at 30% 30%, #ffe0e4, " + c + " 70%);border-radius:60% 60% 60% 60%/70% 70% 40% 40%;z-index:24;pointer-events:none;box-shadow:0 0 8px rgba(0,0,0,0.4), 0 0 4px rgba(255,180,194,0.3);";
      document.body.appendChild(p);
      gsap.to(p, { x: QOF.rand(-180, 180), y: QOF.rand(-180, 80), rotation: QOF.rand(-540, 540), opacity: 0, duration: 1.6, ease: "power2.out", onComplete: function () { p.remove(); } });
    })();
  }
}

/* ============================================================
   INTERMEDIATE (ممكن)
   ============================================================ */
function showMaybeIntermediate() {
  var overlay = document.getElementById("note-overlay");
  var card = document.getElementById("note-card");
  card.innerHTML = "";
  QOF.MAYBE_INTERMEDIATE.forEach(function (text) {
    var line = document.createElement("div");
    line.className = "note-line"; line.textContent = text;
    card.appendChild(line);
  });
  overlay.hidden = false;
  requestAnimationFrame(function () { overlay.classList.add("show"); });
  gsap.to(card.querySelectorAll(".note-line"), { opacity: 1, duration: 0.9, stagger: 0.5, delay: 0.3 });
  return QOF.sleep(4500).then(function () {
    overlay.classList.remove("show");
    return QOF.sleep(700);
  }).then(function () { overlay.hidden = true; });
}

/* ============================================================
   ENDINGS
   ============================================================ */
function triggerSadEnding() {
  if (state.endingTriggered) return;
  state.endingTriggered = true;
  QOF.saveProgress({ seenIntro: true, finished: "sad" });
  state.floaters.forEach(function (item) { item.el.style.pointerEvents = "none"; });
  // Stop rather than fade: the silence begins as soon as she chooses «أبدًا».
  QOF.stopMusic();
  QOF.setBackgroundMood("dead");
  QOF.runEnding("sad");
}

function triggerHappyEnding() {
  if (state.endingTriggered) return;
  state.endingTriggered = true;
  QOF.saveProgress({ seenIntro: true, finished: "happy" });
  state.floaters.forEach(function (item) { item.el.style.pointerEvents = "none"; });
  QOF.runEnding("happy", { heal: state.heal, queenNodes: state.queenNodes, heartNodes: state.heartNodes });
}
