/* ============================================================
   svg-library.js — Procedural SVG generators for flowers, crown,
   leaves, sparkles. No PNG images. Global namespace pattern.
   v2 — Cinematic / realistic / layered
   ============================================================ */

window.QOF = window.QOF || {};
const NS = "http://www.w3.org/2000/svg";

/** create an SVG element with attributes */
QOF.el = function (name, attrs, parent) {
  attrs = attrs || {};
  const node = document.createElementNS(NS, name);
  for (const k in attrs) {
    if (attrs[k] != null) node.setAttribute(k, attrs[k]);
  }
  if (parent) parent.appendChild(node);
  return node;
};

/** create a <g transform="translate(x,y) scale(s)"> group */
QOF.group = function (x, y, scale, parent) {
  x = x || 0; y = y || 0; scale = scale == null ? 1 : scale;
  return QOF.el("g", { transform: "translate(" + x + "," + y + ") scale(" + scale + ")" }, parent);
};

/* ============================================================
   SHARED GRADIENT / FILTER FACTORY
   — registered into <defs> of the host SVG once
   ============================================================ */
QOF.registerFlowerDef = function (svg, key, def) {
  if (svg._qofDefs === undefined) svg._qofDefs = {};
  if (svg._qofDefs[key]) return svg._qofDefs[key];
  let defs = svg.querySelector(":scope > defs");
  if (!defs) {
    defs = QOF.el("defs", {}, svg);
    svg.insertBefore(defs, svg.firstChild);
  }
  def(defs);
  svg._qofDefs[key] = true;
  return true;
};

/* ------------------------------------------------------------
   PETAL — a single curled, shaded petal with rim highlight
   ------------------------------------------------------------ */
function makePetalV2(opts) {
  const rx = opts.rx, ry = opts.ry;
  const c = opts.curl == null ? 0.5 : opts.curl;
  const fill = opts.fill;          // base radial gradient id (or color)
  const edge = opts.edge;          // edge color
  const highlight = opts.highlight || "url(#rimLight)"; // rim light gradient id
  const opacity = opts.opacity == null ? 1 : opts.opacity;
  const shadow = opts.shadow !== false;

  // teardrop with curl: rounder at the base, pointed at the top, slight curl
  const d =
    "M 0,0 " +
    "C " + (-rx * 0.45) + "," + (-ry * 0.15) + " " +
         (-rx * (0.95 + c * 0.1)) + "," + (-ry * 0.55) + " " +
         (-rx * 0.55) + "," + (-ry * 0.95) + " " +
    "C " + (-rx * 0.25) + "," + (-ry * (1.05 + c * 0.08)) + " " +
         (rx * 0.25) + "," + (-ry * (1.05 + c * 0.08)) + " " +
         (rx * 0.55) + "," + (-ry * 0.95) + " " +
    "C " + (rx * (0.95 + c * 0.1)) + "," + (-ry * 0.55) + " " +
         (rx * 0.45) + "," + (-ry * 0.15) + " " +
         "0,0 Z";

  // use a clipPath-free approach: stacked fills for depth
  const g = QOF.el("g", { opacity: opacity });

  // shadow / underlay for depth
  if (shadow) {
    QOF.el("path", {
      d: d, fill: "#000", opacity: 0.18,
      transform: "translate(0,1.2) scale(1.02)",
    }, g);
  }

  // base fill — radial gradient gives volume
  QOF.el("path", { d: d, fill: fill }, g);

  // rim shadow at the bottom edge (darker)
  if (edge) {
    QOF.el("path", {
      d: d, fill: edge, opacity: 0.35,
      transform: "translate(0,1.5) scale(0.95,0.4) translate(0,1.2)",
      "clip-path": "inset(60% 0 0 0)",
    }, g);
  }

  // rim highlight (top-left edge)
  QOF.el("path", {
    d: d, fill: highlight, opacity: 0.5,
    "clip-path": "inset(0 50% 50% 0)",
  }, g);

  return g;
}

/* ------------------------------------------------------------
   ROSE — multi-whorl realistic rose with depth, lighting
   ------------------------------------------------------------ */
