/* ============================================================
   background.js — Three.js luxurious night sky (v2 cinematic)
   Stars (twinkle with chromatic halo), multi-layer nebula,
   Milky Way band, drifting light particles, fog, parallax on pointer,
   foreground bokeh, soft glow. Additive blending, no post-processing.
   Global namespace — uses THREE from CDN global.
   ============================================================ */

window.QOF = window.QOF || {};

let scene, camera, renderer;
let stars, particles, nebula, milkyWay, bokeh, dust;
let pointer = { x: 0, y: 0, tx: 0, ty: 0 };
let running = false;
let rafId = null;
let bgMood = "calm";
let lastFrame = 0;
let targetFrameMs = 1000 / 60;

QOF.initBackground = function () {
  const canvas = document.getElementById("bg-canvas");
  if (!canvas) return;

  try {
    if (typeof THREE === "undefined") {
      console.warn("THREE not loaded — background disabled");
      return;
    }
  } catch (e) { return; }

  // This scene remains rich, but adapts before it starts consuming a large
  // share of a phone's GPU or battery.
  const compactDevice = window.innerWidth < 600 || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  targetFrameMs = compactDevice || reducedMotion ? 1000 / 30 : 1000 / 60;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05060d, 0.018);

  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 0, 30);

  renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, compactDevice ? 1.25 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  buildStars();
  buildNebula();
  buildMilkyWay();
  buildParticles();
  buildBokeh();
  buildDust();

  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("deviceorientation", onOrientation, { passive: true });
  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", onVisibilityChange);

  running = true;
  animate();
};

function buildStars() {
  const count = window.innerWidth < 600 ? 650 : 1100;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  // richer palette: blue-white, warm gold, deep amber, faint violet
  const palette = [
    new THREE.Color(0xffffff), new THREE.Color(0xbfe6ff), new THREE.Color(0xfff3c4),
    new THREE.Color(0xd8d0e0), new THREE.Color(0xffd9a0), new THREE.Color(0xc8b6f0),
  ];
  for (let i = 0; i < count; i++) {
    const r = 30 + Math.random() * 90;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi) - 25;
    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    // size distribution: most tiny, a few bright
    const r2 = Math.random();
    if (r2 < 0.92) sizes[i] = 0.3 + Math.random() * 0.7;
    else if (r2 < 0.99) sizes[i] = 1.0 + Math.random() * 1.2;
    else sizes[i] = 1.8 + Math.random() * 1.6;
    phases[i] = Math.random() * Math.PI * 2;
  }
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("phase", new THREE.BufferAttribute(phases, 1));

  const tex = makeStarTexture();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uTex: { value: tex }, uPR: { value: Math.min(window.devicePixelRatio, 2) } },
    vertexShader: [
      "attribute float size;", "attribute float phase;", "attribute vec3 color;",
      "varying vec3 vColor;", "varying float vTw;", "uniform float uTime;", "uniform float uPR;",
      "void main(){",
      "  vColor=color;",
      "  // twinkle: each star has its own phase, gentle and varied",
      "  float tw=0.5+0.5*sin(uTime*1.2+phase*3.0);",
      "  // some stars pulse on a longer cycle for cinematic feel",
      "  tw = mix(tw, 0.3+0.7*sin(uTime*0.6+phase*1.7)*0.5+0.5, step(0.6, fract(phase*0.317)));",
      "  vTw=tw;",
      "  vec4 mv=modelViewMatrix*vec4(position,1.0);",
      "  gl_PointSize=size*uPR*(220.0/-mv.z)*(0.5+tw*0.8);",
      "  gl_Position=projectionMatrix*mv;",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform sampler2D uTex;", "varying vec3 vColor;", "varying float vTw;",
      "void main(){",
      "  vec4 t=texture2D(uTex,gl_PointCoord);",
      "  // brighten the core for hot stars",
      "  float core=pow(1.0-length(gl_PointCoord-vec2(0.5))*2.0, 4.0);",
      "  gl_FragColor=vec4(vColor*vTw, t.a)*(t.a + core*0.4);",
      "}"
    ].join("\n"),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  stars = new THREE.Points(geo, mat);
  scene.add(stars);
}

function makeStarTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.18, "rgba(255,255,255,0.95)");
  grd.addColorStop(0.45, "rgba(255,255,255,0.25)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grd; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function buildNebula() {
  nebula = new THREE.Group();
  const tex = makeNebulaTexture();
  // richer color set: indigo, magenta, teal, plum
  const colors = [0x3a4a8a, 0x6a3a7a, 0x2a4a6a, 0x4a2a6a, 0x2a5a8a, 0x6a4a8a];
  for (let i = 0; i < 6; i++) {
    const sm = new THREE.SpriteMaterial({
      map: tex, color: colors[i % colors.length], transparent: true,
      opacity: 0.08 + Math.random() * 0.10, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const s = new THREE.Sprite(sm);
    s.position.set((Math.random() - 0.5) * 80, (Math.random() - 0.5) * 50, -40 - Math.random() * 50);
    const sc = 30 + Math.random() * 70;
    s.scale.set(sc, sc, 1);
    s.userData = {
      drift: Math.random() * 0.02 + 0.004,
      phase: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.005,
      baseOpacity: sm.opacity,
      moodBoost: 1,
    };
    nebula.add(s);
  }
  scene.add(nebula);
}

function makeNebulaTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const ctx = c.getContext("2d");
  const grd = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "rgba(255,255,255,0.6)");
  grd.addColorStop(0.4, "rgba(255,255,255,0.18)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grd; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    const x = 128 + (Math.random() - 0.5) * 200;
    const y = 128 + (Math.random() - 0.5) * 200;
    const r = 8 + Math.random() * 50;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.07)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return new THREE.CanvasTexture(c);
}

function buildMilkyWay() {
  milkyWay = new THREE.Group();
  const tex = makeMilkyTexture();
  const sm = new THREE.SpriteMaterial({
    map: tex, transparent: true, opacity: 0.35,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const s = new THREE.Sprite(sm);
  s.scale.set(160, 60, 1);
  s.position.set(0, 0, -55);
  s.rotation.z = -0.35; // diagonal band
  s.userData = { baseOpacity: 0.35, moodBoost: 1 };
  milkyWay.add(s);
  scene.add(milkyWay);
}

function makeMilkyTexture() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 1024, 256);
  // base soft band
  const grd = ctx.createLinearGradient(0, 128, 1024, 128);
  grd.addColorStop(0, "rgba(120,140,220,0)");
  grd.addColorStop(0.5, "rgba(180,160,220,0.5)");
  grd.addColorStop(1, "rgba(120,140,220,0)");
  // vertical band
  const vGrd = ctx.createLinearGradient(0, 0, 0, 256);
  vGrd.addColorStop(0, "rgba(0,0,0,0)");
  vGrd.addColorStop(0.5, "rgba(255,255,255,1)");
  vGrd.addColorStop(1, "rgba(0,0,0,0)");
  // source-in needs an existing alpha mask; paint it before adding the band.
  ctx.fillStyle = vGrd;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.globalCompositeOperation = "source-over";
  // dust puffs along the band
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * 1024;
    const y = 128 + (Math.random() - 0.5) * 80;
    const r = 8 + Math.random() * 35;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tint = Math.random() < 0.5 ? "255,230,200" : "180,200,255";
    g.addColorStop(0, "rgba(" + tint + ",0.18)");
    g.addColorStop(1, "rgba(" + tint + ",0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return new THREE.CanvasTexture(c);
}

function buildParticles() {
  const count = window.innerWidth < 600 ? 90 : 160;
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const tints = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 80;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 60;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 40 - 5;
    speeds[i] = 0.15 + Math.random() * 0.6;
    sizes[i] = 0.4 + Math.random() * 1.3;
    tints[i] = Math.random();
  }
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("speed", new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("tint", new THREE.BufferAttribute(tints, 1));
  const tex = makeStarTexture();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uTex: { value: tex }, uPR: { value: Math.min(window.devicePixelRatio, 2) } },
    vertexShader: [
      "attribute float speed;", "attribute float size;", "attribute float tint;",
      "uniform float uTime;", "uniform float uPR;",
      "varying float vA;", "varying float vTint;",
      "void main(){",
      "  vec3 p=position;",
      "  p.y+=mod(uTime*speed,60.0)-30.0;",
      "  p.x+=sin(uTime*0.3+p.y*0.2)*2.5;",
      "  vA=0.35+0.45*sin(uTime*0.8+p.x);",
      "  vTint=tint;",
      "  vec4 mv=modelViewMatrix*vec4(p,1.0);",
      "  gl_PointSize=size*uPR*(190.0/-mv.z);",
      "  gl_Position=projectionMatrix*mv;",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform sampler2D uTex;", "varying float vA;", "varying float vTint;",
      "void main(){",
      "  vec4 t=texture2D(uTex,gl_PointCoord);",
      "  vec3 c1=vec3(0.85,0.9,1.0);",       // blueish
      "  vec3 c2=vec3(1.0,0.95,0.78);",      // warm gold
      "  vec3 c3=vec3(0.95,0.85,1.0);",      // violet
      "  vec3 col=mix(c1,c2,smoothstep(0.0,0.5,vTint));",
      "  col=mix(col,c3,smoothstep(0.5,1.0,vTint)*0.5);",
      "  gl_FragColor=vec4(col,t.a*vA*0.7);",
      "}"
    ].join("\n"),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  particles = new THREE.Points(geo, mat);
  scene.add(particles);
}

