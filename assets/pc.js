/* =====================================================================
   Leinsle Design · Startbühne
   Ein alter Rechner (frei gestaltet, kein echtes Modell) zeigt grünen
   Binärcode. Beim Scrollen fährt die Kamera in den Bildschirm, die Ziffern
   verdrehen sich zur Spirale, man fliegt hindurch, und in der Mitte öffnet
   sich der nächste Abschnitt. Auf schmalen Bildschirmen und bei
   „Bewegung reduzieren“ steht der Rechner nur da.
   ===================================================================== */
(function () {
  'use strict';
  var stage = document.querySelector('.stage'), track = document.querySelector('.dive'), fig = document.querySelector('.pc');
  if (!stage || !track || !fig) return;
  var glc = fig.querySelector('.pc__gl');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mq = window.matchMedia ? matchMedia('(min-width: 1024px)') : { matches: false };
  if (reduce) track.classList.add('no-dive');

function build() {
  var W = 0, H = 0, dpr = 1, desk = true;
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function ease(x) { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
function easeOut(x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

/* ================= Leuchtende Ziffern: einmal vorzeichnen, danach nur stempeln ================= */
var SPR = 96, sprites = document.createElement('canvas');
(function () {
  sprites.width = SPR * 2; sprites.height = SPR * 1.25;
  var x = sprites.getContext('2d');
  x.font = '500 ' + (SPR * 0.62) + 'px "Geist Mono", ui-monospace, monospace';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  ['0', '1'].forEach(function (ch, i) {
    var cx = i * SPR + SPR / 2, cy = SPR * 0.625;
    x.shadowColor = 'rgba(0,255,90,0.95)'; x.shadowBlur = SPR * 0.22;
    x.fillStyle = '#21ff63'; x.fillText(ch, cx, cy); x.fillText(ch, cx, cy);
    x.shadowBlur = 0; x.fillStyle = '#c9ffd8'; x.fillText(ch, cx, cy);
  });
})();
function digit(i, t) { var rate = 0.4 + hash(i * 3.1) * 2.6; return hash(i + Math.floor(t * rate + hash(i) * 10)) > 0.5 ? 1 : 0; }
function stamp(ctx, d, x, y, size, a) {
  if (a <= 0.01) return;
  var w = size * 1.0, h = size * 1.25;
  ctx.globalAlpha = a > 1 ? 1 : a;
  ctx.drawImage(sprites, d * SPR, 0, SPR, SPR * 1.25, x - w / 2, y - h / 2, w, h);
}

/* ================= Bildschirminhalt im PC (26.12.: läuft ganz auf der Grafikkarte, volle Bildrate) ================= */
var GLSL_DIGIT = [
  'float h1(float n){ return fract(sin(n * 127.1 + 311.7) * 43758.5453); }',
  /* zwei Ziffern und ihr Mischwert: Wechsel blenden kurz über, statt hart umzuspringen */
  'vec3 dig(float id, float t){ float rt = .4 + h1(id * .031) * 2.6, q = t * rt + h1(id * .17) * 10., f = floor(q);',
  '  return vec3(step(.5, h1(id * .37 + f - 1.)), step(.5, h1(id * .37 + f)), smoothstep(0., .22 * rt, q - f)); }'
].join('\n');
var scrU = { t: { value: 0 }, at: { value: null } };
function buildScreen(renderer, big) {
  var THREE = window.THREE;
  var at = new THREE.CanvasTexture(sprites); at.minFilter = THREE.LinearMipmapLinearFilter; at.generateMipmaps = true; at.anisotropy = 4; scrU.at.value = at;
  var rt = new THREE.WebGLRenderTarget(big ? 1024 : 640, big ? 768 : 480, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  rt.texture.anisotropy = 4;
  var m = new THREE.ShaderMaterial({ uniforms: scrU, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: ['varying vec2 v; uniform float t; uniform sampler2D at;', GLSL_DIGIT,
      'const vec2 C = vec2(35.5556, 43.6364);',
      'vec4 cell(float c, float py){ float o = t * (6. + h1(c * 5.3) * 22.), roll = mod(o, C.y), b = floor(o / C.y), r = floor((py - roll) / C.y); return vec4(c, r, (r + .5) * C.y + roll, mod(r - b, 97.) * 31. + c); }',
      'float amp(vec4 q){ float beam = (mod(t * .22, 1.3) - .15) * 480., a = .32 + .5 * h1(q.w * 7.7);',
      '  a *= .75 + .25 * sin(t * 1.3 + q.x * .7 + q.z * .0092); a += max(0., 1. - abs(q.z - beam) / 60.) * .6;',
      '  float f = t * 3.; if (h1(q.w * 1.3 + floor(f)) < .04) a = mix(1.15, a, smoothstep(.1, 1., fract(f))); return a; }',
      'void main(){ vec2 p = vec2(v.x, 1. - v.y) * vec2(640., 480.);',
      '  vec3 col = mix(vec3(.027, .188, .102), vec3(.004, .039, .016), clamp((distance(p, vec2(320., 240.)) - 40.) / 380., 0., 1.));',
      '  float c0 = floor(p.x / C.x); vec4 q = cell(c0, p.y); vec3 d = dig(q.w, t);',
      '  vec2 sz = vec2(32.3, 40.4), l = (p - vec2((c0 + .5) * C.x, q.z)) / sz + .5;',
      '  if (l.x > 0. && l.x < 1. && l.y > 0. && l.y < 1.) { vec4 g = mix(texture2D(at, vec2((l.x + d.x) * .5, 1. - l.y)), texture2D(at, vec2((l.x + d.y) * .5, 1. - l.y)), d.z); col += g.rgb * g.a * min(1.25, amp(q) * 1.75); }',
      '  float gl = 0.; for (float i = -1.; i < 1.5; i++) { float c = c0 + i; for (float j = -1.; j < 1.5; j++) { vec4 n = cell(c, p.y + j * C.y); vec2 e = p - vec2((c + .5) * C.x, n.z); gl += amp(n) * exp(-dot(e, e) / 420.); } }',
      '  col += vec3(.03, .62, .24) * gl * .42; col = min(col, 1.);',
      '  col *= 1. - .2 * smoothstep(.35, .8, abs(fract(p.y / 3.) - .5) * 2.);',
      '  col *= 1. - .62 * clamp((distance(p, vec2(320., 240.)) - 170.) / 250., 0., 1.);',
      '  float s = clamp(dot(p - vec2(60., 0.), vec2(270., 300.)) / 162900., 0., 1.), w = s < .5 ? mix(.10, .025, s * 2.) : mix(.025, 0., s * 2. - 1.);',
      '  vec2 e = p - vec2(170., 110.); e = mat2(.939, .343, -.343, .939) * e; e /= vec2(240., 150.); col = mix(col, vec3(1.), w * (1. - smoothstep(.96, 1.02, length(e))));',
      '  vec2 b = abs(p - vec2(320., 240.)) - vec2(316., 236.) + 46.; float rr = length(max(b, 0.)) - 46.; col = mix(col, vec3(.043, .047, .039), smoothstep(-.6, .8, rr));',
      '  gl_FragColor = vec4(pow(col, vec3(2.2)), 1.); }'].join('\n') });
  var sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), cm = new THREE.Camera(); q.frustumCulled = false; sc.add(q);
  return { tex: rt.texture, draw: function (t) { scrU.t.value = t; renderer.setRenderTarget(rt); renderer.render(sc, cm); renderer.setRenderTarget(null); } };
}
/* ================= 3D: der alte PC ================= */
var THREE = window.THREE;
var renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.72;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.setClearColor(0x000000, 0);
var scene = new THREE.Scene();
var cam = new THREE.PerspectiveCamera(30, 1, 1, 2000);

/* Weiche Spiegelungen aus einer kleinen, selbst gebauten Studio-Umgebung */
(function () {
  var env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(100, 100, 100), new THREE.MeshBasicMaterial({ color: 0x6f6a62, side: THREE.BackSide })));
  function box(w, h, x, y, z, c) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); }
  box(60, 30, -30, 40, 30, 0xffffff); box(40, 60, 48, 10, 20, 0xdedad2); box(80, 20, 0, -45, 0, 0x2a2724); box(30, 30, 0, 20, -48, 0x9a958c); box(34, 24, -20, 30, 46, 0xffffff); box(6, 26, -32, 28, 44, 0x8a857c);
  var pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.035).texture;
})();