QOF.makeRose = function (opts) {
  opts = opts || {};
  const size = opts.size || 30;
  const x = opts.x || 0;
  const y = opts.y || 0;
  const variant = opts.variant || 0;
  const host = opts.host || null; // optional host SVG to register gradients
  const g = QOF.group(x, y, size / 30, null);
  g.setAttribute("class", "rose rose-v2");

  // Three color stories for variety, all cinematic
  const palettes = [
    { // classic deep red
      outerLight: "#ff8a96", outer: "#d63748", outerDark: "#7c1422",
      midLight:   "#ff7080", mid:   "#a51f2e", midDark:   "#5e0d18",
      innerLight: "#ffb0b6", inner: "#c8344a", innerDark: "#7c1422",
      coreLight:  "#ffd4d8", core:  "#e0747c", coreDark:  "#a51f2e",
      edge:       "#3c0610"
    },
    { // burgundy
      outerLight: "#c66872", outer: "#7c1422", outerDark: "#3c0610",
      midLight:   "#b04550", mid:   "#5e0d18", midDark:   "#2a040b",
      innerLight: "#e0747c", inner: "#8e1828", innerDark: "#3c0610",
      coreLight:  "#f09aa0", core:  "#b82535", coreDark:  "#5e0d18",
      edge:       "#1a0206"
    },
    { // romantic rose
      outerLight: "#ff9aa6", outer: "#c52f40", outerDark: "#6b1020",
      midLight:   "#ff7888", mid:   "#a82838", midDark:   "#5e0d18",
      innerLight: "#ffc4ca", inner: "#d85262", innerDark: "#7c1422",
      coreLight:  "#ffe0e4", core:  "#f09aa0", coreDark:  "#a51f2e",
      edge:       "#4a0a14"
    }
  ];
  const p = palettes[variant % palettes.length];

  // register radial gradients inside the host SVG so each rose can have its own lighting
  if (host) {
    const gUid = "rose_" + Math.random().toString(36).slice(2, 8);
    const defs = (function () {
      let d = host.querySelector(":scope > defs");
      if (!d) { d = QOF.el("defs", {}, host); host.insertBefore(d, host.firstChild); }
      return d;
    })();

    QOF.el("radialGradient", { id: "rg_outer_" + gUid, cx: "50%", cy: "65%", r: "65%" }, defs);
    const rg1 = defs.lastChild;
    QOF.el("stop", { offset: "0%", "stop-color": p.outerDark, "stop-opacity": "1" }, rg1);
    QOF.el("stop", { offset: "55%", "stop-color": p.outer, "stop-opacity": "1" }, rg1);
    QOF.el("stop", { offset: "100%", "stop-color": p.outerLight, "stop-opacity": "0.95" }, rg1);

    QOF.el("radialGradient", { id: "rg_mid_" + gUid, cx: "50%", cy: "60%", r: "65%" }, defs);
    const rg2 = defs.lastChild;
    QOF.el("stop", { offset: "0%", "stop-color": p.midDark, "stop-opacity": "1" }, rg2);
    QOF.el("stop", { offset: "55%", "stop-color": p.mid, "stop-opacity": "1" }, rg2);
    QOF.el("stop", { offset: "100%", "stop-color": p.midLight, "stop-opacity": "0.95" }, rg2);

    QOF.el("radialGradient", { id: "rg_inner_" + gUid, cx: "45%", cy: "55%", r: "65%" }, defs);
    const rg3 = defs.lastChild;
    QOF.el("stop", { offset: "0%", "stop-color": p.innerDark, "stop-opacity": "1" }, rg3);
    QOF.el("stop", { offset: "55%", "stop-color": p.inner, "stop-opacity": "1" }, rg3);
    QOF.el("stop", { offset: "100%", "stop-color": p.innerLight, "stop-opacity": "0.95" }, rg3);

    QOF.el("radialGradient", { id: "rg_core_" + gUid, cx: "45%", cy: "50%", r: "60%" }, defs);
    const rg4 = defs.lastChild;
    QOF.el("stop", { offset: "0%", "stop-color": p.coreDark, "stop-opacity": "1" }, rg4);
    QOF.el("stop", { offset: "55%", "stop-color": p.core, "stop-opacity": "1" }, rg4);
    QOF.el("stop", { offset: "100%", "stop-color": p.coreLight, "stop-opacity": "1" }, rg4);

    QOF.el("linearGradient", { id: "rim_" + gUid, x1: "0", y1: "0", x2: "1", y2: "1" }, defs);
    const rg5 = defs.lastChild;
    QOF.el("stop", { offset: "0%", "stop-color": "#ffffff", "stop-opacity": "0.85" }, rg5);
    QOF.el("stop", { offset: "50%", "stop-color": "#ffffff", "stop-opacity": "0" }, rg5);
    QOF.el("stop", { offset: "100%", "stop-color": "#ffffff", "stop-opacity": "0" }, rg5);

    // attach the gradient ids to opts for downstream use
    g._gradOuter = "url(#rg_outer_" + gUid + ")";
    g._gradMid   = "url(#rg_mid_"   + gUid + ")";
    g._gradInner = "url(#rg_inner_" + gUid + ")";
    g._gradCore  = "url(#rg_core_"  + gUid + ")";
    g._gradRim   = "url(#rim_"      + gUid + ")";
  }

  const gradOuter = g._gradOuter || (variant === 1 ? "url(#roseRedDark)" : "url(#roseRed)");
  const gradMid   = g._gradMid   || (variant === 1 ? "url(#roseRedDark)" : "url(#roseRed)");
  const gradInner = g._gradInner || (variant === 1 ? "url(#roseRed)" : "url(#roseRedDark)");
  const gradCore  = g._gradCore  || "url(#roseRed)";
  const gradRim   = g._gradRim   || "url(#roseSpecular)";

  // ============= petals with depth =============
  // OUTER whorl — biggest, darkest, fan out
  const outerCount = 6;
  for (let i = 0; i < outerCount; i++) {
    const angle = (i / outerCount) * 360 + 8;
    const petal = makePetalV2({
      rx: 24, ry: 28, curl: 0.6,
      fill: gradOuter, edge: p.edge, highlight: gradRim,
      opacity: 0.95
    });
    petal.setAttribute("transform", "rotate(" + angle + ")");
    g.appendChild(petal);
  }

  // MID whorl
  const midCount = 6;
  for (let i = 0; i < midCount; i++) {
    const angle = (i / midCount) * 360 + 38;
    const petal = makePetalV2({
      rx: 17, ry: 21, curl: 0.55,
      fill: gradMid, edge: p.edge, highlight: gradRim,
      opacity: 1
    });
    petal.setAttribute("transform", "rotate(" + angle + ") scale(0.94) translate(0,-1)");
    g.appendChild(petal);
  }

  // INNER whorl — smaller, lighter, tighter
  const innerCount = 5;
  for (let i = 0; i < innerCount; i++) {
    const angle = (i / innerCount) * 360 + 18;
    const petal = makePetalV2({
      rx: 12, ry: 15, curl: 0.5,
      fill: gradInner, edge: p.midDark, highlight: gradRim,
      opacity: 1
    });
    petal.setAttribute("transform", "rotate(" + angle + ") scale(0.92) translate(0,-1.5)");
    g.appendChild(petal);
  }

  // CORE spiral — tightly furled
  const corePetals = 7;
  for (let i = 0; i < corePetals; i++) {
    const angle = i * 51 + 22;
    QOF.el("path", {
      d: "M0,0 C -3,-4 -4,-10 0,-13 C 4,-10 3,-4 0,0 Z",
      fill: i % 2 === 0 ? gradCore : gradInner,
      opacity: 0.98,
      transform: "rotate(" + angle + ")",
    }, g);
  }

  // core dot
  QOF.el("circle", { cx: 0, cy: 0, r: 2.6, fill: p.outerDark, opacity: 0.85 }, g);
  QOF.el("circle", { cx: -0.6, cy: -0.8, r: 1.1, fill: p.coreLight, opacity: 0.7 }, g);

  // BIG specular highlight — wet/diamond sheen on top-left
  QOF.el("ellipse", {
    cx: -5, cy: -8, rx: 7, ry: 4.5,
    fill: "url(#roseSpecular)", opacity: 0.7,
    transform: "rotate(-28 -5 -8)",
  }, g);

  // second smaller specular
  QOF.el("ellipse", {
    cx: 4, cy: -10, rx: 3, ry: 2,
    fill: "#ffffff", opacity: 0.4,
    transform: "rotate(-20 4 -10)",
  }, g);

  return g;
};

