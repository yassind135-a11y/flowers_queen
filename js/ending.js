/* ============================================================
   ending.js — Sad & Happy endings
   Global namespace pattern.
   ============================================================ */

window.QOF = window.QOF || {};

QOF.runEnding = function (type, ctx) {
    ctx = ctx || {};
    var content = document.getElementById("ending-content");
    if (content) content.innerHTML = "";
    if (type === "sad") return sadEnding();
    if (type === "happy") return happyEnding(ctx);
};

/* ============================================================
   SAD ENDING
   ============================================================ */
async function sadEnding() {
    QOF.setBackgroundMood("dead");
    QOF.SFX.wind();
    QOF.stopMusic();

    var scene2 = document.getElementById("scene2");
    gsap.to(scene2, { filter: "grayscale(0.7) brightness(0.5)", duration: 3 });

    document.querySelectorAll(".floater svg").forEach(function (svg) {
        gsap.to(svg, { rotation: 60, y: 20, opacity: 0.3, duration: 2.5, transformOrigin: "center bottom" });
    });
    var heartSvg = document.getElementById("heart-svg");
    if (heartSvg) gsap.to(heartSvg, { opacity: 0.25, filter: "grayscale(1)", duration: 3 });

    // The farewell is the first visual beat after the choice.  The previous
    // version waited for the scene to darken first and the content container
    // itself remained transparent, hiding the entire message.
    QOF.showScreen("ending");
    var content = document.getElementById("ending-content");
    gsap.to(content, { opacity: 1, duration: 0.8, ease: "power2.out" });

    for (var i = 0; i < QOF.SAD_ENDING_LINES.length; i++) {
        var line = document.createElement("div");
        line.className = "end-line";
        line.textContent = QOF.SAD_ENDING_LINES[i];
        content.appendChild(line);
        gsap.fromTo(line, { opacity: 0, y: 16, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1.15, ease: "power2.out" });
        await QOF.sleep(1350);
    }

    // After the message has had its quiet moment, continue with the existing
    // closing effect.
    await QOF.sleep(QOF.TIMING.finalMsgMs);
    await shatterScreen();
    QOF.flash({ color: "#000", peak: 1, dur: 800 });
    await QOF.sleep(800);
}

async function shatterScreen() {
    QOF.SFX.shatter();
    QOF.haptic([40, 80, 40, 80]);
    var layer = document.getElementById("transition-layer");
    var cols = window.innerWidth < 600 ? 10 : 16;
    var rows = window.innerWidth < 600 ? 14 : 20;
    var W = window.innerWidth, H = window.innerHeight;
    var cellW = W / cols, cellH = H / rows;
    var shards = [];
    for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
            var shard = document.createElement("div");
            shard.style.cssText =
                "position:absolute;left:" + (c * cellW) + "px;top:" + (r * cellH) + "px;" +
                "width:" + cellW + "px;height:" + cellH + "px;" +
                "background:rgba(5,6,13,0.6);border:1px solid rgba(191,230,255,0.15);" +
                "clip-path:polygon(" + QOF.rand(0, 20) + "% " + QOF.rand(0, 20) + "%," + QOF.rand(80, 100) + "% " + QOF.rand(0, 20) + "%," + QOF.rand(80, 100) + "% " + QOF.rand(80, 100) + "%," + QOF.rand(0, 20) + "% " + QOF.rand(80, 100) + "%);" +
                "backdrop-filter:blur(2px);";
            layer.appendChild(shard);
            shards.push(shard);
        }
    }
    for (var i = 0; i < 28; i++) {
        var crack = document.createElement("div");
        crack.style.cssText =
            "position:absolute;left:" + QOF.rand(0, W) + "px;top:0;" +
            "width:2px;height:" + H + "px;" +
            "background:linear-gradient(to bottom,transparent,rgba(191,230,255,0.8),transparent);" +
            "transform:rotate(" + QOF.rand(-15, 15) + "deg);transform-origin:top;";
        layer.appendChild(crack);
        gsap.fromTo(crack, { scaleY: 0 }, { scaleY: 1, duration: 0.4, ease: "power2.in" });
    }
    await QOF.sleep(500);
    await new Promise(function (resolve) {
        gsap.to(shards, {
            x: function () { return QOF.rand(-W, W) * 0.8; },
            y: function () { return QOF.rand(-H, H); },
            rotation: function () { return QOF.rand(-720, 720); },
            scale: 0, opacity: 0,
            duration: 1.6, ease: "power2.in",
            stagger: { each: 0.008, from: "center" },
            onComplete: resolve,
        });
    });
    layer.innerHTML = "";
}

/* ============================================================
   HAPPY ENDING
   ============================================================ */