/* ---------- Oberflächen: gealterter Kunststoff ---------- */
function noiseCanvas(size, lo, hi, blobs) {
  var c = document.createElement('canvas'); c.width = c.height = size;
  var g = c.getContext('2d'), d = g.createImageData(size, size);
  for (var i = 0; i < d.data.length; i += 4) { var v = lo + (Math.random() * (hi - lo) | 0); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  if (blobs) {                                   /* weiche Flecken: ungleichmäßige Vergilbung, leichter Schmutz */
    for (var b = 0; b < blobs; b++) {
      var x = Math.random() * size, y = Math.random() * size, r = size * (0.08 + Math.random() * 0.25);
      var gr = g.createRadialGradient(x, y, 0, x, y, r), dk = Math.random() < 0.5;
      gr.addColorStop(0, dk ? 'rgba(150,135,100,0.06)' : 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, size, size);
    }
  }
  var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
var grainT = noiseCanvas(256, 140, 215); grainT.repeat.set(0.25, 0.25);
var mottleT = noiseCanvas(256, 246, 255, 40); mottleT.repeat.set(1 / 34, 1 / 34); mottleT.encoding = THREE.sRGBEncoding;
function plastic(c, r, vc) {
  return new THREE.MeshStandardMaterial({ color: c, map: mottleT, roughness: r, roughnessMap: grainT, bumpMap: grainT, bumpScale: 0.006, metalness: 0, envMapIntensity: 0.5, vertexColors: !!vc });
}
/* Eigenverschattung: unten dunkler (liegt auf), oben leicht gelber (Sonnenlicht) */
function aged(geo, amt, span) {
  geo.computeBoundingBox();
  var b = geo.boundingBox, h = b.max.y - b.min.y, p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (var i = 0; i < p.count; i++) {
    var t = (p.getY(i) - b.min.y) / h, s = Math.min(1, t * h / span), m = 1 - amt * (1 - s * s * (3 - 2 * s));
    col[i * 3] = m; col[i * 3 + 1] = m * (0.995 - t * 0.012); col[i * 3 + 2] = m * (0.985 - t * 0.04);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
var beigeVC = plastic(0xcbbe9c, 0.6, true);
var beigeMonVC = plastic(0xd0c4a5, 0.58, true);
var beige = plastic(0xcbbe9c, 0.6);
var beigeMon = plastic(0xd0c4a5, 0.58);
var bezelMat = plastic(0xbfb293, 0.62);                    /* Frontblende: anderes Spritzgussteil, etwas dunkler */
var driveMat = plastic(0xb8ae96, 0.6);
var charcoal = new THREE.MeshStandardMaterial({ color: 0x2c2b28, roughness: 0.55, envMapIntensity: 0.5 });
var dark = new THREE.MeshStandardMaterial({ color: 0x141412, roughness: 0.8 });
var grey = new THREE.MeshStandardMaterial({ color: 0x3e3b35, roughness: 0.6 });
var chrome = new THREE.MeshStandardMaterial({ color: 0xc8c4bb, metalness: 0.95, roughness: 0.28, envMapIntensity: 1.2 });
var ledG = new THREE.MeshBasicMaterial({ color: 0x3dff7a, toneMapped: false });
var ledOffY = new THREE.MeshStandardMaterial({ color: 0x6e5a1c, roughness: 0.3 });
var hddMat = new THREE.MeshBasicMaterial({ color: 0x4a1810, toneMapped: false });

function rrect(s, w, h, r, oy) {
  r = Math.min(r, w / 2 - 0.01, h / 2 - 0.01); oy = oy || 0;
  var x = -w / 2 + r, y = -h / 2 + r + oy, ww = w - 2 * r, hh = h - 2 * r;
  s.moveTo(x, y - r); s.lineTo(x + ww, y - r); s.quadraticCurveTo(x + ww + r, y - r, x + ww + r, y);
  s.lineTo(x + ww + r, y + hh); s.quadraticCurveTo(x + ww + r, y + hh + r, x + ww, y + hh + r);
  s.lineTo(x, y + hh + r); s.quadraticCurveTo(x - r, y + hh + r, x - r, y + hh);
  s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
  return s;
}
function rbox(w, h, d, r, hole) {                         /* Kasten mit gerundeten Kanten, wahlweise mit Öffnung */
  var s = rrect(new THREE.Shape(), w, h, r);
  if (hole) s.holes.push(rrect(new THREE.Path(), hole[0], hole[1], hole[2], hole[3]));
  var b = Math.min(r * 0.7, d * 0.2);
  var g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.9, bevelSegments: 4, curveSegments: 8 });
  g.center(); g.computeVertexNormals();
  return g;
}
function mesh(g, m, x, y, z, cast) { var o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = cast !== false; o.receiveShadow = true; return o; }
function decal(w, h, px, draw) {                          /* aufgedruckte Beschriftung als transparente Folie */
  var c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
  var g = c.getContext('2d'); g.scale(px, px); draw(g);
  var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  var m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  var o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.receiveShadow = true; return o;
}
function label(g, txt, x, y, size, col, weight, align) {
  g.font = (weight || 500) + ' ' + size + 'px "Geist", system-ui, sans-serif'; g.fillStyle = col || 'rgba(70,62,50,0.85)';
  g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y);
}

var pc = new THREE.Group(); scene.add(pc);
var hddLed;

/* ================= Rechner: liegendes Gehäuse ================= */
(function () {
  /* Deckel + Wanne (Höhe 11,4, steht auf Füßen 0,6) */
  pc.add(mesh(aged(rbox(48, 11.4, 40, 1.2), 0.22, 4), beigeVC, 0, 6.3, 0));
  /* Fuge zwischen Deckel und Frontblende */
  pc.add(mesh(new THREE.BoxGeometry(47.4, 0.22, 0.4), dark, 0, 11.05, 20.05, false));
  /* Frontblende als eigenes Teil */
  pc.add(mesh(aged(rbox(47.2, 10.2, 1.3, 0.55), 0.18, 3), plastic(0xbfb293, 0.62, true), 0, 5.85, 20.45));
  var F = 21.1;                                            /* Vorderfläche der Blende */

  /* 5,25"-Laufwerk mit Verriegelungshebel */
  pc.add(mesh(rbox(18.4, 4.1, 0.6, 0.25), driveMat, -11.6, 8.45, F + 0.1));
  pc.add(mesh(new THREE.BoxGeometry(18.6, 4.3, 0.2), dark, -11.6, 8.45, F - 0.15, false));
  pc.add(mesh(rbox(14, 0.72, 0.5, 0.3), dark, -12.4, 8.95, F + 0.25, false));
  pc.add(mesh(rbox(3.2, 0.9, 0.7, 0.35), charcoal, -12.4, 8.95, F + 0.55));
  pc.add(mesh(new THREE.BoxGeometry(0.8, 0.32, 0.15), new THREE.MeshStandardMaterial({ color: 0x4d1a14, roughness: 0.3 }), -19.6, 7.15, F + 0.42, false));

  /* 3,5"-Laufwerk im Einbaurahmen, Diskette steckt halb drin */
  pc.add(mesh(rbox(18.4, 4.1, 0.6, 0.25), driveMat, -11.6, 3.9, F + 0.1));
  pc.add(mesh(new THREE.BoxGeometry(18.6, 4.3, 0.2), dark, -11.6, 3.9, F - 0.15, false));
  pc.add(mesh(rbox(11.4, 2.7, 0.4, 0.3), charcoal, -11.6, 3.9, F + 0.42));
  pc.add(mesh(rbox(8.8, 0.42, 0.3, 0.18), dark, -12.1, 4.35, F + 0.6, false));
  pc.add(mesh(rbox(1.7, 0.75, 0.45, 0.3), grey, -7.3, 3.2, F + 0.7));
  pc.add(mesh(new THREE.BoxGeometry(0.6, 0.25, 0.12), new THREE.MeshStandardMaterial({ color: 0x1c3a20, roughness: 0.3 }), -15.9, 3.2, F + 0.66, false));
  var disk = new THREE.Group(); disk.position.set(-12.1, 4.35, F + 0.65 + 1.4); pc.add(disk);
  disk.add(mesh(rbox(8.6, 0.32, 2.9, 0.12), new THREE.MeshStandardMaterial({ color: 0x1f2329, roughness: 0.42, envMapIntensity: 0.7 }), 0, 0, 0));
  var dl = decal(6.4, 2.2, 60, function (g) {
    g.fillStyle = '#ece6d6'; g.fillRect(0, 0, 6.4, 2.2);
    g.strokeStyle = 'rgba(120,110,95,0.35)'; g.lineWidth = 0.03;
    for (var y = 0.75; y < 2.1; y += 0.42) { g.beginPath(); g.moveTo(0.3, y); g.lineTo(6.1, y); g.stroke(); }
    g.font = '400 0.42px "Geist Mono", monospace'; g.fillStyle = 'rgba(40,60,120,0.85)'; g.textBaseline = 'alphabetic'; g.fillText('SITE_V1  /  BACKUP', 0.35, 0.62);
  });
  dl.rotation.x = -Math.PI / 2; dl.position.set(0, 0.17, 0.2); disk.add(dl);

  /* rechts: Lüftungsschlitze, Schlüsselschalter, Anzeigen, Tasten */
  for (var v = 0; v < 11; v++) pc.add(mesh(rbox(0.36, 6.4, 0.3, 0.17), dark, 1.6 + v * 0.95, 6.1, F + 0.02, false));
  var lock = mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.7, 32), chrome, 16.2, 8.4, F + 0.3); lock.rotation.x = Math.PI / 2; pc.add(lock);
  pc.add(mesh(new THREE.BoxGeometry(0.22, 1.0, 0.2), dark, 16.2, 8.4, F + 0.62, false));
  pc.add(mesh(new THREE.BoxGeometry(0.75, 0.38, 0.14), ledG, 14.2, 4.6, F + 0.06, false));
  pc.add(mesh(new THREE.BoxGeometry(0.75, 0.38, 0.14), ledOffY, 16.2, 4.6, F + 0.06, false));
  hddLed = mesh(new THREE.BoxGeometry(0.75, 0.38, 0.14), hddMat, 18.2, 4.6, F + 0.06, false); pc.add(hddLed);
  pc.add(mesh(rbox(1.6, 1.0, 0.6, 0.35), grey, 20.9, 4.6, F + 0.25));
  pc.add(mesh(rbox(1.6, 1.0, 0.6, 0.35), driveMat, 20.9, 7.0, F + 0.25));
  var fd = decal(47, 10, 48, function (g) {
    var cy = 5;                                              /* Koordinaten: x −23,5…23,5 → 0…47, y nach unten */
    function L(t, x, y, s) { label(g, t, x + 23.5, cy - y + 5.85, s); }
    L('POWER', 14.2, 3.85, 0.42); L('TURBO', 16.2, 3.85, 0.42); L('HDD', 18.2, 3.85, 0.42);
    L('RESET', 20.9, 3.75, 0.38); L('TURBO', 20.9, 6.15, 0.38); L('LOCK', 16.2, 7.05, 0.38);
    label(g, 'LEINSLE', 14.6 + 23.5, cy - 10.2 + 5.85, 0.7, 'rgba(60,52,40,0.9)', 600, 'left');
    label(g, 'PERSONAL COMPUTER 86', 14.6 + 23.5, cy - 9.45 + 5.85, 0.36, 'rgba(70,62,50,0.75)', 500, 'left');
    label(g, '5¼" 1.2 MB', -5.4 + 23.5, cy - 7.1 + 5.85, 0.34, 'rgba(70,62,50,0.7)', 500, 'right');
  });
  fd.position.set(0, 5.85, F + 0.005); pc.add(fd);

  /* rechte Seite: roter Netzschalter hinten, Lüftung */
  pc.add(mesh(rbox(0.5, 4.2, 3.2, 0.2), charcoal, 24.15, 6.4, -13.5));
  var sw = mesh(rbox(0.7, 3.0, 1.8, 0.25), new THREE.MeshStandardMaterial({ color: 0xa3291f, roughness: 0.45 }), 24.45, 6.4, -13.5); sw.rotation.z = -0.08; pc.add(sw);
  for (var k = 0; k < 9; k++) pc.add(mesh(new THREE.BoxGeometry(0.2, 0.28, 12), dark, 24.02, 3.2 + k * 0.85, 2, false));
  /* Gummifüße */
  var footG = new THREE.CylinderGeometry(1.2, 1.35, 0.6, 24);
  [[-21, 16], [21, 16], [-21, -16], [21, -16]].forEach(function (f) { pc.add(mesh(footG, dark, f[0], 0.3, f[1], false)); });
})();

