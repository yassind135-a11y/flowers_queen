/* ============================================================
   main.js — Orchestrator
   Boots the experience: audio init, background, loader, scenes.
   Global namespace — works via file:// (no ES modules)
   ============================================================ */

(async function boot() {
  // background (doesn't need user gesture)
  try { QOF.initBackground(); } catch (e) { console.warn("bg failed", e); }

  // first-gesture audio unlock
  var unlocked = false;
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    QOF.initAudio();
    QOF.resumeAudio();
    QOF.resumeMusic();
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  }
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });

  // wire navigation before scenes — buttons appear while scene1 is still running
  wireCTA();
  wireSkip();
  wireSoundToggle();

  // loader
  await QOF.runLoader();

  // scene 1 (waits for CTA / skip click via resolveScene1)
  await QOF.runScene1();
})();

/* ---------- CTA: discover ---------- */
function wireCTA() {
  var cta = document.getElementById("cta-discover");
  cta.addEventListener("click", async function () {
    QOF.SFX.tap();
    QOF.haptic([10, 30, 10]);
    cta.disabled = true;
    QOF.saveProgress({ seenIntro: true });

    // stop scene1 music
    QOF.stopMusic();

    await QOF.petalTransition();
    QOF.resolveScene1();
    await QOF.runScene2();
  });
}

/* ---------- Audio control ---------- */
function wireSoundToggle() {
  var button = document.getElementById("sound-toggle");
  var label = button.querySelector(".sound-label");
  button.addEventListener("click", function () {
    QOF.initAudio();
    QOF.resumeAudio();
    var isMuted = QOF.toggleMute();
    button.setAttribute("aria-pressed", String(isMuted));
    label.textContent = isMuted ? "مكتوم" : "الصوت";
    QOF.haptic(8);
  });
}

/* ---------- Skip intro ---------- */
function wireSkip() {
  var skip = document.getElementById("skip-intro");
  skip.addEventListener("click", async function () {
    QOF.SFX.tap();
    QOF.haptic(10);
    skip.classList.remove("show");
    QOF.saveProgress({ seenIntro: true });

    var scene1 = document.getElementById("scene1");
    gsap.killTweensOf(scene1);

    QOF.stopMusic();
    await QOF.petalTransition();
    QOF.resolveScene1();
    await QOF.runScene2();
  });
}