async function happyEnding(opts) {
    var timeline = gsap.globalTimeline;
    var previousTimeScale = timeline.timeScale();
    timeline.timeScale(0.04);
    await QOF.sleep(850);
    timeline.timeScale(previousTimeScale);

    QOF.flash({ color: "#fff", peak: 0.4, dur: 600 });
    await QOF.sleep(1000);

    QOF.setBackgroundMood("warm");
    QOF.SFX.finale();
    QOF.haptic([20, 60, 20, 60]);
    var bloom = document.getElementById("bloom-layer");
    if (bloom) gsap.fromTo(bloom, { opacity: 0 }, { opacity: 1, duration: 1.1, ease: "power2.out" });

    var heartNodes = opts.heartNodes;
    if (heartNodes) {
        // explode the halo
        if (heartNodes.halo) {
            gsap.to(heartNodes.halo, { attr: { r: 400, opacity: 0.9 }, duration: 1.5, ease: "power2.out" });
        }
        if (heartNodes.coreGlow) {
            gsap.to(heartNodes.coreGlow, { attr: { r: 80, opacity: 1 }, duration: 1.2, ease: "power2.out" });
        }
        // strong beat
        gsap.to(heartNodes.root, {
            scale: 1.18, duration: 0.3, yoyo: true, repeat: 7, transformOrigin: "center",
            onStart: function () { QOF.SFX.heartbeat(true); },
        });
        // beam of light from the heart
        var beam = document.createElement("div");
        beam.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:12px;height:12px;border-radius:50%;background:radial-gradient(circle,rgba(255,250,230,0.95),transparent 70%);z-index:8;pointer-events:none;box-shadow:0 0 60px rgba(255,243,196,0.6);";
        document.body.appendChild(beam);
        gsap.to(beam, { width: 700, height: 700, opacity: 0, duration: 1.8, ease: "power2.out", onComplete: function () { beam.remove(); } });
        // lens flare
        QOF.lensFlare();
    }

    var queenNodes = opts.queenNodes;
    if (queenNodes) {
        gsap.to(queenNodes.head, { rotation: 0, duration: 1.5, ease: "power2.out", transformOrigin: "center bottom" });
        gsap.to(queenNodes.roseInner, { scale: 1.28, rotation: 4, filter: "brightness(1.45) saturate(1.45)", duration: 1.7, ease: "back.out(1.2)", transformOrigin: "center" });
        gsap.to(queenNodes.crown, { rotation: 0, filter: "brightness(1.8) drop-shadow(0 0 16px rgba(231,198,106,0.9))", duration: 1.5 });
    }

    spawnPetals(window.innerWidth < 600 ? 110 : 230);
    spawnButterflies(window.innerWidth < 600 ? 22 : 42);

    await QOF.sleep(2500);

    QOF.fadeMusic(0, 2);
    await QOF.sleep(1500);
    if (QOF.MUSIC.scene2_second) {
        QOF.loadMusicTrack(QOF.MUSIC.scene2_second, true);
        QOF.setMusicVolume(QOF.MUSIC.volume, 2);
    } else {
        QOF.startAmbientPad();
        QOF.setMusicVolume(0.55, 2);
    }

    QOF.showScreen("ending");
    var content = document.getElementById("ending-content");
    gsap.to(content, { opacity: 1, duration: 0.8, ease: "power2.out" });
    for (var i = 0; i < QOF.HAPPY_ENDING_LINES.length; i++) {
        var line = document.createElement("div");
        line.className = "end-line";
        line.textContent = QOF.HAPPY_ENDING_LINES[i];
        content.appendChild(line);
        gsap.to(line, { opacity: 1, duration: 1.4, ease: "power2.out", delay: 0.1 });
        await QOF.sleep(1800);
    }

    await QOF.sleep(3000);
    QOF.flash({ color: "#fff", peak: 1, dur: 1600 });
    gsap.to(content, { opacity: 0, duration: 2, delay: 0.5 });
}

function spawnPetals(count) {
    var layer = document.getElementById("transition-layer");
    var colors = ["#d63748", "#ffb0b6", "#f3ecf4", "#ffffff", "#fff3c4"];
    for (var i = 0; i < count; i++) {
        (function () {
            var p = document.createElement("div");
            var size = QOF.rand(8, 22);
            p.className = "transition-petal";
            p.style.cssText =
                "width:" + size + "px;height:" + (size * 1.2) + "px;" +
                "background:" + QOF.pick(colors) + ";" +
                "border-radius:60% 60% 60% 60%/70% 70% 40% 40%;" +
                "left:" + QOF.rand(-10, 110) + "%;top:" + QOF.rand(-20, 110) + "%;" +
                "opacity:0.9;filter:blur(0px);" +
                "box-shadow:0 0 6px rgba(0,0,0,0.2);position:absolute;";
            layer.appendChild(p);
            gsap.to(p, {
                y: "+=120", x: "+=" + QOF.rand(-60, 60),
                rotation: QOF.rand(-360, 360), opacity: 0,
                duration: QOF.rand(4, 8), ease: "sine.in", delay: QOF.rand(0, 2),
                onComplete: function () { p.remove(); },
            });
        })();
    }
}

function spawnButterflies(count) {
    var layer = document.getElementById("transition-layer");
    for (var i = 0; i < count; i++) {
        (function () {
            var b = document.createElement("div");
            b.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 20C11 3 0 7 5 19c3 7 10 6 15 1M20 20c9-17 20-13 15-1-3 7-10 6-15 1M20 19v14" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/></svg>';
            b.style.cssText =
                "position:absolute;width:" + QOF.rand(18, 30) + "px;height:" + QOF.rand(18, 30) + "px;" +
                "left:" + QOF.rand(0, 100) + "%;top:" + QOF.rand(0, 100) + "%;" +
                "opacity:0;filter:drop-shadow(0 0 6px rgba(255,255,255,0.5));";
            layer.appendChild(b);
            gsap.to(b, { opacity: 0.9, duration: 1 });
            gsap.to(b, { x: "+=" + QOF.rand(-200, 200), y: "+=" + QOF.rand(-200, 200), duration: QOF.rand(6, 10), ease: "sine.inOut", repeat: 1, yoyo: true });
            gsap.to(b, { rotation: QOF.rand(-10, 10), duration: 0.2, yoyo: true, repeat: 30, transformOrigin: "center" });
            setTimeout(function () { gsap.to(b, { opacity: 0, duration: 2, onComplete: function () { b.remove(); } }); }, 6000);
        })();
    }
}