/* ------------------------------------------------------------
   TULIP — translucent cup-shaped, multi-layered
   ------------------------------------------------------------ */
QOF.makeTulip = function (opts) {
  opts = opts || {};
  const size = opts.size || 26;
  const x = opts.x || 0;
  const y = opts.y || 0;
  const variant = opts.variant || 0;
  const g = QOF.group(x, y, size / 26, null);
  g.setAttribute("class", "tulip tulip-v2");

  const tints = [
    { light: "#ffffff", mid: "#f6eef7", dark: "#d8c6dc", edge: "#b8a4be" },
    { light: "#fdfafd", mid: "#f0e6f3", dark: "#d4c2da", edge: "#a48aac" },
    { light: "#fbf7fc", mid: "#ebe1ee", dark: "#c8b6ce", edge: "#9c829e" },
  ];
  const t = tints[variant % tints.length];

  // back petal (slightly visible from behind)
  QOF.el("path", {
    d: "M0,2 C -8,0 -10,-22 -1,-30 C 8,-22 6,0 0,2 Z",
    fill: t.dark, opacity: 0.6,
  }, g);

  // back-left petal
  QOF.el("path", {
    d: "M-1,1 C -10,-3 -13,-18 -7,-26 C -3,-18 -2,-6 -1,1 Z",
    fill: t.mid, opacity: 0.85,
  }, g);

  // back-right petal
  QOF.el("path", {
    d: "M1,1 C 10,-3 13,-18 7,-26 C 3,-18 2,-6 1,1 Z",
    fill: t.mid, opacity: 0.85,
  }, g);

  // front petal — main, with vertical gradient
  QOF.el("path", {
    d: "M0,0 C -7,-2 -9,-22 0,-30 C 9,-22 7,-2 0,0 Z",
    fill: t.light, stroke: t.edge, "stroke-width": 0.4, "stroke-opacity": 0.4,
  }, g);

  // subtle inner shadow at the bottom of the cup
  QOF.el("path", {
    d: "M0,0 C -5,-1 -7,-3 -6,-5 C -3,-3 -1,-2 0,-1 C 1,-2 3,-3 6,-5 C 7,-3 5,-1 0,0 Z",
    fill: t.dark, opacity: 0.45,
  }, g);

  // sheen highlight on the left petal
  QOF.el("path", {
    d: "M-2,-26 C -5,-20 -5,-10 -2,-6",
    stroke: "#ffffff", "stroke-width": 1.4, "stroke-opacity": 0.85, fill: "none",
    "stroke-linecap": "round",
  }, g);

  // second subtle sheen
  QOF.el("path", {
    d: "M3,-22 C 4,-15 4,-8 2,-4",
    stroke: "#ffffff", "stroke-width": 0.7, "stroke-opacity": 0.5, fill: "none",
    "stroke-linecap": "round",
  }, g);

  return g;
};