/* ================= Monitor ================= */
var mon = new THREE.Group(); mon.position.set(0, 14.2, 2); mon.rotation.y = 0.05; pc.add(mon);
(function () {
  /* Dreh-Kipp-Fuß */
  mon.add(mesh(aged(new THREE.CylinderGeometry(7, 7.6, 1.0, 48), 0.25, 0.6), beigeVC, 0, -1.7, 0));
  mon.add(mesh(new THREE.CylinderGeometry(4.4, 5.6, 1.3, 40), bezelMat, 0, -0.6, 0));
  /* Rückteil als Pyramidenstumpf plus Kappe */
  var back = new THREE.CylinderGeometry(0.62, 1, 26, 4, 1, false);
  back.rotateY(Math.PI / 4); back.rotateX(-Math.PI / 2);
  back.scale(18 * Math.SQRT2 * 0.98, 15.5 * Math.SQRT2 * 0.98, 1); back.translate(0, 0, 7 - 13);
  mon.add(mesh(aged(back, 0.12, 8), beigeMonVC, 0, 17.2, 0));
  mon.add(mesh(rbox(22, 18, 6, 2), beigeMon, 0, 17.6, -20));
  /* Lüftungsschlitze oben auf der Schräge */
  for (var s = 0; s < 8; s++) { var sl = mesh(rbox(13, 0.32, 0.5, 0.15), dark, 0, 24.4 - s * 0.07, -1.5 - s * 1.35, false); sl.rotation.x = 0.13; mon.add(sl); }
  /* Frontrahmen mit Öffnung, Fuge zum Rückteil */
  mon.add(mesh(aged(rbox(40, 33.5, 7, 2.2, [34.4, 27.6, 1.6, 1.65]), 0.1, 6), beigeMonVC, 0, 16.75, 10.5));
  mon.add(mesh(rbox(38.6, 32.1, 0.4, 2), dark, 0, 16.75, 6.9, false));
  /* schräge Innenkante zur Scheibe */
  var fr = new THREE.CylinderGeometry(0.88, 1, 1.9, 4, 1, true);
  fr.rotateY(Math.PI / 4); fr.rotateX(-Math.PI / 2); fr.scale(17.2 * Math.SQRT2, 13.8 * Math.SQRT2, 1.6 / 1.9);
  var bf = mesh(fr, plastic(0xa99c7d, 0.7), 0, 18.4, 13.2, false); bf.material.side = THREE.DoubleSide; mon.add(bf);
  /* Bedienleiste: Rändelknöpfe, Wippschalter, Anzeige */
  [9.6, 12.4].forEach(function (x) {
    var k = mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.0, 28), charcoal, x, 2.4, 14.35); k.rotation.x = Math.PI / 2; mon.add(k);
    var cap = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 28), grey, x, 2.4, 14.88, false); cap.rotation.x = Math.PI / 2; mon.add(cap);
  });
  mon.add(mesh(rbox(2.6, 1.5, 0.8, 0.35), bezelMat, 16.0, 2.4, 14.25));
  mon.add(mesh(new THREE.BoxGeometry(0.55, 0.3, 0.12), ledG, 18.2, 2.4, 14.04, false));
  var md = decal(38, 5, 48, function (g) {
    function L(t, x, y, s, w, a) { label(g, t, x + 19, 2.5 - y, s, null, w, a); }
    L('☼', 9.6, 0.95, 0.55); L('◐', 12.4, 0.95, 0.55); L('POWER', 16.0, 0.9, 0.36);
    L('LEINSLE', -16.8, 0.15, 0.62, 600, 'left');
    L('MONOCHROME DISPLAY', -16.8, -0.55, 0.32, 500, 'left');
  });
  md.position.set(0, 2.4, 14.01); mon.add(md);
})();
/* Scheibe: gewölbt, mit Glas darüber */
mon.add(mesh(new THREE.PlaneGeometry(31.6, 24.2), new THREE.MeshStandardMaterial({ color: 0x0c0d0b, roughness: 0.4 }), 0, 18.4, 12.6, false));
var sg = new THREE.PlaneGeometry(30, 22.5, 24, 18), pos = sg.attributes.position;
for (var i = 0; i < pos.count; i++) { var px = pos.getX(i) / 15, py = pos.getY(i) / 11.25; pos.setZ(i, 0.9 * (1 - px * px * 0.55) * (1 - py * py * 0.55)); }
sg.computeVertexNormals();
var scrFx = buildScreen(renderer, mq.matches);
var screen = mesh(sg, new THREE.MeshBasicMaterial({ map: scrFx.tex, toneMapped: false }), 0, 18.4, 12.6, false); mon.add(screen);
var glass = mesh(sg.clone(), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 1.4 }), 0, 18.4, 12.7, false); mon.add(glass);
var haloC = document.createElement('canvas'); haloC.width = 256; haloC.height = 200;
(function () { var h = haloC.getContext('2d'), g = h.createRadialGradient(128, 100, 40, 128, 100, 128);
  g.addColorStop(0, 'rgba(60,255,120,0.55)'); g.addColorStop(0.55, 'rgba(40,255,100,0.18)'); g.addColorStop(1, 'rgba(40,255,100,0)');
  h.fillStyle = g; h.fillRect(0, 0, 256, 200); })();