function buildBokeh() {
  // soft out-of-focus light disks (foreground / midground) for depth
  bokeh = new THREE.Group();
  const tex = makeBokehTexture();
  const palette = [0xfff3c4, 0xbfe6ff, 0xffb0b6, 0xd8d0e0];
  const count = 4;
  for (let i = 0; i < count; i++) {
    const sm = new THREE.SpriteMaterial({
      map: tex, color: palette[i % palette.length], transparent: true,
      opacity: 0.06 + Math.random() * 0.05, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const s = new THREE.Sprite(sm);
    const sc = 6 + Math.random() * 14;
    s.scale.set(sc, sc, 1);
    s.position.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 20, 8 + Math.random() * 12);
    s.userData = {
      baseX: s.position.x, baseY: s.position.y,
      speed: 0.05 + Math.random() * 0.1,
      phase: Math.random() * Math.PI * 2,
      amp: 1 + Math.random() * 2,
    };
    bokeh.add(s);
  }
  scene.add(bokeh);
}

function makeBokehTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const ctx = c.getContext("2d");
  const grd = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,0.9)");
  grd.addColorStop(0.4, "rgba(255,255,255,0.3)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grd; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function buildDust() {
  // very fine grain — sells the "filmic" feel
  dust = new THREE.Group();
  const tex = makeDustTexture();
  const sm = new THREE.SpriteMaterial({
    map: tex, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.NormalBlending,
  });
  const s = new THREE.Sprite(sm);
  s.scale.set(window.innerWidth * 1.4, window.innerHeight * 1.4, 1);
  s.position.set(0, 0, 20);
  s.userData = { baseOpacity: 0.05, moodBoost: 1 };
  dust.add(s);
  scene.add(dust);
}

function makeDustTexture() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() < 0.06 ? 80 + Math.random() * 100 : 0;
    img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = v > 0 ? 18 : 0;
  }
  ctx.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}