/* ------------------------------------------------------------
   LEAF — multi-vein, gradient, with rim light
   ------------------------------------------------------------ */
QOF.makeLeaf = function (opts) {
  opts = opts || {};
  const size = opts.size || 20;
  const x = opts.x || 0;
  const y = opts.y || 0;
  const rotate = opts.rotate || 0;
  const color = opts.color || "#2f5a3a";
  const g = QOF.group(0, 0, size / 20, null);
  g.setAttribute("transform", "translate(" + x + "," + y + ") scale(" + (size / 20) + ") rotate(" + rotate + ")");
  g.setAttribute("class", "leaf leaf-v2");

  // darker base
  QOF.el("path", {
    d: "M0,0 C 4,-6 10,-12 17,-19 C 12,-10 8,-4 0,0 Z",
    fill: color, opacity: 0.95,
  }, g);

  // inner highlight
  QOF.el("path", {
    d: "M1,-1 C 4,-5 9,-10 15,-17 C 11,-9 7,-4 1,-1 Z",
    fill: "#5a8a64", opacity: 0.7,
  }, g);

  // rim light (top edge)
  QOF.el("path", {
    d: "M0,0 C 4,-6 10,-12 17,-19",
    stroke: "#9fd5a6", "stroke-width": 0.6, "stroke-opacity": 0.6,
    fill: "none", "stroke-linecap": "round",
  }, g);

  // central vein
  QOF.el("path", {
    d: "M0,0 C 5,-5 10,-10 15,-16",
    stroke: "#1d3a25", "stroke-width": 0.6, fill: "none", opacity: 0.6,
  }, g);

  // side veins
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const bx = t * 12;
    const by = t * -12;
    QOF.el("path", {
      d: "M" + bx + "," + by + " l 2,-3",
      stroke: "#1d3a25", "stroke-width": 0.4, fill: "none", opacity: 0.45,
    }, g);
    QOF.el("path", {
      d: "M" + bx + "," + by + " l -2,-2",
      stroke: "#1d3a25", "stroke-width": 0.4, fill: "none", opacity: 0.45,
    }, g);
  }

  return g;
};

/* ------------------------------------------------------------
   CROWN — luxurious, faceted, multi-layered
   ------------------------------------------------------------ */