var halo = mesh(new THREE.PlaneGeometry(44, 34), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(haloC), transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 0, 18.4, 14.1, false);
halo.renderOrder = 2; mon.add(halo);
var glow = new THREE.PointLight(0x2bff6a, 1.6, 55, 2); glow.position.set(0, 18, 22); mon.add(glow);

/* ================= Tastatur: 101 Tasten, geformte Kappen, Beschriftung ================= */
var kb = new THREE.Group(); kb.position.set(1.5, 0, 33.5); kb.rotation.y = 0.045; pc.add(kb);
(function () {
  /* Gehäuse: Keil, hinten höher */
  var prof = new THREE.Shape();
  prof.moveTo(-8.5, 0); prof.lineTo(8.5, 0); prof.lineTo(8.5, 3.6); prof.lineTo(-8.5, 1.6); prof.lineTo(-8.5, 0);
  var bg = new THREE.ExtrudeGeometry(prof, { depth: 45.2, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 4, curveSegments: 4 });
  bg.rotateY(Math.PI / 2); bg.computeBoundingBox();
  var bb = bg.boundingBox; bg.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  bg.computeVertexNormals();
  kb.add(mesh(aged(bg, 0.25, 1.4), beigeVC, 0, 0, 0));
  var slope = Math.atan2(2, 17);
  var deck = new THREE.Group(); deck.position.set(0, 3.4, 0); deck.rotation.x = slope; kb.add(deck);
  /* dunkle Mulde unter den Tasten */
  var well = mesh(new THREE.PlaneGeometry(44.4, 13.2), new THREE.MeshStandardMaterial({ color: 0x5f574a, roughness: 0.9 }), 0, 0.015, -0.1, false);
  well.rotation.x = -Math.PI / 2; deck.add(well);

  var u = 1.9, x0 = -23 * u / 2, zr = [-5.35, -2.5, -0.6, 1.3, 3.2, 5.1];
  var D = 1, G = 'gap';
  var rows = [
    [['Esc', 1, D], [G, 1], ['F1', 1, D], ['F2', 1, D], ['F3', 1, D], ['F4', 1, D], [G, .5], ['F5', 1, D], ['F6', 1, D], ['F7', 1, D], ['F8', 1, D], [G, .5], ['F9', 1, D], ['F10', 1, D], ['F11', 1, D], ['F12', 1, D], [G, .5], ['Druck', 1, D], ['Rollen', 1, D], ['Pause', 1, D]],
    [['^'], ['1'], ['2'], ['3'], ['4'], ['5'], ['6'], ['7'], ['8'], ['9'], ['0'], ['ß'], ['´'], ['←', 2, D], [G, .5], ['Einfg', 1, D], ['Pos1', 1, D], ['Bild↑', 1, D], [G, .5], ['Num', 1, D], ['/', 1, D], ['*', 1, D], ['−', 1, D]],
    [['Tab', 1.5, D], ['Q'], ['W'], ['E'], ['R'], ['T'], ['Z'], ['U'], ['I'], ['O'], ['P'], ['Ü'], ['+'], [G, 1.5], [G, .5], ['Entf', 1, D], ['Ende', 1, D], ['Bild↓', 1, D], [G, .5], ['7'], ['8'], ['9'], ['+', 1, D, 2]],
    [['Caps', 1.75, D], ['A'], ['S'], ['D'], ['F'], ['G'], ['H'], ['J'], ['K'], ['L'], ['Ö'], ['Ä'], ['#'], ['↵', 1.25, D], [G, 4], ['4'], ['5'], ['6']],
    [['⇧', 1.25, D], ['<'], ['Y'], ['X'], ['C'], ['V'], ['B'], ['N'], ['M'], [','], ['.'], ['-'], ['⇧', 2.75, D], [G, 1.5], ['↑', 1, D], [G, 1.5], ['1'], ['2'], ['3'], ['↵', 1, D, 2]],
    [['Strg', 1.5, D], [G, 1], ['Alt', 1.5, D], ['', 7], ['AltGr', 1.5, D], [G, 1], ['Strg', 1.5, D], [G, .5], ['←', 1, D], ['↓', 1, D], ['→', 1, D], [G, .5], ['0', 2], [',']]
  ];
  /* deutsches ISO-Enter: zwei Zeilen hoch, oben breiter */
  var list = [];
  rows.forEach(function (row, ri) {
    var x = x0;
    row.forEach(function (k) {
      var w = k[1] || 1;
      if (k[0] !== G) list.push({ t: k[0], x: x + w * u / 2, z: zr[ri] + (k[3] ? u / 2 : 0), w: w, d: k[3] || 1, dark: k[2] === D });
      x += w * u;
    });
  });
  list.push({ t: '', x: x0 + 13.75 * u, z: zr[2], w: 1.25, d: 1, dark: true, iso: true });   /* oberer Teil des Enter */

  /* Kappe: Pyramidenstumpf mit leicht gewölbter Oberseite */
  var cap = new THREE.CylinderGeometry(0.66, 0.9, 1.05, 4, 1); cap.rotateY(Math.PI / 4); cap.scale(Math.SQRT2 * u * 0.5 / 0.9 * 0.92, 1, Math.SQRT2 * u * 0.5 / 0.9 * 0.92);
  cap.translate(0, 0.53, 0); cap.computeVertexNormals();
  var light = new THREE.InstancedMesh(cap, plastic(0xffffff, 0.5), list.length), darkK = new THREE.InstancedMesh(cap, plastic(0xffffff, 0.55), list.length);
  [light, darkK].forEach(function (m) { m.castShadow = true; m.receiveShadow = true; m.count = 0; deck.add(m); });
  var M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();

  /* Beschriftungs-Atlas */
  var cells = {}, nCell = 0, atlas = document.createElement('canvas'); atlas.width = 1024; atlas.height = 512;
  var ag = atlas.getContext('2d'); ag.fillStyle = '#000'; ag.fillRect(0, 0, 1024, 512); ag.fillStyle = '#fff'; ag.textBaseline = 'top';
  function cell(t) {
    if (cells[t] !== undefined) return cells[t];
    var n = nCell++, cx = n % 16, cy = Math.floor(n / 16);
    var big = t.length === 1 || /^[←→↑↓⇧↵]$/.test(t);
    ag.font = (big ? '500 24px' : '500 12.5px') + ' "Geist", system-ui, sans-serif';
    ag.fillText(t, cx * 64 + 9, cy * 64 + 8);
    return (cells[t] = n);
  }
  var legends = [];
  list.forEach(function (k, i) {
    var m = k.dark ? darkK : light, j = m.count++;
    var jit = hash(i * 3.7);
    E.set((jit - 0.5) * 0.02, (hash(i * 1.9) - 0.5) * 0.02, 0); Q.setFromEuler(E);
    S.set(k.w - (k.w > 1 ? 0.06 * k.w : 0), 1, k.d + (k.d > 1 ? 0.53 : 0));
    if (k.iso) { S.set(1.25, 1, 1); }
    P.set(k.x, 0.02 + (jit - 0.5) * 0.04, k.z);
    M.compose(P, Q, S); m.setMatrixAt(j, M);
    var base = k.dark ? 0x9d927b : 0xd9cfb4, l = 0.96 + hash(i * 5.1) * 0.06;
    C.setHex(base).multiplyScalar(l); m.setColorAt(j, C);
    if (k.t) legends.push({ c: cell(k.t), x: k.x - k.w * u / 2 + 0.92, z: k.z - k.d * u / 2 + 0.92 });
  });
  [light, darkK].forEach(function (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  /* Beschriftungen als winzige Flächen auf den Kappen */
  var at = new THREE.CanvasTexture(atlas); at.anisotropy = 8;
  var lg = new THREE.PlaneGeometry(1.15, 1.15); lg.rotateX(-Math.PI / 2);
  var off = new Float32Array(legends.length * 2);
  legends.forEach(function (L, i) { off[i * 2] = (L.c % 16) / 16; off[i * 2 + 1] = 1 - (Math.floor(L.c / 16) + 1) / 8; });
  lg.setAttribute('aCell', new THREE.InstancedBufferAttribute(off, 2));
  var lm = new THREE.MeshStandardMaterial({ color: 0x2a251e, alphaMap: at, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  lm.onBeforeCompile = function (sh) {
    sh.vertexShader = 'attribute vec2 aCell;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vUv = vUv * vec2(0.0625, 0.125) + aCell;');
  };
  var lms = new THREE.InstancedMesh(lg, lm, legends.length);
  legends.forEach(function (L, i) { M.makeTranslation(L.x, 1.075, L.z); lms.setMatrixAt(i, M); });
  deck.add(lms);
  /* Anzeigen oben rechts */
  [0, 1, 2].forEach(function (n) { deck.add(mesh(new THREE.BoxGeometry(0.5, 0.12, 0.3), n === 0 ? ledG : dark, x0 + (19.6 + n * 1.2) * u, 0.06, -5.35, false)); });
  var kd = decal(14, 2.2, 48, function (g) {
    label(g, 'Num', 0.6 * u + 1.0, 1.55, 0.36); label(g, 'Caps', 1.8 * u + 1.0, 1.55, 0.36); label(g, 'Rollen', 3.0 * u + 1.0, 1.55, 0.36);
    label(g, 'LEINSLE', 7.0 + 2.6, 0.75, 0.55, 'rgba(60,52,40,0.85)', 600);
  });
  kd.rotation.x = -Math.PI / 2; kd.position.set(x0 + 19.6 * u - 1.0 + 7 - 1.1, 0.02, -5.35 + 0.35); deck.add(kd);
})();

/* Kabel: Spiralkabel der Tastatur, Monitorkabel */
(function () {
  var path = new THREE.CatmullRomCurve3([new THREE.Vector3(-16, 2.6, 25.2), new THREE.Vector3(-21, 0.7, 24.2), new THREE.Vector3(-25.6, 0.7, 19), new THREE.Vector3(-26, 0.7, 8), new THREE.Vector3(-25.2, 0.7, -6)]);
  var N = 900, fr = path.computeFrenetFrames(N, false), pts = [];
  for (var q = 0; q <= N; q++) {
    var p = path.getPointAt(q / N), a = q * 0.42, coil = q / N < 0.72 ? 0.48 : 0.06;
    pts.push(p.clone().addScaledVector(fr.normals[q], Math.cos(a) * coil).addScaledVector(fr.binormals[q], Math.sin(a) * coil));
  }
  var cm = new THREE.MeshStandardMaterial({ color: 0x2a2825, roughness: 0.42 });
  pc.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 2400, 0.16, 6), cm));
  var mc = new THREE.CatmullRomCurve3([new THREE.Vector3(6, 30, -22), new THREE.Vector3(9, 20, -24), new THREE.Vector3(12, 10, -21), new THREE.Vector3(14, 4, -19.3)]);
  pc.add(mesh(new THREE.TubeGeometry(mc, 60, 0.45, 10), cm));
})();

