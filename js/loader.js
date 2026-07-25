/* ============================================================
   loader.js — Luxurious loading screen with a vine that blooms
   Global namespace pattern.
   ============================================================ */

window.QOF = window.QOF || {};

QOF.runLoader = function () {
  var fill = document.getElementById("vine-fill");
  var leavesG = document.getElementById("vine-leaves");
  var bloomG = document.getElementById("vine-bloom");
  var hint = document.querySelector(".loader-hint");
  var text = document.getElementById("loader-text");

  // build leaves along the stem
  var stemPath = document.getElementById("vine-stem");
  var len = stemPath.getTotalLength();
  var leafCount = 6;
  for (var i = 0; i < leafCount; i++) {
    var t = (i + 1) / (leafCount + 1);
    var pt = stemPath.getPointAtLength(len * t);
    var leaf = QOF.el("path", {
      d: "M0,0 C 3,-4 8,-9 13,-14 C 9,-7 5,-3 0,0 Z",
      fill: "#2f5a3a", opacity: 0,
      transform: "translate(" + pt.x + "," + pt.y + ") scale(0.8) rotate(" + (i % 2 === 0 ? -35 : 35) + ")",
    });
    leavesG.appendChild(leaf);
    gsap.to(leaf, { opacity: 0.9, duration: 0.4, delay: t * 2.6, ease: "power2.out" });
  }

  // end bloom
  var bloomRose = QOF.el("g", { opacity: 0 });
  for (var j = 0; j < 6; j++) {
    QOF.el("ellipse", {
      cx: 0, cy: -8, rx: 4.5, ry: 9,
      fill: j % 2 ? "#ffb0b6" : "#d63748",
      transform: "rotate(" + (j * 60) + ")",
    }, bloomRose);
  }
  QOF.el("circle", { cx: 0, cy: 0, r: 3, fill: "#5e0d18" }, bloomRose);
  bloomG.appendChild(bloomRose);

  var totalLen = 600;
  fill.style.strokeDasharray = totalLen;
  fill.style.strokeDashoffset = totalLen;

  var minDur = QOF.TIMING.loaderMinMs;

  return new Promise(function (resolve) {
    var obj = { p: 0 };
    gsap.to(obj, {
      p: 1, duration: minDur / 1000, ease: "power2.inOut",
      onUpdate: function () {
        fill.style.strokeDashoffset = totalLen * (1 - obj.p);
        hint.textContent = toArabicNum(Math.round(obj.p * 100)) + " ٪";
      },
      onComplete: function () {
        gsap.to(bloomRose, { opacity: 1, duration: 0.6, ease: "back.out(1.6)" });
        setTimeout(function () {
          var loader = document.getElementById("loader");
          gsap.to(loader, {
            opacity: 0, duration: 1, ease: "power2.inOut",
            onComplete: function () { loader.hidden = true; resolve(); },
          });
        }, 400);
      },
    });
  });
};

function toArabicNum(n) {
  var map = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  return String(n).split("").map(function (d) { return map[+d] || d; }).join("");
}