QOF.makeCrown = function (opts) {
  opts = opts || {};
  const size = opts.size || 60;
  const x = opts.x || 0;
  const y = opts.y || 0;
  const g = QOF.group(x, y, size / 60, null);
  g.setAttribute("class", "crown crown-v2");

  // Soft shadow underlay
  QOF.el("path", {
    d: "M -32,12 L 32,12 L 28,-4 L -28,-4 Z",
    fill: "#000", opacity: 0.35,
    transform: "translate(0,2)",
  }, g);

  // Inner band (rim of velvet — burgundy)
  QOF.el("path", {
    d: "M -30,8 L 30,8 L 26,-4 L -26,-4 Z",
    fill: "#5e0d18", opacity: 0.8,
  }, g);

  // Velvet texture (subtle dots)
  for (let i = -25; i <= 25; i += 4) {
    QOF.el("circle", { cx: i, cy: 2, r: 0.6, fill: "#8a1a2a", opacity: 0.6 }, g);
  }

  // Gold base band (front face)
  QOF.el("path", {
    d: "M -28,6 L 28,6 L 24,-8 L -24,-8 Z",
    fill: "url(#crownGold)", stroke: "#9a6f1e", "stroke-width": 0.8,
  }, g);

  // Top highlights on band
  QOF.el("path", {
    d: "M -26,-6 L 26,-6",
    stroke: "#fff3c4", "stroke-width": 1.2, fill: "none", opacity: 0.7,
  }, g);

  // Crown body — peaks
  // left peak
  QOF.el("path", {
    d: "M -24,-8 L -16,-30 L -8,-8 Z",
    fill: "url(#crownGold)", stroke: "#9a6f1e", "stroke-width": 0.8, "stroke-linejoin": "round",
  }, g);
  // right peak
  QOF.el("path", {
    d: "M 8,-8 L 16,-30 L 24,-8 Z",
    fill: "url(#crownGold)", stroke: "#9a6f1e", "stroke-width": 0.8, "stroke-linejoin": "round",
  }, g);
  // center peak — tallest
  QOF.el("path", {
    d: "M -6,-8 L 0,-36 L 6,-8 Z",
    fill: "url(#crownGold)", stroke: "#9a6f1e", "stroke-width": 0.8, "stroke-linejoin": "round",
  }, g);

  // peak highlights (left side catches light)
  QOF.el("path", {
    d: "M -22,-9 L -16,-28",
    stroke: "#fff3c4", "stroke-width": 1.4, fill: "none", opacity: 0.75, "stroke-linecap": "round",
  }, g);
  QOF.el("path", {
    d: "M -4,-9 L 0,-34",
    stroke: "#fff3c4", "stroke-width": 1.4, fill: "none", opacity: 0.75, "stroke-linecap": "round",
  }, g);
  QOF.el("path", {
    d: "M 10,-9 L 16,-28",
    stroke: "#fff3c4", "stroke-width": 1.4, fill: "none", opacity: 0.75, "stroke-linecap": "round",
  }, g);

  // Diamonds on each peak — faceted
  // left
  QOF.el("polygon", {
    points: "-19,-30 -16,-26 -13,-30 -16,-34",
    fill: "url(#diamondShine)", stroke: "#6aa8e8", "stroke-width": 0.4,
  }, g);
  QOF.el("polygon", {
    points: "-16,-26 -13,-30 -16,-22",
    fill: "#ffffff", opacity: 0.45,
  }, g);

  // center
  QOF.el("polygon", {
    points: "-3,-36 0,-31 3,-36 0,-40",
    fill: "url(#diamondShine)", stroke: "#6aa8e8", "stroke-width": 0.4,
  }, g);
  QOF.el("polygon", {
    points: "0,-31 3,-36 0,-26",
    fill: "#ffffff", opacity: 0.5,
  }, g);

  // right
  QOF.el("polygon", {
    points: "13,-30 16,-26 19,-30 16,-34",
    fill: "url(#diamondShine)", stroke: "#6aa8e8", "stroke-width": 0.4,
  }, g);
  QOF.el("polygon", {
    points: "16,-26 19,-30 16,-22",
    fill: "#ffffff", opacity: 0.45,
  }, g);

  // Diamond band gems
  [-18, -9, 0, 9, 18].forEach(function (dx, i) {
    const w = i === 2 ? 5 : 4;
    QOF.el("polygon", {
      points: dx + ",2 " + (dx + w) + ",-3 " + dx + ",-8 " + (dx - w) + ",-3",
      fill: "url(#diamondShine)", opacity: 0.95,
    }, g);
    // top facet highlight
    QOF.el("polygon", {
      points: dx + ",-8 " + (dx + w * 0.6) + ",-3 " + dx + ",-2 " + (dx - w * 0.6) + ",-3",
      fill: "#ffffff", opacity: 0.45,
    }, g);
  });

  // Tiny jewel sparkles
  [[-16, -30, 0.9], [0, -36, 1.4], [16, -30, 0.9], [-9, -3, 0.6], [9, -3, 0.6], [0, -3, 0.7]].forEach(function (s) {
    QOF.el("circle", { cx: s[0], cy: s[1], r: s[2], fill: "#fff" }, g);
  });

  return g;
};

/* ------------------------------------------------------------
   SPARKLE — soft star with halo
   ------------------------------------------------------------ */
QOF.makeSparkle = function (opts) {
  opts = opts || {};
  const size = opts.size || 6;
  const x = opts.x || 0;
  const y = opts.y || 0;
  const color = opts.color || "#fff";
  const g = QOF.group(x, y, size / 6, null);
  g.setAttribute("class", "sparkle");

  // outer halo
  QOF.el("circle", {
    cx: 0, cy: 0, r: 4,
    fill: color, opacity: 0.18, filter: "url(#softGlow)",
  }, g);
  // 4-point star
  QOF.el("path", {
    d: "M0,-6 C 0.8,-1.5 1.5,-0.8 6,0 C 1.5,0.8 0.8,1.5 0,6 C -0.8,1.5 -1.5,0.8 -6,0 C -1.5,-0.8 -0.8,-1.5 0,-6 Z",
    fill: color, opacity: 0.95, filter: "url(#softGlow)",
  }, g);
  // bright center
  QOF.el("circle", { cx: 0, cy: 0, r: 1, fill: "#ffffff" }, g);
  return g;
};

/* ------------------------------------------------------------
   QUEEN ROSE — the sad royal character (Scene 2 top-left)
   — Bigger, more detailed, with crown & tear animation
   ------------------------------------------------------------ */
