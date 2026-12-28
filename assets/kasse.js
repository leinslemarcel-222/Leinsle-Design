/* Leinsle Design · Preise: alte Registrierkasse, aus der der Bon herausfährt.
   Frei gestaltet, gleiche Oberflächen und gleiches Licht wie der Rechner auf der Startseite. */
(function () {
  'use strict';
  var fig = document.querySelector('.till'); if (!fig) return;
  var cv = fig.querySelector('canvas');
  /* Anmerkungen erscheinen, sobald der Abschnitt gut im Bild steht */
  var sec = fig.closest('.pr');
  if (sec) { if ('IntersectionObserver' in window) { var seen = new IntersectionObserver(function (en) { if (en[en.length - 1].isIntersecting) { sec.classList.add('is-on'); seen.disconnect(); } }, { threshold: 0.5 }); seen.observe(fig); } else sec.classList.add('is-on'); }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* 28.12.: Der Bon druckt vier Pakete nacheinander, die Anzeige nennt dabei den Preis. Danach verbinden Linien Text und Zeile */
  var STOPP = [13.3, 21, 28.8, 35.9, 45.8], PREISE = ['200 €', '349 €', '499 €', 'AUF ANFRAGE'], ZUG = 0.42, PAUSE = 0.24, TAKT = ZUG + PAUSE, DAUER = STOPP.length * TAKT - PAUSE;
  function weg(t) { if (t <= 0) return 0; var i = Math.min(STOPP.length - 1, Math.floor(t / TAKT)), a = i ? STOPP[i - 1] : 0, q = clamp((t - i * TAKT) / ZUG, 0, 1) * 7, n = Math.floor(q), f = clamp((q - n) / 0.88, 0, 1); return a + (STOPP[i] - a) * Math.min(1, (n + f * f * (3 - 2 * f)) / 7); }
  function preis(t) { if (t < 0) return ''; var i = Math.min(3, Math.floor(t / TAKT)); return t - i * TAKT > ZUG * 0.8 ? PREISE[i] : i ? PREISE[i - 1] : ''; }
  var texte = sec ? [].slice.call(sec.querySelectorAll('.pk')) : [], svg = sec && sec.querySelector('.pk__l'), gezogen = false;
  var ZIEL = [[22, -20.3], [30.6, 11.9], [39.2, -19.6], [47, 11.3]];      /* Zeilen und Kanten des Bons, in Hundertsteln der Fensterhöhe, ab der Mitte */
  function linien() {
    if (!svg || !svg.clientWidth || getComputedStyle(svg).display === 'none') return; var W = svg.clientWidth, h = Math.max(window.innerHeight / 100, 6.4);
    svg.innerHTML = texte.map(function (e, i) { var l = i % 2 === 0, a = e.offsetLeft, b = a + e.offsetWidth, y = Math.round(e.offsetTop) + 0.5, x = W / 2 + ZIEL[i][1] * h, z = ZIEL[i][0] * h; return '<g' + (gezogen ? ' class="da"' : '') + '><path pathLength="1" d="M' + (l ? a : b) + ' ' + y + 'H' + (l ? b : a) + 'L' + x.toFixed(1) + ' ' + z.toFixed(1) + '"/><circle cx="' + x.toFixed(1) + '" cy="' + z.toFixed(1) + '" r="3.5"/></g>'; }).join('');
  }
  function zeige(t) {
    texte.forEach(function (e, i) { if (t > i * TAKT + ZUG) e.classList.add('da'); });
    if (t > DAUER && !gezogen && svg) { gezogen = true; [].forEach.call(svg.children, function (g, i) { setTimeout(function () { g.classList.add('da'); }, i * 110); }); }
  }
  function malen(g, W, mono, dash) {
    var M = 100, R = W - M; function re(s, y) { g.textAlign = 'right'; g.fillText(s, R, y); g.textAlign = 'left'; } function gross(s, px, y) { if ('letterSpacing' in g) g.letterSpacing = (-px * 0.05) + 'px'; mono(px, 600); g.fillText(s, M - px * 0.04, y); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
    mono(66, 600); g.fillText('LEINSLE DESIGN', M, 175); dash(250);
    [['ONEPAGER', '1 SEITE', '200 €'], ['WEBSITE', 'BIS 5 SEITEN', '349 €'], ['WEBSITE GROSS', 'BIS 10 SEITEN', '499 €']].forEach(function (z, i) { var y = 250 + i * 370; mono(72, 500); g.fillText(z[0], M, y + 108); mono(58, 500); re(z[1], y + 108); gross(z[2], 196, y + 290); dash(y + 370); });
    mono(72, 500); g.fillText('NACH MASS', M, 1462); mono(58, 500); re('SHOP, APP', 1462); gross('AUF ANFRAGE', 156, 1632); dash(1716);
    mono(58, 600); g.fillText('IMMER DABEI', M, 1808); mono(58, 500); ['DESIGN UND PROGRAMMIERUNG', 'HANDY-ANSICHT', 'VERÖFFENTLICHUNG', '2 KORREKTURRUNDEN'].forEach(function (s, i) { g.fillText(s, M, 1884 + i * 72); });
  }
function build() {
  if (sec && !reduce) sec.classList.add('druckt'); linien(); if (reduce) zeige(99);
  var THREE = window.THREE;
  var renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.66;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0, 0);
  var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 2000);
  (function () {
    var env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.BoxGeometry(100, 100, 100), new THREE.MeshBasicMaterial({ color: 0x6f6a62, side: THREE.BackSide })));
    function box(w, h, x, y, z, c) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); }
    box(60, 30, -30, 40, 30, 0xffffff); box(40, 60, 48, 10, 20, 0xdedad2); box(80, 20, 0, -45, 0, 0x2a2724); box(34, 24, -20, 30, 46, 0xffffff);
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0.035).texture;
  })();

  /* ---------- Oberflächen ---------- */
  function noise(lo, hi, rep) {
    var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'), d = g.createImageData(256, 256);
    for (var i = 0; i < d.data.length; i += 4) { var v = lo + (Math.random() * (hi - lo) | 0); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
  }
  var grain = noise(140, 215, 0.25);
  function plastic(c, r) { return new THREE.MeshStandardMaterial({ color: c, roughness: r, roughnessMap: grain, bumpMap: grain, bumpScale: 0.006, envMapIntensity: 0.5 }); }
  var beige = plastic(0xb9aa86, 0.6), light = plastic(0xc4b795, 0.58), panel = plastic(0xada07f, 0.62);
  var keyL = plastic(0xd2c7a9, 0.5), keyD = plastic(0x857a63, 0.55), keyO = plastic(0x86300a, 0.5); keyO.toneMapped = false;
  var dark = new THREE.MeshStandardMaterial({ color: 0x141412, roughness: 0.8 });
  var charcoal = new THREE.MeshStandardMaterial({ color: 0x2c2b28, roughness: 0.5, envMapIntensity: 0.6 });
  var chrome = new THREE.MeshStandardMaterial({ color: 0xc8c4bb, metalness: 0.95, roughness: 0.28, envMapIntensity: 1.2 });

  function rbox(w, h, d, r) {
    var x = w / 2, y = h / 2, s = new THREE.Shape(); r = Math.min(r, x - 0.01, y - 0.01);
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    var b = Math.min(r * 0.7, d * 0.2), g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.9, bevelSegments: 4, curveSegments: 8 });
    g.center(); g.computeVertexNormals(); return g;
  }
  function mesh(g, m, x, y, z, cast) { var o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = cast !== false; o.receiveShadow = true; return o; }
  function decal(w, h, px, draw) {
    var c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
    var g = c.getContext('2d'); g.scale(px, px); g.textBaseline = 'middle'; draw(g);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    var o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    o.receiveShadow = true; return o;
  }

  var till = new THREE.Group(); scene.add(till);
  var W0 = 42;
  /* ---------- Geldlade ---------- */
  till.add(mesh(rbox(46, 7.6, 44.2, 1), beige, 0, 4.4, -2.1));
  till.add(mesh(rbox(43.6, 5.7, 0.4, 0.5), dark, 0, 4.3, 20.0, false));
  var dr = new THREE.Group(); till.add(dr); dr.add(mesh(rbox(43, 5.1, 1.2, 0.5), panel, 0, 4.3, 20.4));
  dr.add(mesh(rbox(13, 0.9, 0.5, 0.4), dark, 0, 2.7, 20.95, false));
  var lock = mesh(new THREE.CylinderGeometry(0.95, 1, 0.7, 32), chrome, 17.6, 4.5, 21.1); lock.rotation.x = Math.PI / 2; dr.add(lock);
  dr.add(mesh(new THREE.BoxGeometry(0.22, 1, 0.2), dark, 17.6, 4.5, 21.45, false));
  var nm = decal(16, 2, 60, function (g) { g.font = '600 1.15px "Geist", sans-serif'; g.fillStyle = 'rgba(60,52,40,.9)'; g.fillText('LEINSLE', 0.2, 1); });
  nm.position.set(-12, 4.5, 21.02); dr.add(nm);
  [[-20, 16], [20, 16], [-20, -16], [20, -16]].forEach(function (f) { till.add(mesh(new THREE.CylinderGeometry(1.2, 1.3, 0.7, 20), dark, f[0], 0.35, f[1], false)); });

  /* ---------- Aufbau: Tastenfeld vorn, Anzeige dahinter, Druckwerk oben ---------- */
  (function () {
    var p = new THREE.Shape(), q = [[-17.5, 8.6], [-17.5, 10.5], [2, 15], [4.5, 20.5], [17, 20.9], [17.5, 8.6]];
    q.forEach(function (a, i) { if (i) p.lineTo(a[0], a[1]); else p.moveTo(a[0], a[1]); }); p.lineTo(q[0][0], q[0][1]);
    var g = new THREE.ExtrudeGeometry(p, { depth: W0 - 1.2, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.6, bevelSegments: 5 });
    g.rotateY(Math.PI / 2); g.translate(-(W0 - 1.2) / 2, 0, 0);
    till.add(mesh(g, light));
    till.add(mesh(new THREE.BoxGeometry(41, 0.4, 34.6), dark, 0, 8.15, 0, false));
  })();

  /* ---------- Tasten ---------- */
  var deck = new THREE.Group(); deck.position.set(0, 13.3, 7.9); deck.rotation.x = Math.atan2(4.5, 19.5); till.add(deck);
  var sumKey;
  (function () {
    var well = mesh(new THREE.PlaneGeometry(36.6, 15.4), new THREE.MeshStandardMaterial({ color: 0x5f574a, roughness: 0.9 }), 0, 0.04, 0, false); well.rotation.x = -Math.PI / 2; deck.add(well);
    var atlas = document.createElement('canvas'); atlas.width = atlas.height = 1024; var ag = atlas.getContext('2d'), n = 0;
    ag.textAlign = 'center'; ag.textBaseline = 'middle';
    var at = new THREE.CanvasTexture(atlas); at.encoding = THREE.sRGBEncoding; at.anisotropy = 8;
    var lm = new THREE.MeshStandardMaterial({ map: at, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
    var u = 3.6, x0 = -18, z0 = -7.2;
    function key(t, cx, cz, w, d, mat, col) {
      var gr = new THREE.Group(); gr.position.set(x0 + (cx + w / 2) * u, 0, z0 + (cz + d / 2) * u); deck.add(gr);
      var kw = w * u - 0.5, kd = d * u - 0.5, c = new THREE.CylinderGeometry(0.8, 1, 1.5, 4, 1); c.rotateY(Math.PI / 4);
      var P = c.attributes.position, i;
      for (i = 0; i < P.count; i++) {                       /* Kappe: Rand oben überall gleich schräg */
        var top = P.getY(i) > 0, sx = Math.sign(Math.round(P.getX(i) * 100)), sz = Math.sign(Math.round(P.getZ(i) * 100));
        P.setXYZ(i, sx * (kw / 2 - (top ? 0.38 : 0)), top ? 1.5 : 0, sz * (kd / 2 - (top ? 0.38 : 0)));
      }
      c = c.toNonIndexed(); c.computeVertexNormals(); gr.add(mesh(c, mat));
      if (t) {
        var gx = n % 8, gy = Math.floor(n / 8); n++;
        ag.fillStyle = col || '#2a251e'; ag.font = '600 ' + (t.length > 2 ? 35 : 66) + 'px "Geist", sans-serif'; ag.fillText(t, gx * 128 + 64, gy * 128 + 66);
        var ps = t.length > 2 ? 5 : 2.6, pl = new THREE.PlaneGeometry(ps, ps), U = pl.attributes.uv;
        for (i = 0; i < 4; i++) U.setXY(i, (gx + U.getX(i)) / 8, 1 - (gy + 1 - U.getY(i)) / 8);
        var l = new THREE.Mesh(pl, lm); l.rotation.x = -Math.PI / 2; l.position.y = 1.515; gr.add(l);
      }
      return gr;
    }
    var r, c;
    for (r = 0; r < 4; r++) for (c = 0; c < 4; c++) key('', c, r, 1, 1, c === 0 ? keyD : keyL);
    [['7', '8', '9'], ['4', '5', '6'], ['1', '2', '3']].forEach(function (row, ri) { row.forEach(function (t, ci) { key(t, 4.5 + ci, ri, 1, 1, keyL); }); });
    key('0', 4.5, 3, 2, 1, keyL); key('00', 6.5, 3, 1, 1, keyL);
    key('C', 8, 0, 1, 1, keyD); key('×', 9, 0, 1, 1, keyD); key('−', 8, 1, 1, 1, keyD); key('+', 9, 1, 1, 1, keyD);
    sumKey = key('SUMME', 8, 2, 2, 2, keyO, '#fff');
    at.needsUpdate = true;
  })();

  /* ---------- Anzeige: grüne Ziffern ---------- */
  var dc = document.createElement('canvas'); dc.width = 1360; dc.height = 180; var dg = dc.getContext('2d');
  var dt = new THREE.CanvasTexture(dc); dt.encoding = THREE.sRGBEncoding; dt.anisotropy = 8;
  var disp = new THREE.Group(); disp.position.set(0, 18, -2.65); disp.rotation.x = -Math.atan2(2.5, 5.5); till.add(disp);
  disp.add(mesh(rbox(36, 5, 0.5, 0.5), charcoal, 0, 0, 0.05, false));
  disp.add(mesh(new THREE.PlaneGeometry(34, 4.2), new THREE.MeshBasicMaterial({ map: dt, toneMapped: false }), 0, 0, 0.32, false));
  function show(txt) {
    dg.shadowBlur = 0; dg.fillStyle = '#031008'; dg.fillRect(0, 0, 1360, 180);
    dg.font = '500 128px "Geist Mono", monospace'; dg.textAlign = 'center'; dg.textBaseline = 'middle';
    var N = 15, w = 1290 / N, s = txt;
    while (s.length < N) s = ' ' + s;
    for (var i = 0; i < N; i++) {
      dg.fillStyle = 'rgba(61,255,122,.07)'; dg.shadowBlur = 0; dg.fillText('8', 35 + (i + 0.5) * w, 98);
      if (s[i] !== ' ') { dg.fillStyle = '#4dff86'; dg.shadowColor = 'rgba(0,255,90,.9)'; dg.shadowBlur = 24; dg.fillText(s[i], 35 + (i + 0.5) * w, 98); }
    }
    dt.needsUpdate = true;
  }

  /* ---------- Druckwerk mit Schlitz und Abreißkante ---------- */
  var SY = 23.4, SZ = -10;
  till.add(mesh(rbox(34, 2.6, 8, 0.7), beige, 0, 22.2, SZ));
  till.add(mesh(rbox(30, 0.3, 1.5, 0.1), dark, 0, SY + 0.16, SZ, false));
  (function () {
    var s = new THREE.Shape(), k, n = 58, w = 29.4; s.moveTo(-w / 2, 0);
    for (k = 0; k < n; k++) { s.lineTo(-w / 2 + (k + 0.5) * w / n, 0.95); s.lineTo(-w / 2 + (k + 1) * w / n, 0.65); }
    s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0);
    till.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), chrome, 0, SY + 0.1, SZ + 0.75));
  })();

  /* ---------- Bon ---------- */
  var PW = 28, PL = 48, OUT = 45.8, PX = 48;
  var pc = document.createElement('canvas'); pc.width = PW * PX; pc.height = PL * PX;
  (function () {
    var g = pc.getContext('2d'), M = 100, R = pc.width - M; g.fillStyle = '#fffefa'; g.fillRect(0, 0, pc.width, pc.height);
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, 0);          /* gezackte Abrisskante oben */
    for (var k = 0, n = 48, s = pc.width / n; k < n; k++) { g.lineTo((k + 0.5) * s, 20); g.lineTo((k + 1) * s, 0); } g.fill();
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#1d1c1a'; g.textBaseline = 'alphabetic';
    function mono(px, wt) { g.font = wt + ' ' + px + 'px "Geist Mono", monospace'; }
    function dash(y) { g.strokeStyle = '#55524c'; g.lineWidth = 6; g.setLineDash([16, 14]); g.beginPath(); g.moveTo(M, y); g.lineTo(R, y); g.stroke(); }
    malen(g, pc.width, mono, dash);
  })();
  var pt = new THREE.CanvasTexture(pc); pt.encoding = THREE.sRGBEncoding; pt.anisotropy = renderer.capabilities.getMaxAnisotropy();
  var pg = new THREE.PlaneGeometry(PW, PL, 1, 72), pp = pg.attributes.position;
  var pm = new THREE.MeshStandardMaterial({ map: pt, alphaTest: 0.5, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.6, color: 0x97979a, toneMapped: false, emissive: 0xfffaf4, emissiveMap: pt, emissiveIntensity: 0.22 });
  var paper = mesh(pg, pm, 0, SY, SZ + 0.1); till.add(paper);
  /* Das Papier kommt senkrecht aus dem Schlitz und neigt sich nach oben hin leicht nach hinten */
  function setPaper(out, sway) {
    for (var i = 0; i < pp.count; i++) {
      var d = PL * (Math.floor(i / 2) / 72), a = out - d, y, z;
      if (a < 0) { y = Math.max(a, -9); z = 0; } else { var th = 0.006 * a + sway * a / PL; y = a * (1 - th * th / 6); z = -a * th / 2; }
      pp.setY(i, y); pp.setZ(i, z);
    }
    pp.needsUpdate = true; pg.computeVertexNormals(); pg.computeBoundingSphere();
  }

  /* ---------- Licht ---------- */
  scene.add(new THREE.HemisphereLight(0xfff7ea, 0x5d5548, 0.34));
  var sun = new THREE.DirectionalLight(0xfff0dc, 1.35); sun.position.set(-70, 95, 75); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = sc.bottom = -70; sc.right = sc.top = 70;
  sun.shadow.radius = 5; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04; scene.add(sun);
  var fill = new THREE.DirectionalLight(0xdfe6ff, 0.3); fill.position.set(80, 30, 60); scene.add(fill);
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.ShadowMaterial({ opacity: 0.2 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  (function () {
    var c = document.createElement('canvas'); c.width = c.height = 128; var a = c.getContext('2d'), g = a.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(0.6, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); a.fillStyle = g; a.fillRect(0, 0, 128, 128);
    var m = new THREE.Mesh(new THREE.PlaneGeometry(64, 58), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; till.add(m);
  })();

  /* ---------- Geldlade von innen: sechs Fächer mit den Arbeiten ----------
     Beim Scrollen fährt die Lade aus der Kasse, die Kamera steigt über sie und
     blickt hinein. Danach geht es die Fächer entlang bis zur Front. */
  var lade = document.documentElement.classList.contains('lade-an') ? (function () {
    var trk = fig.parentElement, notes = sec.querySelector('.pr__n'), OUT_Z = 46.2;
    var inner = plastic(0x9d9172, 0.72), felt = plastic(0x7d735b, 0.9), cards = [], hot = [];
    dr.add(mesh(new THREE.BoxGeometry(42.4, 3, 43.6), felt, 0, 3.3, -2));
    [-1, 1].forEach(function (s) {
      dr.add(mesh(rbox(0.7, 5, 43.6, 0.25), inner, s * 21.15, 4.2, -2));
      dr.add(mesh(new THREE.BoxGeometry(0.5, 0.9, 46.2), chrome, s * 21.2, 2.6, -3.4, false));
    });
    dr.add(mesh(rbox(42.6, 5, 0.7, 0.25), inner, 0, 4.2, -23.5));
    dr.add(mesh(rbox(42.6, 5, 0.7, 0.25), inner, 0, 4.2, 19.6));
    var Z0 = -18.95, CD = 38.2 / 3, CX = 10.45;
    dr.add(mesh(rbox(0.8, 1.7, 38.2, 0.3), inner, 0, 5.3, 0.15));
    /* Fach ganz oben: sagt, was in der Lade liegt. Grüne Leuchtanzeige wie vorn an der Kasse */
    var hd = new THREE.Group(), WORT = 'REFERENZEN', ds = null;
    hd.position.set(0, 4.8, -21.5); dr.add(hd);
    function flat(o, y) { o.rotation.x = -Math.PI / 2; o.position.y = y; return o; }
    (function () {
      var g = hd;
      var b = mesh(rbox(31, 3.3, 0.7, 0.4), charcoal, 0, 0.35, 0); b.rotation.x = -Math.PI / 2; g.add(b);
      var c2 = document.createElement('canvas'); c2.width = 1800; c2.height = 164; var q2 = c2.getContext('2d'), t2 = new THREE.CanvasTexture(c2); t2.encoding = THREE.sRGBEncoding; t2.anisotropy = 8;
      g.add(flat(new THREE.Mesh(new THREE.PlaneGeometry(29.6, 2.7), new THREE.MeshBasicMaterial({ map: t2, toneMapped: false })), 0.72));
      var was = ''; ds = function (f, tick) {                   /* aus Nullen und Einsen wird das Wort */
        var s = ''; for (var i = 0; i < 16; i++) { var ch = i > 2 && i < 13 ? WORT[i - 3] : ' '; s += f >= 1 || hash(i * 2.3) < f * 1.1 - 0.1 ? ch : hash(i * 3.3 + tick) > 0.5 ? '1' : '0'; }
        if (s === was) return; was = s; q2.shadowBlur = 0; q2.fillStyle = '#031008'; q2.fillRect(0, 0, 1800, 164); q2.font = '500 128px "Geist Mono", monospace'; q2.textAlign = 'center'; q2.textBaseline = 'middle';
        for (i = 0; i < 16; i++) { var x = (i + 0.5) * 112.5; q2.shadowBlur = 0; q2.fillStyle = 'rgba(61,255,122,.07)'; q2.fillText('8', x, 90); if (s[i] !== ' ') { q2.fillStyle = '#4dff86'; q2.shadowColor = 'rgba(0,255,90,.9)'; q2.shadowBlur = 22; q2.fillText(s[i], x, 90); } }
        t2.needsUpdate = true;
      }; ds(0, 0);
    })();
    [0, 1, 2].forEach(function (i) { dr.add(mesh(rbox(41.6, 1.7, 0.8, 0.3), inner, 0, 5.3, Z0 + CD * i)); });

    /* Eine Ansicht: grüner Code, darunter das echte Bild; das Aufdecken läuft Zelle für Zelle */
    var VS = 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    var FS = 'varying vec2 v; uniform sampler2D a, b; uniform float m, g; float h(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }' +
      'void main(){ vec2 c = floor(v * vec2(96., 54.)); vec4 k = texture2D(a, v), r = texture2D(b, v); vec3 n = vec3(.008, .047, .024);' +
      'k.rgb = mix(n, k.rgb, step(1. - v.y, g)); float s = smoothstep(0., .18, m * 1.18 - h(c)); gl_FragColor = vec4(mix(k.rgb, r.rgb, s), 1.); }';
    function tex(src) { var t = new THREE.Texture(src); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.needsUpdate = true; return t; }
    function copy(img) { var o = document.createElement('canvas'); o.width = 1440; o.height = 810; o.getContext('2d').drawImage(img, 0, 0, 1440, 810); return o; }
    function code(img, ci, ready) {                         /* in kleinen Portionen, damit die Bildrate stabil bleibt */
      var w = 640, h = 360, fs = 5.6, cw = fs * 0.62, ch = fs * 1.22, gc = Math.ceil(w / cw), gr = Math.ceil(h / ch), i, r, c;
      var s = document.createElement('canvas'); s.width = gc; s.height = gr; var x = s.getContext('2d'); x.drawImage(img, 0, 0, gc, gr);
      var d = x.getImageData(0, 0, gc, gr).data, L = [], lo = 1, hi = 0;
      for (i = 0; i < gc * gr; i++) { var l = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; L.push(l); lo = Math.min(lo, l); hi = Math.max(hi, l); }
      var o = document.createElement('canvas'); o.width = w * 2; o.height = h * 2; var g = o.getContext('2d'); g.scale(2, 2);
      g.fillStyle = '#020c06'; g.fillRect(0, 0, w, h); g.font = '400 ' + fs + 'px "Geist Mono", ui-monospace, monospace'; g.textBaseline = 'top';
      r = 0; (function part() { var end = Math.min(gr, r + 5); for (; r < end; r++) for (c = 0; c < gc; c++) {
        var v = (L[r * gc + c] - lo) / Math.max(0.2, hi - lo); if (v < 0.05) continue;
        g.globalAlpha = 0.1 + 0.88 * Math.pow(v, 1.9); g.fillStyle = v > 0.78 ? '#c9ffd8' : '#29ff69';
        g.fillText(((c * 7 + r * 13 + ci * 5) * 2654435761 >>> 7) & 1 ? '1' : '0', c * cw, r * ch);
      }
      if (r < gr) setTimeout(part, 12); else ready(tex(o)); })();
    }
    var paperM = new THREE.MeshStandardMaterial({ color: 0xd9d3c4, roughness: 0.8 }), shade = new THREE.ShadowMaterial({ opacity: 0.34 });
    Array.prototype.slice.call(document.querySelectorAll('.wk__c')).slice(0, 6).forEach(function (li, i) {
      var img = li.querySelector('img'), b = li.querySelector('b').textContent, sm = li.querySelector('figcaption span').textContent, link = li.querySelector('a');
      var col = i % 2 ? 1 : -1, row = Math.floor(i / 2), x = col * CX, z = Z0 + CD * (row + 0.5) - 0.8;
      var mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { a: { value: null }, b: { value: null }, m: { value: 0 }, g: { value: 0 } } });
      dr.add(mesh(new THREE.BoxGeometry(19.1, 0.2, 10.74), paperM, x, 4.95, z));
      var pic = new THREE.Mesh(new THREE.PlaneGeometry(19.1, 10.74), mat); pic.rotation.x = -Math.PI / 2; pic.position.set(x, 5.07, z); pic.visible = false; dr.add(pic);
      var sh = new THREE.Mesh(new THREE.PlaneGeometry(19.1, 10.74), shade); sh.rotation.x = -Math.PI / 2; sh.position.set(x, 5.1, z); sh.receiveShadow = true; dr.add(sh);
      var cp = decal(19.1, 1.3, 72, function (g) { g.fillStyle = '#1b1812'; g.font = '500 .5px "Geist Mono", monospace'; g.fillText(b, 0, 0.45); if (link) { var px = g.measureText(b).width + 0.42; g.strokeStyle = '#1b1812'; g.lineWidth = 0.055; g.beginPath(); g.moveTo(px, 0.6); g.lineTo(px + 0.32, 0.28); g.moveTo(px + 0.05, 0.28); g.lineTo(px + 0.32, 0.28); g.lineTo(px + 0.32, 0.55); g.stroke(); } g.fillStyle = '#3a3427'; g.font = '400 .42px "Geist Mono", monospace'; g.textAlign = 'right'; g.fillText(sm, 19.1, 0.45); });
      cp.rotation.x = -Math.PI / 2; cp.position.set(x, 4.84, z + 6.1); dr.add(cp);
      cards.push({ img: img, mat: mat, pic: pic, on: 0, g: 0, ready: false, i: i, link: link }); hot.push(pic);
      /* Mit der Tastatur: Lade so weit aufscrollen, dass die Ansicht zu sehen ist, und sie aufdecken */
      if (link) { link.addEventListener('focus', function () { if (!link.matches(':focus-visible')) return; fokus = i; requestAnimationFrame(function () { window.scrollTo(0, trk.getBoundingClientRect().top + window.pageYOffset + H * (OPEN + pan * row / 2)); wake(); }); }); link.addEventListener('blur', function () { fokus = -1; wake(); }); }
    });
    function load() {                                       /* Bilder nacheinander aufbereiten, damit nichts ruckelt */
      var c = cards.filter(function (q) { return !q.ready && !q.wait; })[0]; if (!c) return;
      c.wait = true; c.img.loading = 'eager';
      (c.img.decode ? c.img.decode() : Promise.resolve()).catch(function () { }).then(function () {
        code(c.img, c.i, function (ta) {
        c.mat.uniforms.a.value = ta; renderer.initTexture(ta);
        setTimeout(function () { var tb = c.mat.uniforms.b.value = tex(copy(c.img)); renderer.initTexture(tb);
        c.ready = true; c.pic.visible = true; wake(); setTimeout(load, 60); }, 30); });
      });
    }

    function sm(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
    function sm5(x) { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }
    function mix(a, b, t) { return a + (b - a) * t; }
    var A = { y: 35, d: 190, e: Math.atan(0.17) }, B = {}, H = 1, pan = 0, slim = false, s = 0, goal = 0, kk = 0, first = true;
    var ray = new THREE.Raycaster(), pt2 = new THREE.Vector2(9, 9), mouse = false, OPEN = 1.25, fokus = -1, word = 'AB 200 €';
    /* 28.12.: Klick auf eine Ansicht öffnet die Website dahinter */
    cv.addEventListener('click', function (e) {
      if (kk < 0.9) return; var r = cv.getBoundingClientRect(); pt2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
      ray.setFromCamera(pt2, cam); till.updateMatrixWorld(); var hit = ray.intersectObjects(hot)[0], c = hit && cards[hot.indexOf(hit.object)]; if (c && c.link) c.link.click();
    });
    window.addEventListener('pointermove', function (e) { mouse = e.pointerType === 'mouse'; var r = cv.getBoundingClientRect(); pt2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); if (e.target !== cv) pt2.set(9, 9); if (kk > 0.8) wake(); }, { passive: true });
    function read() { goal = -trk.getBoundingClientRect().top / H; if (goal > -1) loadAll(); if (notes) { var nk = 1 - sm(goal / 0.22); notes.style.setProperty('--nk', nk); notes.style.setProperty('--nv', nk > 0.01 ? 'visible' : 'hidden'); } wake(); }
    window.addEventListener('scroll', read, { passive: true });
    var loading = false; function loadAll() { if (loading) return; loading = true; load(); }
    if (window.LeinsleWarm) window.LeinsleWarm.push(loadAll); else loadAll();
    return {
      k: function () { return kk; },
      size: function (asp, w, h, ty, dist) {
        H = h; A.y = ty; A.d = dist * Math.sqrt(1 + 0.17 * 0.17); slim = asp < 0.8; hd.position.x = slim ? -CX : 0; hd.scale.setScalar(slim ? 19.4 / 31 : 1);   /* Handy: mittig über der ersten Reihe, sonst mittig in der Lade */
        var vw = slim ? 22.6 : 46.4, vh = vw / asp, gap = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gap')) || 72) / w * vw;
        B.d = vw / asp / 2 / Math.tan(THREE.MathUtils.degToRad(13)) + 5; B.e = THREE.MathUtils.degToRad(84);
        var top = 22.3 - 74 / w * vw + vh / 2, bot = 66.8 + gap - vh / 2;
        if (bot < top) { B.z0 = B.z1 = top; pan = slim ? 1.5 : 0.75; } else { B.z0 = top; B.z1 = bot; pan = Math.max(slim ? 1.5 : 0.75, (bot - top) / vh * 1.25); }
        trk.style.setProperty('--trk', ((OPEN + pan + 0.12) * 100) + 'vh'); trk.style.setProperty('--mark', (OPEN * 100) + 'vh');
        first = true; read();
      },
      step: function (d) {
        s += (goal - s) * (first ? 1 : 1 - Math.exp(-d * 11)); first = false; if (Math.abs(goal - s) < 0.0004) s = goal;
        dr.position.z = OUT_Z * sm((s - 0.04) / 0.86);
        var k = kk = sm5((s - 0.1) / (OPEN - 0.14)), q = clamp((s - OPEN) / pan, 0, 1);
        var e = mix(A.e, B.e, k), D = mix(A.d, B.d, k), y = mix(A.y, 5, sm5((s - 0.06) / (OPEN - 0.3))), z = mix(0, mix(B.z0, B.z1, q), k), x = slim ? mix(-CX, CX, sm5((q - 0.36) / 0.28)) * sm((s - 0.45) / 0.8) + 2.4 * (1 - k) : 0;   /* 2.4: Kasse steht am Handy mittig */
        cam.up.set(0, Math.cos(e), -Math.sin(e)); cam.position.set(x, y + D * Math.sin(e), z + D * Math.cos(e)); cam.lookAt(x, y, z);
        /* Handy und Tablet: die Arbeiten decken sich beim Scrollen nacheinander auf; mit der Maus zählt das Zeigen */
        var act = -1, busy = s !== goal, wide = window.innerWidth >= 1024;
        if (k > 0.96 && !wide) { var n = Math.min(5, Math.floor((s - OPEN + 0.06) / (pan + 0.06) * 6)); if (n >= 0) act = slim ? [0, 2, 4, 1, 3, 5][n] : n; }
        if (k > 0.8 && mouse) { ray.setFromCamera(pt2, cam); till.updateMatrixWorld(); var hit = ray.intersectObjects(hot)[0]; if (hit) act = hot.indexOf(hit.object); }
        var hand = act >= 0 && mouse && cards[act].link ? 'pointer' : ''; if (cv.style.cursor !== hand) cv.style.cursor = hand;
        if (act < 0 && fokus >= 0) act = fokus;
        cards.forEach(function (c) {
          if (!c.ready) return;
          var u = c.mat.uniforms, to = c.i === act ? 1 : 0;
          if (s > 0.22 + c.i * 0.05 && c.g < 1) { c.g = Math.min(1, c.g + d / 0.9); busy = true; }
          if (c.on !== to) { c.on = to > c.on ? Math.min(1, c.on + d / 0.45) : Math.max(0, c.on - d / 0.45); busy = true; }
          u.g.value = 1 - Math.pow(1 - c.g, 3); u.m.value = c.on;
        });
        var f = clamp((s - 0.95) / 0.3, 0, 1); if (f > 0 && f < 1) busy = true; ds(f, f < 1 ? Math.floor(performance.now() / 70) : 0);
        if (done) { var on = s > 0.16 ? 'REFERENZEN  ' : 'AB 200 €'; if (on !== word) { word = on; show(on); } }
        return busy;
      }
    };
  })() : null;

  /* ---------- Bildausschnitt ---------- */
  var turn = -0.3, mx = 0, sx = 0;
  function size() {
    var w = Math.max(1, fig.clientWidth), h = Math.max(1, fig.clientHeight);
    var ext = parseFloat(getComputedStyle(fig).getPropertyValue('--ext')) || 0, h0 = Math.max(1, h - ext), asp = w / h0;   /* --ext: zusätzliche Luft unter der Kasse, ohne sie zu verkleinern */
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
    cam.aspect = asp; if (ext) cam.setViewOffset(w, h0, 0, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix();
    var need = Math.max(88, 58 / asp), dist = need / 2 / Math.tan(THREE.MathUtils.degToRad(13));
    turn = (asp < 0.8 ? -0.16 : -0.3) * (fig.hasAttribute('data-flip') ? -1 : 1);   /* data-flip: Kasse schaut in die andere Richtung */
    var ty = asp < 0.8 ? 38.5 : 35; if (lade) lade.size(asp, w, h, ty, dist); else { cam.position.set(0, ty + dist * 0.17, dist); cam.lookAt(0, ty, 0); }
  }

  /* ---------- Ablauf: Summe drücken, dann druckt die Kasse Zeile für Zeile ---------- */
  var T1 = 0.4, t0 = 0, done = false, go = reduce, visible = false, raf = 0, last = -1, prev = 0;
  function frame(now) {
    raf = 0; if (go && !t0) t0 = now;
    var t = reduce ? 99 : go ? (now - t0) / 1000 : 0, d = Math.min(0.05, (now - (prev || now)) / 1000); prev = now;
    var end = T1 + DAUER, press = clamp(1 - Math.abs(t - 0.24) / 0.14, 0, 1);
    sumKey.position.y = -0.8 * press;
    if (!done) {
      var after = t - end; if (after > 0) bon.fertig = true;
      setPaper(weg(t - T1), after > 0 ? 0.05 * Math.exp(-after * 3) * Math.sin(after * 11) : 0.006 * Math.sin(t * 24));
      var tick = Math.floor(t * 14);
      if (tick !== last) {
        last = tick;
        zeige(t - T1); show(t < end ? preis(t - T1) : 'AB 200 €');
      }
      if (after > 2) { setPaper(OUT, 0); show('AB 200 €'); done = true; }
    }
    sx += (mx - sx) * (1 - Math.exp(-d * 4));
    till.rotation.y = (turn + sx * 0.09) * (lade ? 1 - lade.k() : 1);
    var moving = lade ? lade.step(d) : false;
    renderer.render(scene, cam);
    if (visible && ((go && !done) || Math.abs(mx - sx) > 0.002 || moving)) wake();
  }
  function wake() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' || reduce || !visible) return; mx = e.clientX / window.innerWidth * 2 - 1; if (!raf) prev = 0; wake(); }, { passive: true });
  var sw = 0, sh = 0;
  window.addEventListener('resize', function () { if (fig.clientWidth === sw && fig.clientHeight === sh) return; sw = fig.clientWidth; sh = fig.clientHeight; size(); linien(); wake(); });
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fig.classList.add('till--off'); document.documentElement.classList.remove('lade-an'); });
  /* Druck startet einmal, sobald die Kasse gut im Bild steht */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { var e = en[en.length - 1]; visible = e.isIntersecting; if (e.intersectionRatio > 0.55) go = true; if (visible) { prev = 0; wake(); } }, { threshold: [0, 0.56] }).observe(fig);
  } else { go = visible = true; }
  var bon = window.LeinsleBon = { da: true, fertig: reduce };   /* site.js hält das Scrollen an, bis der Bon draußen ist */
  cv.addEventListener('webglcontextlost', function () { bon.fertig = true; if (sec) sec.classList.remove('druckt'); });
  size(); show(''); setPaper(0, 0); wake();
}
  function start() { try {
    if (!window.THREE) {
      var src = document.getElementById('three-src');
      if (src) { var s = document.createElement('script'); s.textContent = src.textContent; document.head.appendChild(s); src.remove(); }
    }
    build(); } catch (e) { if (sec) sec.classList.remove('druckt'); fig.classList.add('till--off'); document.documentElement.classList.remove('lade-an'); if (window.console) console.error(e); } }
  /* Schriften vorab laden, sonst druckt der Bon in der Ersatzschrift */
  function init() { if (document.fonts && document.fonts.load) Promise.all(['500 20px "Geist Mono"', '600 20px "Geist Mono"', '600 20px "Geist"'].map(function (f) { return document.fonts.load(f); })).then(start, start); else start(); }
  /* erst bauen, wenn man in die Nähe kommt */
  var begun = false; function begin() { if (begun) return; begun = true; init(); }
  if (window.innerWidth >= 1024) begin(); else if (window.LeinsleWarm) window.LeinsleWarm.push(begin);   /* Computer: gleich beim Laden bauen, bevor sich etwas bewegt */
  if ('IntersectionObserver' in window) {
    var near = new IntersectionObserver(function (en) { if (en[en.length - 1].isIntersecting) { near.disconnect(); begin(); } }, { rootMargin: '150% 0px' }); near.observe(fig);
  } else init();
})();