function onPointer(e) { pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2; pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2; }
function onOrientation(e) { if (e.gamma == null || e.beta == null) return; pointer.tx = Math.max(-1, Math.min(1, e.gamma / 30)); pointer.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30)); }
function onResize() {
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 600 ? 1.25 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function onVisibilityChange() {
  if (document.hidden) {
    lastFrame = 0;
    return;
  }
  lastFrame = performance.now();
}

const clock = { start: Date.now(), getElapsedTime: function () { return (Date.now() - this.start) / 1000; } };

function animate(now) {
  if (!running) return;
  rafId = requestAnimationFrame(animate);
  if (document.hidden || (lastFrame && now - lastFrame < targetFrameMs)) return;
  lastFrame = now;
  const t = clock.getElapsedTime();
  pointer.x += (pointer.tx - pointer.x) * 0.05;
  pointer.y += (pointer.ty - pointer.y) * 0.05;
  if (camera) { camera.position.x = pointer.x * 3.2; camera.position.y = -pointer.y * 2.2; camera.lookAt(0, 0, 0); }
  if (stars) stars.material.uniforms.uTime.value = t;
  if (particles) particles.material.uniforms.uTime.value = t;
  if (nebula) {
    nebula.children.forEach(function (s) {
      s.position.x += Math.sin(t * s.userData.drift + s.userData.phase) * 0.012;
      s.position.y += Math.cos(t * s.userData.drift * 0.7) * 0.010;
      // gentle breathing of opacity
      s.material.opacity = s.userData.baseOpacity * s.userData.moodBoost * (0.85 + 0.15 * Math.sin(t * 0.3 + s.userData.phase));
    });
  }
  if (milkyWay) {
    // very slow drift + breathing
    milkyWay.children[0].position.y = Math.sin(t * 0.05) * 1.2;
    milkyWay.children[0].material.opacity = milkyWay.children[0].userData.baseOpacity * milkyWay.children[0].userData.moodBoost * (0.85 + 0.15 * Math.sin(t * 0.2));
  }
  if (bokeh) {
    bokeh.children.forEach(function (s) {
      s.position.x = s.userData.baseX + Math.sin(t * s.userData.speed + s.userData.phase) * s.userData.amp;
      s.position.y = s.userData.baseY + Math.cos(t * s.userData.speed * 0.7 + s.userData.phase) * s.userData.amp;
    });
  }
  if (dust) {
    // film grain: tiny opacity flicker
    dust.children[0].material.opacity = dust.children[0].userData.baseOpacity * dust.children[0].userData.moodBoost * (0.6 + 0.4 * Math.random());
  }
  renderer.render(scene, camera);
}

QOF.setBackgroundMood = function (mood) {
  bgMood = mood || "calm";
  if (!scene || !scene.fog) return;
  const moods = {
    calm: { density: 0.018, nebulaBoost: 1.0, milkyBoost: 1.0, dustBoost: 1.0, color: new THREE.Color(0x05060d) },
    warm: { density: 0.012, nebulaBoost: 1.25, milkyBoost: 1.1, dustBoost: 0.7, color: new THREE.Color(0x1a0a14) },
    cold: { density: 0.030, nebulaBoost: 0.7,  milkyBoost: 0.85, dustBoost: 1.2, color: new THREE.Color(0x06081a) },
    dead: { density: 0.060, nebulaBoost: 0.4,  milkyBoost: 0.4,  dustBoost: 1.4, color: new THREE.Color(0x040406) },
  };
  const m = moods[mood] || moods.calm;
  gsap.to(scene.fog, { density: m.density, duration: 2.5, ease: "power2.inOut" });
  gsap.to(scene.fog.color, { r: m.color.r, g: m.color.g, b: m.color.b, duration: 2.5, ease: "power2.inOut" });
  if (nebula) nebula.children.forEach(function (s) { gsap.to(s.userData, { moodBoost: m.nebulaBoost, duration: 2.5 }); });
  if (milkyWay) gsap.to(milkyWay.children[0].userData, { moodBoost: m.milkyBoost, duration: 2.5 });
  if (dust) gsap.to(dust.children[0].userData, { moodBoost: m.dustBoost, duration: 2.5 });
};

QOF.getBackgroundMood = function () { return bgMood; };

QOF.stopBackground = function () { running = false; if (rafId) cancelAnimationFrame(rafId); };