QOF.makeQueenRose = function (opts) {
  opts = opts || {};
  const host = opts.host || null; // host SVG for gradient registration
  const svgRoot = QOF.group(0, 0, 1, null);
  svgRoot.setAttribute("class", "queen-rose-root queen-rose-v2");

  // ---- stem (curved, drooping) with shadow + highlight ----
  const stemShadow = QOF.el("path", {
    d: "M0,90 C 4,40 -6,-10 0,-60 C 6,-100 14,-120 24,-130",
    stroke: "#000", "stroke-width": 7, fill: "none", "stroke-linecap": "round",
    opacity: 0.3,
  }, svgRoot);
  stemShadow.setAttribute("class", "queen-stem-shadow");

  const stem = QOF.el("path", {
    d: "M0,90 C 4,40 -6,-10 0,-60 C 6,-100 14,-120 24,-130",
    stroke: "url(#stemGrad)", "stroke-width": 5.5, fill: "none", "stroke-linecap": "round",
  }, svgRoot);
  stem.setAttribute("class", "queen-stem");

  // stem rim highlight
  const stemHi = QOF.el("path", {
    d: "M-1,90 C 3,40 -7,-10 -1,-60 C 5,-100 13,-120 23,-130",
    stroke: "#7cc98a", "stroke-width": 1.2, fill: "none", "stroke-linecap": "round", opacity: 0.6,
  }, svgRoot);
  stemHi.setAttribute("class", "queen-stem-hi");

  // thorns (tiny)
  [[20, 0], [50, -20], [-4, 30]].forEach(function (p) {
    QOF.el("path", {
      d: "M0,0 l 4,-3", stroke: "#1d3a25", "stroke-width": 1.4, fill: "none", "stroke-linecap": "round",
      transform: "translate(" + p[0] + "," + p[1] + ") rotate(" + (Math.random() * 40 - 20) + ")",
    }, svgRoot);
  });

  // ---- leaves on stem ----
  svgRoot.appendChild(QOF.makeLeaf({ x: -2, y: 30, size: 22, rotate: -50, color: "#2f5a3a" }));
  svgRoot.appendChild(QOF.makeLeaf({ x: 6, y: -10, size: 20, rotate: 35, color: "#356a44" }));
  svgRoot.appendChild(QOF.makeLeaf({ x: -8, y: 60, size: 18, rotate: -120, color: "#2f5a3a" }));

  // ---- rose head — drooping, detailed ----
  const head = QOF.group(24, -130, 1.2, svgRoot);
  head.setAttribute("transform", "translate(24,-130) scale(1.2) rotate(38)");
  head.setAttribute("class", "queen-head");
  // pass host so the rose can register gradients in the same SVG
  const roseHost = host || null;
  const rose = QOF.makeRose({ size: 30, variant: 1, host: roseHost });
  head.appendChild(rose);

  // head highlight overlay (a soft white sheen)
  const headSheen = QOF.el("ellipse", {
    cx: 0, cy: -10, rx: 12, ry: 8,
    fill: "url(#roseSpecular)", opacity: 0.55,
    transform: "rotate(-25)",
  }, head);
  headSheen.setAttribute("class", "queen-head-sheen");

  // ---- crown (tilted to the side) ----
  const crown = QOF.makeCrown({ size: 44, x: 22, y: -150 });
  crown.setAttribute("transform", "translate(22,-150) scale(0.74) rotate(-14)");
  crown.setAttribute("class", "queen-crown");
  svgRoot.appendChild(crown);

  // ---- tear ----
  const tearGlow = QOF.el("circle", {
    cx: 20, cy: -120, r: 5, fill: "#bfe6ff", opacity: 0, filter: "url(#softGlow)",
  }, svgRoot);
  tearGlow.setAttribute("class", "queen-tear-glow");
  const tear = QOF.el("path", {
    d: "M 20,-122 C 17,-118 17,-114 20,-110 C 23,-114 23,-118 20,-122 Z",
    fill: "#bfe6ff", opacity: 0, filter: "url(#softGlow)",
  }, svgRoot);
  tear.setAttribute("class", "queen-tear");

  return svgRoot;
};

/* ------------------------------------------------------------
   FLOATER FLOWERS — small background flowers with personality
   ------------------------------------------------------------ */
QOF.FLOATER_TYPES = ["rose", "tulip", "daisy", "lily", "rose", "tulip", "daisy"];