/* ================= Licht und Schatten ================= */
scene.add(new THREE.HemisphereLight(0xfff7ea, 0x5d5548, 0.34));
var key = new THREE.DirectionalLight(0xfff3e2, 2.1); key.position.set(-80, 95, 55); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.camera.left = -62; key.shadow.camera.right = 62; key.shadow.camera.top = 62; key.shadow.camera.bottom = -62;
key.shadow.radius = 5; key.shadow.bias = -0.0003; key.shadow.normalBias = 0.03; scene.add(key);
var fill = new THREE.DirectionalLight(0xdfe6ff, 0.22); fill.position.set(80, 30, 60); scene.add(fill);
var rim = new THREE.DirectionalLight(0xfff0dc, 0.55); rim.position.set(60, 50, -90); scene.add(rim);
var ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.2 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; pc.add(ground);
/* weiche Kontaktschatten (Umgebungsverdeckung) */
var aoC = document.createElement('canvas'); aoC.width = aoC.height = 128;
(function () { var a = aoC.getContext('2d'), g = a.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(0.6, 'rgba(0,0,0,0.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); a.fillStyle = g; a.fillRect(0, 0, 128, 128); })();
var aoT = new THREE.CanvasTexture(aoC);
function aoPlane(w, d, x, y, z, o) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: aoT, transparent: true, depthWrite: false, opacity: o })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return m; }
pc.add(aoPlane(66, 56, 0, 0.04, 0, 0.9));
kb.add(aoPlane(54, 24, 0, 0.05, 0, 0.75));
mon.add(aoPlane(20, 18, 0, -2.18, 0, 0.8));
pc.rotation.y = -0.62;
/* 26.12.: Licht hängt am Rechner, der Schatten wird nur einmal berechnet */
key.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.62); pc.add(key); pc.add(key.target);
/* ================= Spirale aus Ziffern (26.12.: auf der Grafikkarte, im selben Bild wie der Rechner) ================= */
var RQ = 1.12, fxScene = new THREE.Scene(), fxCam = new THREE.Camera(), fxMesh = null;
var fxU = { at: scrU.at, res: { value: new THREE.Vector2(1, 1) }, pr: { value: 1 }, t: { value: 0 }, k: { value: 0 }, dive: { value: 0 }, zoom: { value: 1 }, shift: { value: 0 },
  rot: { value: 0 }, hole: { value: 0 }, cross: { value: 0 }, cell: { value: 60 }, r0: { value: 20 }, nr: { value: 30 }, vel: { value: 0 } };