QOF.makeFloater = function (type, variant, host) {
  variant = variant || 0;
  if (type === "rose") {
    return { svg: QOF.makeRose({ size: 24, variant: variant, host: host }), wobble: true, breathe: true };
  }
  if (type === "tulip") {
    return { svg: QOF.makeTulip({ size: 26, variant: variant }), wobble: false, breathe: true };
  }
  if (type === "daisy") {
    const g = QOF.group(0, 0, 1, null);
    g.setAttribute("class", "daisy daisy-v2");
    // 10 layered petals for fullness
    const petalCount = 10;
    for (let i = 0; i < petalCount; i++) {
      const angle = (i / petalCount) * 360;
      // back shadow
      QOF.el("ellipse", {
        cx: 0, cy: -12, rx: 5, ry: 12,
        fill: "#000", opacity: 0.12,
        transform: "rotate(" + angle + ") translate(0,1)",
      }, g);
      // petal
      QOF.el("ellipse", {
        cx: 0, cy: -13, rx: 5, ry: 12,
        fill: i % 2 === 0 ? "#ffffff" : "#f3ecf4", opacity: 0.96,
        transform: "rotate(" + angle + ")",
      }, g);
      // rim
      QOF.el("ellipse", {
        cx: -1, cy: -13, rx: 1.5, ry: 11,
        fill: "#ffffff", opacity: 0.55,
        transform: "rotate(" + angle + ")",
      }, g);
    }
    // golden center
    QOF.el("circle", { cx: 0, cy: 0, r: 5.5, fill: "#caa23a", opacity: 0.85 }, g);
    QOF.el("circle", { cx: -1, cy: -1, r: 4, fill: "url(#diamondShine)", opacity: 0.5 }, g);
    QOF.el("circle", { cx: 0, cy: 0, r: 2.2, fill: "#7a5a1a" }, g);
    return { svg: g, wobble: true, breathe: true };
  }
  // lily
  const g = QOF.group(0, 0, 1, null);
  g.setAttribute("class", "lily lily-v2");
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * 360;
    QOF.el("path", {
      d: "M0,0 C -4,-8 -5,-22 0,-28 C 5,-22 4,-8 0,0 Z",
      fill: i % 2 === 0 ? "#f6eef7" : "#ffffff", opacity: 0.92,
      transform: "rotate(" + angle + ")",
    }, g);
    // highlight
    QOF.el("path", {
      d: "M-1,-1 C -3,-7 -3,-18 0,-25",
      stroke: "#ffffff", "stroke-width": 0.7, fill: "none", opacity: 0.6, "stroke-linecap": "round",
      transform: "rotate(" + angle + ")",
    }, g);
  }
  QOF.el("circle", { cx: 0, cy: 0, r: 3.5, fill: "#e7c66a" }, g);
  QOF.el("circle", { cx: 0, cy: 0, r: 1.4, fill: "#fff3c4" }, g);
  return { svg: g, wobble: true, breathe: true };
};

QOF.randomFloaterType = function () {
  return QOF.FLOATER_TYPES[Math.floor(Math.random() * QOF.FLOATER_TYPES.length)];
};

/* ============================================================
   NEW: GOLDEN BANDAGE — radiant, glowing
   ============================================================ */
QOF.makeBandage = function () {
  const g = QOF.group(0, 0, 1, null);
  g.setAttribute("class", "bandage bandage-v2");

  // soft halo
  QOF.el("circle", { cx: 0, cy: 0, r: 36, fill: "url(#bandageHalo)", opacity: 0.7 }, g);

  // body shadow
  QOF.el("rect", {
    x: -26, y: -12, width: 52, height: 24, rx: 6,
    fill: "#000", opacity: 0.3,
    transform: "translate(0,2) rotate(-8)",
  }, g);

  // main body — gold gradient
  QOF.el("rect", {
    x: -26, y: -12, width: 52, height: 24, rx: 6,
    fill: "url(#bandageGold)", stroke: "#9a6f1e", "stroke-width": 0.6,
    transform: "rotate(-8)",
  }, g);

  // top sheen
  QOF.el("rect", {
    x: -23, y: -10, width: 46, height: 6, rx: 3,
    fill: "#fff3c4", opacity: 0.55,
    transform: "rotate(-8)",
  }, g);

  // bottom shadow
  QOF.el("rect", {
    x: -23, y: 5, width: 46, height: 5, rx: 2.5,
    fill: "#9a6f1e", opacity: 0.45,
    transform: "rotate(-8)",
  }, g);

  // central cross
  QOF.el("rect", {
    x: -2, y: -14, width: 4, height: 28, rx: 1,
    fill: "#fff3c4", opacity: 0.5,
    transform: "rotate(-8)",
  }, g);
  QOF.el("rect", {
    x: -14, y: -2, width: 28, height: 4, rx: 1,
    fill: "#fff3c4", opacity: 0.5,
    transform: "rotate(-8)",
  }, g);

  // tiny sparkles around
  [[-22, -16, 1.2], [22, -10, 1], [-18, 14, 0.9], [24, 12, 1.1], [0, -18, 1.4]].forEach(function (p) {
    const s = QOF.makeSparkle({ x: p[0], y: p[1], size: p[2] * 6, color: "#fff3c4" });
    g.appendChild(s);
  });

  return g;
};

/* ============================================================
   NEW: HEART — broken glass heart with internal glow & refraction
   (used by scene 2; broken + healed variants)
   ============================================================ */
QOF.makeHeart = function (opts) {
  opts = opts || {};
  const brokenness = opts.brokenness == null ? 1 : opts.brokenness; // 1 = fully broken, 0 = healed
  const healedness = 1 - brokenness;
  const g = QOF.group(0, 0, 1, null);
  g.setAttribute("class", "heart heart-v2");

  // ----- outer glow halo (stronger as heart heals) -----
  const halo = QOF.el("circle", {
    cx: 0, cy: -8, r: 130,
    fill: "url(#heartHalo)",
    opacity: 0.25 + healedness * 0.55,
  }, g);
  halo.setAttribute("class", "heart-halo");

  // ----- internal pulse (glow that breathes) -----
  const innerPulse = QOF.el("ellipse", {
    cx: 0, cy: -10, rx: 50, ry: 50,
    fill: "url(#heartCore)",
    opacity: 0.6,
  }, g);
  innerPulse.setAttribute("class", "heart-inner-pulse");

  // ----- glass heart body (refractive gradient) -----
  const body = QOF.el("path", {
    d: "M 0,80 " +
       "C -60,40 -110,-20 -85,-70 " +
       "C -65,-110 -25,-110 0,-70 " +
       "C 25,-110 65,-110 85,-70 " +
       "C 110,-20 60,40 0,80 Z",
    fill: "url(#heartGlass)",
    stroke: "rgba(255,180,194,0.55)",
    "stroke-width": 1.5,
  }, g);
  body.setAttribute("class", "heart-body");

  // ----- inner shadow (volume) -----
  const innerShadow = QOF.el("path", {
    d: "M 0,80 " +
       "C -60,40 -110,-20 -85,-70 " +
       "C -65,-110 -25,-110 0,-70 " +
       "C 25,-110 65,-110 85,-70 " +
       "C 110,-20 60,40 0,80 Z",
    fill: "url(#heartInnerShadow)",
    opacity: 0.55,
  }, g);
  innerShadow.setAttribute("class", "heart-inner-shadow");

  // ----- specular highlight (top-left) -----
  QOF.el("ellipse", {
    cx: -35, cy: -55, rx: 24, ry: 16,
    fill: "#ffffff", opacity: 0.5,
    transform: "rotate(-25 -35 -55)",
  }, g);
  QOF.el("ellipse", {
    cx: 30, cy: -85, rx: 14, ry: 8,
    fill: "#ffffff", opacity: 0.35,
    transform: "rotate(-15 30 -85)",
  }, g);

  // ----- inner glow center (grows as it heals) -----
  const coreGlow = QOF.el("circle", {
    cx: 0, cy: -10, r: 26,
    fill: "url(#heartCore)",
    opacity: 0.5 + healedness * 0.4,
  }, g);
  coreGlow.setAttribute("class", "heart-core-glow");

  // ----- crack pattern (visible when broken) -----
  const crackGroup = QOF.group(0, 0, 1, g);
  crackGroup.setAttribute("class", "heart-cracks");
  crackGroup.setAttribute("opacity", String(brokenness));

  // a fine network of cracks
  const crackPaths = [
    "M 0,-70 L -8,-50 L -22,-30 L -10,-10 L -30,10 L -18,40 L -2,60 L 4,80",
    "M 0,-70 L 6,-48 L 22,-26 L 8,-8 L 26,12 L 12,40 L 4,60 L 6,80",
    "M -55,-30 L -30,-22 L -8,-30 L 8,-22 L 30,-30 L 55,-25",
    "M -45,20 L -22,12 L 0,18 L 22,12 L 45,20",
    "M -38,-10 L -50,5",
    "M 38,-10 L 50,5",
    "M -20,-40 L -32,-50",
    "M 20,-40 L 32,-50",
    "M 0,-50 L 0,-30",
    "M 0,0 L 0,30",
  ];
  crackPaths.forEach(function (d) {
    QOF.el("path", {
      d: d,
      stroke: "rgba(255,255,255,0.85)",
      "stroke-width": 0.8,
      fill: "none",
      "stroke-linecap": "round",
    }, crackGroup);
  });

  // bright fracture flash (a few bright lines at the center)
  const flashLines = [
    "M 0,-70 L -4,-40",
    "M 0,-70 L 4,-40",
    "M -10,-10 L 10,10",
  ];
  flashLines.forEach(function (d) {
    QOF.el("path", {
      d: d,
      stroke: "rgba(255,255,255,1)",
      "stroke-width": 1.4,
      fill: "none",
      "stroke-linecap": "round",
      filter: "url(#softGlow)",
    }, crackGroup);
  });

  // ----- bandage slot markers (positioned on heart) -----
  // 4 cracks → 4 slots roughly at NW, NE, SW, SE
  const slotPositions = [
    { x: -38, y: -50, r: 14 },
    { x:  38, y: -50, r: 14 },
    { x: -28, y:  20, r: 12 },
    { x:  28, y:  20, r: 12 },
  ];
  slotPositions.forEach(function (p, i) {
    QOF.el("circle", {
      cx: p.x, cy: p.y, r: p.r,
      fill: "none",
      stroke: "rgba(255,243,196,0.25)",
      "stroke-width": 0.8,
      "stroke-dasharray": "2 3",
    }, g);
  });

  return g;
};