var FX_MASK = 'uniform vec2 res; uniform float pr, hole, cross; float rad(){ return distance(gl_FragCoord.xy / pr, res * .5); } float diag(){ return length(res); }' +
  'float mask(float r){ float hr = hole * diag() * .6; return hole > 0. ? smoothstep(hr * .93, hr, r) : 1.; }';
function fxMat(o) {
  return new THREE.ShaderMaterial({ uniforms: fxU, vertexShader: o.v, fragmentShader: o.f, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
}
(function () {                                            /* Grund: Tiefe, Zeilen der Röhre, Leuchten in der Mitte, Rand der Öffnung */
  var q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fxMat({
    v: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    f: FX_MASK + ' uniform float k, dive;' +
      'void main(){ float r = rad(), D = diag(); vec3 c = mix(vec3(.024, .165, .063), vec3(.004, .027, .012), clamp(r / (D * .6), 0., 1.));' +
      'c += vec3(.02, .30, .12) * exp(-r * r / (D * D * .012)) * (.25 + dive * .75) * k;' +
      'float ln = step(2., mod(res.y - gl_FragCoord.y / pr, 3.)); c *= 1. - .22 * ln * max(0., 1. - k / .6);' +
      'c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.55) - .5) / 200.;' +
      'float m = mask(r), hr = hole * D * .6, w = 5. + D * .02, e = (r - hr * .965);' +
      'vec3 rim = hole > 0. ? vec3(.17, 1., .42) * (exp(-e * e / (w * w)) * .22 + exp(-abs(e) / 1.6) * .35) * (1. - hole) : vec3(0.);' +
      'gl_FragColor = vec4(c * m + rim, m) * cross; }' }));
  q.frustumCulled = false; q.renderOrder = 0; fxScene.add(q);
})();
var glyphMat = fxMat({
  v: ['attribute vec4 aA, aB; attribute vec2 aC; uniform vec2 res; uniform float t, k, dive, zoom, shift, rot, cell, r0, nr, vel; varying vec2 vU; varying vec4 vD;', GLSL_DIGIT,
    'float ez(float x){ x = clamp(x, 0., 1.); return x < .5 ? 4. * x * x * x : 1. - pow(-2. * x + 2., 3.) * .5; }',
    'void main(){ vec2 c = res * .5, p = c, ax = vec2(1., 0.), s = vec2(0.); float al = 0., D = length(res); vU = uv; vec3 d = dig(aC.x, t); vD = vec4(d, 0.);',
    /* Ringe des Tunnels wandern endlos nach außen */
    'if (aA.x < .5) { float u = mod(aB.w + shift, nr), R = r0 * pow(1.12, u), A = aB.y + rot * (1. + aB.w * .012); vec2 n = vec2(cos(A), sin(A));',
    '  p = c + n * R; float z = R * .075; s = vec2(z, z * 1.25 * (1. + min(.9, vel) * smoothstep(D * .08, D * .5, R))); ax = vec2(-n.y, n.x);',
    '  al = aB.z * clamp((k - .05) * 1.4 - aB.w * .004, 0., 1.) * min(1., u / 4.) * min(1., (nr - u) / 2.) * smoothstep(36., 60., R); if (R > D * .75) al = 0.; }',
    /* Raster der Scheibe verdreht sich zu Bögen und geht in die Ringe über */
    'else if (aA.x < 1.5) { float kk = ez(k * 1.35 - abs(aA.z - c.y) / res.y * .35); al = aB.z * (aB.w > .5 ? 1. - clamp((kk - .75) / .25, 0., 1.) : 1. - kk);',
    '  float R = aB.x * zoom, A = aB.y + rot * kk, ch = cell * 1.225, fy = aA.z + mod(t * aC.y * ch, ch) * (1. - kk), z = mix(aA.w, max(3., R * .075), kk), th = (A * kk + 1.5708) * kk;',
    '  p = mix(vec2(aA.y, fy), c + vec2(cos(A), sin(A)) * R, kk); s = vec2(z, z * 1.25); ax = vec2(cos(th), sin(th)); }',
    /* feine Fahrtstreifen */
    'else { float a = aB.y + rot * .6, r1 = aB.x * D * .6 * (.6 + zoom * .4), r2 = r1 * (1. + aB.z * (.5 + dive * 3.)); vec2 n = vec2(cos(a), sin(a)); p = c + n * (r1 + r2) * .5; ax = n; s = vec2(r2 - r1, 1.4); al = dive * .2; vD.w = 1.; }',
    'if (al < .01) { gl_Position = vec4(2., 2., 2., 1.); return; }',
    'vec2 ay = vec2(-ax.y, ax.x), q = p + ax * position.x * s.x - ay * position.y * s.y; vD.w += min(al * 1.3, 1.) * .5;',
    'gl_Position = vec4(q.x / res.x * 2. - 1., 1. - q.y / res.y * 2., 0., 1.); }'].join('\n'),
  f: FX_MASK + 'uniform sampler2D at; varying vec2 vU; varying vec4 vD;' +
    'void main(){ float ln = step(.9, vD.w), al = (vD.w - ln) * 2.; vec3 c; if (ln > .5) c = vec3(.11, 1., .37) * vU.x * (1. - vU.x) * 4.;' +
    'else { vec4 a = texture2D(at, vec2((vU.x + vD.x) * .5, vU.y)), b = texture2D(at, vec2((vU.x + vD.y) * .5, vU.y)), g = mix(vec4(a.rgb * a.a, a.a), vec4(b.rgb * b.a, b.a), vD.z); c = g.rgb * 1.15; }' +
    'gl_FragColor = vec4(c * al * mask(rad()) * cross, 0.); }'
});
function buildFx() {
  var A = [], B = [], C = [], n = 0, cx = W / 2, cy = H / 2, diag = Math.hypot(W, H);
  var cols = desk ? 16 : 8, cell = W / cols, chh = cell * 1.225, rows = Math.ceil(H / chh) + 2, i;
  /* Tunnel: Ringe mit fester Zeichenzahl */
  var R0 = diag * 0.025, NR = Math.ceil(Math.log(diag * 1.3 / R0) / Math.log(RQ));
  for (var ring = 0; ring < NR; ring++) { var off = hash(ring) * 6.28; for (i = 0; i < 64; i++) { n++; A.push(0, 0, 0, 0); B.push(0, off + i * 6.28319 / 64, 0.35 + 0.65 * hash(n * 3.3), ring); C.push(n, 0); } }
  /* Raster wie auf der Scheibe, nur groß */
  for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
    var x = (c + 0.5) * cell, y = (r + 0.5) * chh - (rows * chh - H) / 2, dy = y - cy, R = Math.max(diag * 0.035, Math.abs(dy) + cell * 0.2), arc = (x - cx) / R;
    n++; A.push(1, x, y, cell * 0.95); B.push(R, dy < 0 ? -Math.PI / 2 + arc : Math.PI / 2 - arc, 0.45 + 0.55 * hash(n * 7.7), Math.abs(arc) < Math.PI * 0.95 ? 1 : 0); C.push(n, (6 + hash((c + 1) * 5.3) * 22) / 43.6);
  }
  for (i = 0; i < 160; i++) { n++; A.push(2, 0, 0, 0); B.push(0.15 + hash(i * 4.7) * 0.9, hash(i * 9.1) * 6.283, 0.08 + hash(i * 2.3) * 0.25, 0); C.push(n, 0); }
  var g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1);
  g.index = p.index; g.attributes.position = p.attributes.position; g.attributes.uv = p.attributes.uv; g.instanceCount = n;
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4));
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(C), 2));
  if (fxMesh) { fxMesh.geometry.dispose(); fxMesh.geometry = g; }
  else { fxMesh = new THREE.Mesh(g, glyphMat); fxMesh.frustumCulled = false; fxMesh.renderOrder = 1; fxScene.add(fxMesh); }
  fxU.res.value.set(W, H); fxU.pr.value = renderer.getPixelRatio(); fxU.cell.value = cell; fxU.r0.value = R0; fxU.nr.value = NR;
}
var wasZoom = 0;
function drawFx(t, k, dive, hole, rot, cross, dt) {
  var lz = Math.log(18) * Math.pow(dive, 1.25), v = dt > 0 ? Math.abs(lz - wasZoom) / dt : 0; wasZoom = lz;
  fxU.vel.value += (Math.min(1.2, v * 0.35) - fxU.vel.value) * (1 - Math.exp(-dt * 10));
  fxU.t.value = t; fxU.k.value = k; fxU.dive.value = dive; fxU.zoom.value = Math.exp(lz); fxU.shift.value = lz / Math.log(RQ) + t * 0.35 * dive;
  fxU.rot.value = rot; fxU.hole.value = hole; fxU.cross.value = cross;
  renderer.autoClear = cross >= 1; renderer.render(fxScene, fxCam); renderer.autoClear = true;
}

  /* ================= Kamera: Startbild und Fahrt in den Bildschirm ================= */
  var target0 = new THREE.Vector3(0, 22, 10), camStart = new THREE.Vector3(), camEnd = new THREE.Vector3(), targetEnd = new THREE.Vector3();
  var mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  var scW = new THREE.Vector3(), scQ = new THREE.Quaternion(), scN = new THREE.Vector3();
  function poses() {
    scene.updateMatrixWorld(true);
    screen.getWorldPosition(scW);
    scN.set(0, 0, 1).applyQuaternion(screen.getWorldQuaternion(scQ));
    targetEnd.copy(scW); targetEnd.y += 0.6;
    /* Abstand so, dass die Scheibe das Bild ganz füllt */
    var tanV = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), asp = W / H;
    var dist = Math.min(11 / tanV, 14.2 / (tanV * asp)) * 0.92;
    camEnd.copy(scW).addScaledVector(scN, dist + 0.9);
    /* Startbild: auf schmalen Flächen weiter weg, damit der ganze Rechner hineinpasst */
    var far = mq.matches ? 0.84 : clamp(0.9 / asp, 0.95, 2) * 0.92;   /* 24.12.: Rechner größer im Bild */
    camStart.set(-30, 48, 168).multiplyScalar(far).add(target0);
  }
  function size() {
    desk = mq.matches && !reduce;
    W = Math.max(1, fig.clientWidth); H = Math.max(1, fig.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(Math.min(dpr, 1.6)); renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.updateProjectionMatrix();
    if (desk) buildFx();
    poses();
    renderer.shadowMap.needsUpdate = true;
  }

  /* ================= Ablauf ================= */
  function progress() {
    if (!desk) return 0;
    var r = track.getBoundingClientRect(), run = r.height - window.innerHeight;
    return clamp(-r.top / (run || 1), 0, 1);
  }
  function smoothst(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function smoother(x) { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }
  var t0 = performance.now(), clear = false, ps = 0, lastNow = 0, wasTo = -1;
  var vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
  function render(now) {
    var dt = Math.min(0.05, (now - (lastNow || now)) / 1000); lastNow = now;
    var t = reduce ? 4 : (now - t0) / 1000;
    var pr = progress();
    ps += (pr - ps) * (1 - Math.exp(-dt * 12)); if (Math.abs(pr - ps) < 1e-5 || reduce) ps = pr;   /* gedämpft: Mausrad-Stufen ruckeln nicht */
    var p = ps;
    /* 26.12.: Strecke nur noch 100vh. 0–0,56 Fahrt in den Bildschirm · 0,49–0,59 Übergang · 0,54–0,78 Verdrehen · 0,64–1 Flug, ab 0,80 öffnet sich die Mitte.
       Die Phasen überlappen, damit nirgends ein Stillstand entsteht; die Spirale ist etwa halb so lang wie zuvor */
    var dolly = smoother(p / 0.56);
    var cross = desk ? smoothst((p - 0.49) / 0.1) : 0;
    var k = clamp((p - 0.54) / 0.24, 0, 1);
    var dive = clamp((p - 0.64) / 0.36, 0, 1);
    var hole = Math.pow(clamp((p - 0.80) / 0.185, 0, 1), 1.7);
    var rot = t * 0.06 + smoothst((p - 0.5) / 0.62) * 2.3;

    var to = Math.round(Math.min(1, dolly * 1.25) * 1e4) / 1e4;
    if (to !== wasTo) { wasTo = to; stage.style.setProperty('--to', to); }
    stage.classList.toggle('is-lit', hole > 0.001);
    if (hole >= 1) { if (!clear) { clear = true; renderer.clear(); } return; }        /* ganz offen: nichts mehr zu zeichnen */
    clear = false;
    if (cross < 1) {
      mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 3.5)); mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 3.5));
      pc.rotation.y = -0.62 + mouse.sx * 0.06 * (1 - dolly) + Math.sin(t * 0.4) * 0.012 * (1 - dolly);
      pc.rotation.x = mouse.sy * 0.025 * (1 - dolly);
      poses();
      /* Desktop: Rechner steht rechts neben dem Text. Schmal: samt Tastatur auf der Mittelachse */
      cam.setViewOffset(W, H, (mq.matches ? -W * 0.24 : -Math.min(W, H * 0.9) * 0.075) * (1 - dolly), 0, W, H);
      /* Kamera auf einer Kurve: erst leicht seitlich herum, dann gerade in die Scheibe */
      vC.copy(camEnd).lerp(camStart, 0.45); vC.x = camEnd.x + (camStart.x - camEnd.x) * 0.15; vC.y = camEnd.y + 6;
      var a1 = 1 - dolly;
      vA.copy(camStart).multiplyScalar(a1 * a1).addScaledVector(vC, 2 * a1 * dolly).addScaledVector(camEnd, dolly * dolly);
      vB.lerpVectors(target0, targetEnd, smoother(dolly * 1.1));
      cam.position.copy(vA); cam.lookAt(vB); cam.rotateZ(Math.sin(dolly * Math.PI) * 0.035);
      scrFx.draw(t);
      glow.intensity = 1.6 + Math.sin(t * 7) * 0.08;
      halo.material.opacity = (0.3 + Math.sin(t * 9) * 0.015) * (1 - dolly * 0.7);
      hddMat.color.setHex(hash(Math.floor(t * 11)) > 0.72 ? 0xff5232 : 0x4a1810);
      renderer.render(scene, cam);
    }
    if (cross > 0) drawFx(t, k, dive, hole, rot, cross, dt);
  }

  /* Nur zeichnen, wenn man es sieht; während des Intros nur ein Standbild */
  var raf = 0, visible = true, introWait = document.documentElement.classList.contains('intro-run');
  function loop(now) { raf = 0; render(now); if (!reduce && visible && !introWait && !document.hidden) raf = requestAnimationFrame(loop); }
  function wake() { if (!raf) raf = requestAnimationFrame(loop); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[en.length - 1].isIntersecting; if (visible) wake(); }, { rootMargin: '10% 0px' }).observe(fig);
  }
  function introOver() { if (!introWait) return; introWait = false; t0 = performance.now(); wake(); }
  window.addEventListener('intro:reveal', introOver);
  window.addEventListener('intro:done', introOver);
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('scroll', function () { if (reduce) wake(); }, { passive: true });
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || !desk) return;
    mouse.x = e.clientX / window.innerWidth * 2 - 1; mouse.y = e.clientY / window.innerHeight * 2 - 1;
  }, { passive: true });
  var rT = 0;
  window.addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(function () { if (fig.clientWidth === W && fig.clientHeight === H && desk === (mq.matches && !reduce)) return; size(); wake(); }, 120); });
  glc.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fig.classList.add('pc--off'); });
  size();
  if (desk) { fxU.cross.value = 1; renderer.render(fxScene, fxCam); }        /* Spirale einmal vorab zeichnen, damit der erste Übergang nicht hakt */
  wake();
  fig.classList.add('is-on');
}

  function start() {
    if (start.done) return; start.done = true;
    try {
      if (!window.THREE) {
        var src = document.getElementById('three-src');
        if (src) { var sc = document.createElement('script'); sc.textContent = src.textContent; document.head.appendChild(sc); src.remove(); }
      }
      if (!window.THREE) return;
      build();
    } catch (e) { fig.classList.add('pc--off'); }
  }
  function ready() { if (document.fonts && document.fonts.ready) document.fonts.ready.then(start, start); else start(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();