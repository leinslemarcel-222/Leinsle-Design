/* Alles Räumliche im Laden. Eine Leinwand für die ganze Seite: Jedes Fach im Regal ist ein eigener Ausschnitt darauf.
   laden.js sagt in jedem Bild, welcher Ausschnitt was zeigt. Figuren stehen mit den Füßen auf y = 0. */
window.Buehne = (function () {
  var T = THREE, R, W = 1, H = 1, env, S, cam, licht, boden, rueck, stoff, F, G = {}, geo = [], M = {}, C = {}, PIS = '#d3eb9c', INK = '#143a2a';
  function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function weich(x) { x = cl(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function nach(a, b, k, dt) { return a + (b - a) * (1 - Math.exp(-k * dt)); }
  function feder(t) { t = cl(t, 0, 1); return t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 13); }
  function zufall(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function lack(f, r, e) { return new T.MeshPhysicalMaterial({ color: f, roughness: r === undefined ? 0.34 : r, clearcoat: 0.8, clearcoatRoughness: 0.14, envMapIntensity: e || 0.6 }); }
  function chrom(f, r) { return new T.MeshStandardMaterial({ color: f || '#dfe2e8', metalness: 1, roughness: r || 0.2, envMapIntensity: 1.2 }); }
  function netz(g, m) { var q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; }
  function sonne(k, w, res, x, y, z) { var l = new T.DirectionalLight('#fff8ee', k); l.position.set(x, y, z); l.castShadow = true; l.shadow.mapSize.set(res, res); l.shadow.radius = 5; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; rahmen(l, w); return l; }
  function rahmen(l, w) { var c = l.shadow.camera; if (c.right === w) return; c.left = -w; c.right = w; c.top = w; c.bottom = -w; c.near = 1; c.far = 90; c.updateProjectionMatrix(); }
  function studio(r) { var s = new T.Scene(), k = new T.BoxGeometry(1, 1, 1); s.background = new T.Color(0.42, 0.43, 0.41); [[-10, 12, 8, 12, 0.5, 8, 4.6], [11, 5, 6, 0.5, 12, 6, 2.6], [0, 13, -7, 18, 0.5, 6, 2.2], [0, -9, 6, 20, 0.5, 10, 0.7], [0, -2, 13, 30, 1.6, 0.5, 0.08]].forEach(function (q) { var m = new T.Mesh(k, new T.MeshBasicMaterial({ color: new T.Color(q[6], q[6], q[6]) })); m.position.set(q[0], q[1], q[2]); m.scale.set(q[3], q[4], q[5]); s.add(m); }); return new T.PMREMGenerator(r).fromScene(s, 0.03).texture; }
  function zeichner(cv) { var r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); r.outputEncoding = T.sRGBEncoding; r.autoClear = false; r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); return r; }

  /* ---------- Kapsel aus zwei Schalen, oben weiß, unten farbig ---------- */
  function kapsel(unten, fein) {
    var g = new T.Group(), n = fein ? 72 : 36; g.halb = [1, 0].map(function (o) {
      var h = new T.Group(), a = lack(o ? '#f4f6ee' : unten, 0.24, 0.6), k = new T.SphereGeometry(1, n, n / 2, 0, Math.PI * 2, o ? 0 : Math.PI / 2, Math.PI / 2), i = new T.Mesh(k, new T.MeshStandardMaterial({ color: o ? '#dfe5d3' : unten, roughness: 0.7, side: T.BackSide, envMapIntensity: 0.4 })), ri = netz(new T.TorusGeometry(0.985, 0.03, 12, n * 1.6 | 0), a); i.scale.setScalar(0.965); ri.rotation.x = Math.PI / 2; h.add(netz(k, a), i, ri); h.lack = a;
      if (fein) { var rf = new T.InstancedMesh(new T.CapsuleGeometry(0.018, 0.085, 5, 10), a, 54), q = new T.Object3D(); for (var j = 0; j < 54; j++) { var w = j / 54 * Math.PI * 2; q.position.set(Math.cos(w), (o ? 1 : -1) * 0.08, Math.sin(w)); q.updateMatrix(); rf.setMatrixAt(j, q.matrix); } h.add(rf); }
      return h;
    });
    /* Scharnier hinten: So kann der Deckel aufklappen, und drinnen schaut jemand raus */
    var s = g.deckel = new T.Group(); s.position.z = -0.98; g.halb[0].position.z = 0.98; s.add(g.halb[0]); g.add(s, g.halb[1]);
    if (fein) { var d = new T.Mesh(new T.SphereGeometry(0.955, 48, 20), new T.MeshBasicMaterial({ color: '#0d211a' })); d.scale.y = 0.42; g.innen = new T.Group(); g.innen.add(d); [-0.24, 0.24].forEach(function (x) { var a = new T.Mesh(new T.SphereGeometry(0.15, 24, 18), new T.MeshBasicMaterial({ color: '#ffffff' })), p = new T.Mesh(new T.SphereGeometry(0.085, 20, 14), new T.MeshBasicMaterial({ color: '#0d211a' })); a.scale.set(0.85, 1.2, 0.5); a.position.set(x, 0.3, 0.74); p.scale.set(0.9, 1.2, 0.5); p.position.set(x, 0.3, 0.81); p.x0 = x; g.innen.add(a, p); }); g.add(g.innen); }
    return g;
  }
  function mini(i, s) { var m = netz(geo[i], stoff); m.scale.setScalar(s); return m; }

  function regal() {
    S = new T.Scene(); S.environment = env; cam = new T.PerspectiveCamera(18, 1, 0.5, 300); licht = sonne(1.06, 7, innerWidth < 700 ? 1024 : 2048, -7, 13, 12); S.add(licht, licht.target, new T.AmbientLight('#ffffff', 0.36));
    boden = new T.Mesh(new T.PlaneGeometry(120, 80), new T.ShadowMaterial({ opacity: 0.17, color: '#0d2a1c' })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; rueck = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: 0.15, color: '#0d2a1c' })); rueck.position.z = -1.9; rueck.receiveShadow = true; S.add(boden, rueck);
    stoff = Figuren.stoff(); F = Figuren.liste.map(function (q, i) { var f = Figuren.figur(i, stoff); S.add(f); return f; }); geo = Figuren.liste.map(function (q, i) { return Figuren.menge(i, 0.6); });
    function gruppe(k) { var g = G[k] = new T.Group(); S.add(g); return g; }
    G.kapsel = kapsel('#ff8fb2', true); S.add(G.kapsel);
    var d = gruppe('drei'); d.k = ['#8ecb52', '#b79bf0', '#ff8fb2'].map(function (f) { var k = kapsel(f, true); k.innen.visible = false; d.add(k); return k; });
    var f5 = gruppe('fuenf'); f5.m = [[4, -1.55, -1.1], [2, 1.5, -1.1], [0, 0, 0.1], [1, -2.25, 1.15], [3, 2.2, 1.15]].map(function (q) { var m = mini(q[0], 0.66); m.position.set(q[1], 0, q[2]); f5.add(m); return m; });
    /* Setzkasten: sechs Fächer, eins bleibt frei */
    var ka = gruppe('kasten'), la = lack('#fdfdf8', 0.5, 0.45), hi = lack('#b79bf0', 0.6, 0.4); function brett(w, h, t, x, y, z, m) { var b = netz(new T.BoxGeometry(w, h, t), m || la); b.position.set(x, y, z); ka.add(b); }
    brett(5.0, 3.72, 0.12, 0, 1.86, -0.72, hi); [0.07, 1.86, 3.65].forEach(function (y) { brett(5.0, 0.14, 1.5, 0, y, 0); }); [-2.43, -0.81, 0.81, 2.43].forEach(function (x) { brett(0.14, 3.72, 1.5, x, 1.86, 0); }); ka.m = [[4, -1], [1, 0], [2, 1], [0, -1], [3, 0]].map(function (q, i) { var m = mini(q[0], 0.375); m.position.set(q[1] * 1.62, i < 3 ? 1.93 : 0.14, 0.05); ka.add(m); return m; });
    [0, 3].forEach(function (i) { var g = gruppe('anh' + i), ri = netz(new T.TorusGeometry(0.42, 0.05, 14, 60), chrom('#e4e8ea', 0.16)), sch = netz(new T.CylinderGeometry(0.045, 0.045, 1.0, 12), lack(i ? '#8ecb52' : '#ff8fb2', 0.6)), oe = netz(new T.TorusGeometry(0.13, 0.04, 10, 30), ri.material), m = mini(i, 0.62), h = [3.25, 0, 0, 4.0][i] * 0.62; ri.position.y = -0.3; sch.position.y = -1.18; oe.position.y = -1.75; m.position.y = -1.85 - h; g.add(ri, sch, oe, m); g.m = m; });
    G.klein = mini(0, 0.32); S.add(G.klein);
    var st = G.stufe = netz(new T.BoxGeometry(1, 1, 1), lack('#b9dc74', 0.55, 0.5)); S.add(st);
  }

  /* ---------- Bewegung: jede Ware federt, blinzelt und schaut ---------- */
  var uhr = 0;
  function zustand(aus) { return { y: aus ? 9 : 0, v: 0, sq: 0, sv: 0, dreh: 0, dv: 0, arm: 0, h: 0, ueber: false, gx: 0, gy: 0, zu: 0, bl: 1 + Math.random() * 4, t: Math.random() * 9, s: 1, da: !aus, hand: 0, hv: 0, w: 0, wv: 0 }; }
  function huepf(st, k) { if (st.y < 0.08) { st.v = 11 * (k || 1); st.sv += 5 * (k || 1); } }
  /* lx, ly: wohin geschaut wird, jeweils ungefähr -1 bis 1 */
  function takt(st, dt, lx, ly) {
    st.t += dt; st.v -= 46 * dt; st.y += st.v * dt; if (st.y <= 0) { if (st.v < -4) { st.sv -= Math.min(9, -st.v * 0.42); st.v = st.v < -13 ? -st.v * 0.17 : 0; } else st.v = 0; st.y = 0; }
    var n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n; while (n--) { st.sv += (-(st.sq - (st.y > 0.05 ? cl(-st.v * 0.007, -0.05, 0.16) : 0)) * 330 - st.sv * 13) * h; st.sq += st.sv * h; } st.sq = cl(st.sq, -0.42, 0.4);
    st.dv += (-st.dreh * 70 - st.dv * 13) * dt; st.dreh += st.dv * dt; st.h = nach(st.h, st.ueber ? 1 : 0, 8, dt); st.arm = nach(st.arm, st.y > 0.25 ? 1 : 0, 10, dt); st.gx = nach(st.gx, cl(lx, -1, 1), 6, dt); st.gy = nach(st.gy, cl(ly, -1, 1), 6, dt);
    st.bl -= dt; if (st.bl < 0) st.bl = 1.8 + Math.random() * 3.6; st.zu = st.bl < 0.15 ? Math.sin(st.bl / 0.15 * Math.PI) : 0;
    st.wv += (-st.w * 26 - st.wv * 1.5) * dt; st.w += st.wv * dt;
  }
  function stelle(i, st, x, y, z, s) {
    var f = F[i], sy = (1 + st.sq) * (1 - 0.014 * Math.sin(st.t * 2.3)), sx = 1 / Math.sqrt(Math.max(0.3, sy)); s *= st.s; f.visible = s > 0.01; f.position.set(x, y + st.y, z); f.scale.set(s * sx, s * sy, s * sx); f.rotation.set(-st.gy * 0.13, st.gx * 0.62 + st.dreh + st.hand, st.gx * -0.04); f.augen.scale.y = Math.max(0.08, 1 - st.zu);
    f.arme.forEach(function (a) { a.rotation.z = a.seite * (mix(0.34, 2.5, st.arm) + Math.sin(st.t * 2.3) * 0.03) + (a.seite > 0 ? st.h * (1.9 + Math.sin(st.t * 13) * 0.28) * (1 - st.arm) : 0); a.rotation.x = 0.1; });
  }
  function kapselStellen(k, st, x, y, z, s, auf, dr) { var sy = 1 + st.sq * 0.35; k.visible = true; k.position.set(x, y + st.y, z); k.scale.set(s * st.s / Math.sqrt(sy), s * st.s * sy, s * st.s / Math.sqrt(sy)); k.rotation.set(0.06 - st.gy * 0.1, (dr || 0) + st.gx * 0.5 + st.dreh + st.hand, Math.sin(st.t * 1.4) * 0.03); k.deckel.rotation.x = -auf; if (k.innen) { k.innen.visible = auf > 0.02; k.innen.children.forEach(function (c, j) { if (j) c.scale.y = 1.2 * Math.max(0.08, 1 - st.zu); if (c.x0) { c.position.x = c.x0 + st.gx * 0.05; c.position.y = 0.3 + st.gy * 0.05; } }); } }

  var FIG = { tomate: 0, zitrone: 1, aubergine: 2, radieschen: 3, pilz: 4 };
  function alleWeg() { F.forEach(function (f) { f.visible = false; }); Object.keys(G).forEach(function (k) { G[k].visible = false; }); boden.visible = true; rueck.visible = false; }
  /* Stellt eine Ware auf und sagt, wie groß der Ausschnitt sein muss: [Höhe, Mitte] */
  function auf(id, st) {
    var g, dr = st.gx * 0.5 + st.dreh + st.hand; alleWeg(); if (FIG[id] !== undefined) { stelle(FIG[id], st, 0, 0, 0, 1); return [5.5, id === 'pilz' ? 1.5 : 1.75]; }
    if (id === 'kapsel') { kapselStellen(G.kapsel, st, 0, 1.52, 0, 1.52, st.h * 0.72); return [5.5, 1.75]; }
    if (id === 'drei') { g = G.drei; g.visible = true; g.k.forEach(function (k, i) { kapselStellen(k, st, [-1.12, 1.12, 0][i], [1.08, 1.08, 2.92][i] + (i === 2 ? st.h * (0.34 + Math.sin(st.t * 7) * 0.1) : 0), 0, 1.08, 0, [0.4, -0.9, 0.2][i]); }); return [6.1, 2.05]; }
    if (id === 'fuenf') { g = G.fuenf; g.visible = true; g.rotation.y = dr * 0.6; g.scale.setScalar(st.s); g.m.forEach(function (m, i) { var j = Math.max(0, Math.sin(st.t * 7 - i * 0.9)) * st.h; m.position.y = st.y + j * 0.7; m.rotation.y = st.gx * 0.5; }); return [7.7, 1.6, 5.3]; }
    if (id === 'kasten') { g = G.kasten; g.visible = true; g.position.y = st.y; g.rotation.y = dr * 0.75; g.scale.setScalar(st.s); g.m.forEach(function (m, i) { m.rotation.y = st.gx * 0.5 + Math.sin(st.t * 9 + i * 2) * 0.3 * st.h; }); return [6.7, 1.85, 5.6]; }
    if (id === 'anh0' || id === 'anh3') { g = G[id]; g.visible = true; boden.visible = false; rueck.visible = true; g.position.set(0, 4.75, 0); g.scale.setScalar(st.s); g.rotation.z = st.w; g.rotation.y = 0; g.m.rotation.y = dr; return [5.5, 2.45]; }
    if (id === 'riese') { stelle(0, st, -0.42, 0, 0, 1.36); g = G.klein; g.visible = true; g.scale.setScalar(0.32 * st.s); g.position.set(2.1, Math.abs(Math.sin(st.t * 6)) * st.h * 0.7, 1.7); g.rotation.y = -0.5 + st.gx * 0.4; return [6.3, 2.15]; }
  }
  function ausschnitt(r) { if (r.right <= 0 || r.left >= W || r.bottom <= 0 || r.top >= H || r.width < 2 || r.height < 2) return false; R.setViewport(r.left, H - r.bottom, r.width, r.height); R.setScissor(Math.max(0, r.left), Math.max(0, H - r.bottom), Math.max(0, Math.min(W, r.right) - Math.max(0, r.left)), Math.max(0, Math.min(H, r.bottom) - Math.max(0, r.top))); R.clearDepth(); return true; }
  function blick(c, h, y, kipp, fov) { var d = h / 2 / Math.tan(fov / 360 * Math.PI); c.fov = fov; c.position.set(0, y + Math.sin(kipp) * d, Math.cos(kipp) * d); c.lookAt(0, y, 0); }
  var p3 = new T.Vector3();
  function aufSchirm(c, r, x, y, z) { p3.set(x, y, z).project(c); return { x: r.left + (p3.x + 1) / 2 * r.width, y: r.top + (1 - p3.y) / 2 * r.height }; }

  /* ---------- Schaufenster ganz oben: alle nebeneinander, auf schmalen Bildschirmen in zwei Reihen ---------- */
  var REIHE = [4, 1, 0, 'k', 2, 3];
  function fenster(r, Z, zeiger, dt) {
    var a = r.width / r.height, eng = a < 1.75, h = eng ? Math.max(13.2 / a, 9.6) : Math.max(25 / a, 6.4); Z.forEach(function (st, k) { var q = st.sx === undefined || !zeiger ? [Math.sin(uhr * 0.5 + k) * 0.35, 0] : [(zeiger.x - st.sx) / 360, (st.sy - zeiger.y) / 360]; if (st.da) takt(st, dt, q[0], q[1]); });
    var ob = Math.max(0, r.top + scrollY); if (!ausschnitt({ left: r.left, right: r.right, width: r.width, top: r.top - ob, bottom: r.bottom, height: r.height + ob })) return; alleWeg(); rahmen(licht, eng ? 12 : 15); G.stufe.visible = eng; if (eng) { G.stufe.scale.set(60, 2.5, 6); G.stufe.position.set(0, 1.25, -5.1); } cam.aspect = a; blick(cam, h, eng ? 2.9 : h / 2 - 1.05, eng ? 0.2 : 0.09, 18); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.updateMatrixWorld();
    Z.forEach(function (st, k) { if (!st.da) return; var q = REIHE[k], x = eng ? [-4.3, 0, 4.3][k % 3] : (k - 2.5) * 3.85 + 0.45, hint = eng && k < 3, y = hint ? 2.5 : 0, z = hint ? -4.1 : eng ? 0.4 : k % 2 ? -0.7 : 0.5; if (q === 'k') kapselStellen(G.kapsel, st, x, y + 1.38, z, 1.38, 0.4 + st.h * 0.4); else stelle(q, st, x, y, z, 1); var s = aufSchirm(cam, r, x, y + 1.5, z); st.sx = s.x; st.sy = s.y; st.sr = r.height / h * 1.75; });
    cam.setViewOffset(r.width, r.height, 0, -ob, r.width, r.height + ob); R.render(S, cam); cam.clearViewOffset(); if (FILM) filmKapsel(r, Z[3], h, dt);
  }
  /* Nur für den Film: Die Kapsel aus der Reihe, groß über der ganzen Seite, und zurück an ihren Platz */
  var FILM = null;
  function filmKapsel(r, st, h, dt) {
    var q = FILM, k = G.kapsel, m = h / r.height, s = mix(q.r * m, 1.38, q.heim), x = mix((q.x - r.left - r.width / 2) * m, 0.5 * 3.85 + 0.45, q.heim), y = mix(h / 2 - 1.05 + (r.top + r.height / 2 - q.y) * m, 1.38, q.heim) + (q.hoch || 0); st.sx = undefined; takt(st, dt, q.gx || 0, 0); st.sx = 0; alleWeg(); kapselStellen(k, st, x, y, -0.7, s, q.auf); k.rotation.z += q.rz || 0; k.rotation.x += q.rx || 0; k.deckel.position.y = q.oben / s; k.halb[1].position.y = -q.unten / s; if (q.oben > 0.01) k.innen.visible = false;
    cam.setViewOffset(r.width, r.height, -r.left, -r.top, W, H); R.setViewport(0, 0, W, H); R.setScissor(0, 0, W, H); R.clearDepth(); R.render(S, cam); cam.clearViewOffset(); k.deckel.position.y = k.halb[1].position.y = 0;
  }
  function fach(r, id, st, dt, zeiger, klein, lab) { takt(st, dt, zeiger ? (zeiger.x - r.left - r.width / 2) / 420 : 0, zeiger ? (r.top + r.height / 2 - zeiger.y) / 420 : 0); if (st.s < 0.01 || !ausschnitt(r)) return; var q = auf(id, st), a = r.width / r.height, u = (lab || 0) / r.height, h = (klein || 1) * Math.max(q[0] / a, (q[2] || q[0]) * 1.05 / (1 - u)); rahmen(licht, 7); cam.aspect = a; blick(cam, h, q[1] - u / 2 * h, 0.1, 18); cam.updateProjectionMatrix(); R.render(S, cam); }

  /* ================= Kugeln mit Gewicht, für Automat und Korb ================= */
  function Kugeln(N) {
    var x = new Float32Array(N * 3), v = new Float32Array(N * 3), w = new Float32Array(N * 3), q = [], r = new Float32Array(N), an = [], dq = new T.Quaternion(), ax = new T.Vector3(); for (var i = 0; i < N; i++) { q.push(new T.Quaternion().setFromEuler(new T.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6))); an.push(false); }
    function stoss(i, nx, ny, nz, tief, e) {
      var a = i * 3, R0 = r[i]; x[a] += nx * tief; x[a + 1] += ny * tief; x[a + 2] += nz * tief; var vn = v[a] * nx + v[a + 1] * ny + v[a + 2] * nz; if (vn < 0) { var j = -(1 + (vn < -1.1 ? e : 0)) * vn; v[a] += nx * j; v[a + 1] += ny * j; v[a + 2] += nz * j; }
      var rx = -nx * R0, ry = -ny * R0, rz = -nz * R0, tx = v[a] + w[a + 1] * rz - w[a + 2] * ry, ty = v[a + 1] + w[a + 2] * rx - w[a] * rz, tz = v[a + 2] + w[a] * ry - w[a + 1] * rx, tn = tx * nx + ty * ny + tz * nz, f = 0.1, k = 2.5 * f / (R0 * R0); tx -= tn * nx; ty -= tn * ny; tz -= tn * nz; v[a] -= tx * f; v[a + 1] -= ty * f; v[a + 2] -= tz * f; w[a] -= (ry * tz - rz * ty) * k; w[a + 1] -= (rz * tx - rx * tz) * k; w[a + 2] -= (rx * ty - ry * tx) * k;
    }
    return {
      x: x, v: v, w: w, q: q, r: r, an: an, N: N, stoss: stoss,
      takt: function (dt, wand) {
        var i, j, a, b, s, h = dt / 5; for (s = 0; s < 5; s++) {
          for (i = 0; i < N; i++) if (an[i]) { a = i * 3; v[a + 1] -= 24 * h; x[a] += v[a] * h; x[a + 1] += v[a + 1] * h; x[a + 2] += v[a + 2] * h; }
          for (i = 0; i < N; i++) { if (!an[i]) continue; a = i * 3; for (j = i + 1; j < N; j++) { if (!an[j]) continue; b = j * 3; var dx = x[a] - x[b], dy = x[a + 1] - x[b + 1], dz = x[a + 2] - x[b + 2], d2 = dx * dx + dy * dy + dz * dz, m = r[i] + r[j]; if (d2 < m * m && d2 > 1e-7) { var d = Math.sqrt(d2), t = (m - d) * 0.5, nx = dx / d, ny = dy / d, nz = dz / d, vr = (v[a] - v[b]) * nx + (v[a + 1] - v[b + 1]) * ny + (v[a + 2] - v[b + 2]) * nz; x[a] += nx * t; x[a + 1] += ny * t; x[a + 2] += nz * t; x[b] -= nx * t; x[b + 1] -= ny * t; x[b + 2] -= nz * t; if (vr < 0) { var im = -vr * (vr < -1.1 ? 0.62 : 0.5); v[a] += nx * im; v[a + 1] += ny * im; v[a + 2] += nz * im; v[b] -= nx * im; v[b + 1] -= ny * im; v[b + 2] -= nz * im; } } } wand(i, a); }
        }
        for (i = 0; i < N; i++) { if (!an[i]) continue; a = i * 3; var g = v[a] * v[a] + v[a + 1] * v[a + 1] + v[a + 2] * v[a + 2], br = Math.exp(-dt * (g < 0.12 ? 7 : 0.3)), l; v[a] *= br; v[a + 1] *= br; v[a + 2] *= br; br = Math.exp(-dt * (g < 0.12 ? 9 : 0.8)); w[a] *= br; w[a + 1] *= br; w[a + 2] *= br; l = Math.hypot(w[a], w[a + 1], w[a + 2]); if (l > 1e-4) { dq.setFromAxisAngle(ax.set(w[a] / l, w[a + 1] / l, w[a + 2] / l), l * dt); q[i].premultiply(dq).normalize(); } }
      }
    };
  }

  /* ================= Automat: Glaskugel auf einem Fuß, daneben ist Platz für die Figur ================= */
  var MX = -2.55, GY = 5.35, GR = 2.35;
  function automat() {
    var s = M.s = new T.Scene(), g = M.g = new T.Group(), gr = lack('#9ed35a', 0.3, 0.6), ch = chrom('#e6e9ea', 0.18), ws = lack('#f8faf2', 0.35, 0.5); s.environment = env; M.c = new T.PerspectiveCamera(18, 1, 0.5, 200); var l = sonne(1.08, 9, 2048, -8, 14, 12); s.add(l, new T.AmbientLight('#ffffff', 0.36)); var bo = new T.Mesh(new T.PlaneGeometry(120, 80), new T.ShadowMaterial({ opacity: 0.17, color: '#4a1026' })); bo.rotation.x = -Math.PI / 2; bo.receiveShadow = true; s.add(bo, g); g.position.x = MX;
    function dreh(p, m) { var c = new T.CatmullRomCurve3(p.map(function (q) { return new T.Vector3(q[0], q[1], 0); }), false, 'centripetal'); return netz(new T.LatheGeometry(c.getPoints(70).map(function (q) { return new T.Vector2(Math.max(0.0001, q.x), q.y); }), 96), m); }
    g.add(dreh([[0, 0], [1.9, 0], [2.1, 0.12], [2.08, 0.34], [1.84, 0.6], [1.66, 1.4], [1.58, 2.4], [1.7, 2.92], [1.66, 3.12], [0, 3.14]], gr)); var kr = netz(new T.TorusGeometry(1.46, 0.13, 18, 90), ch); kr.rotation.x = Math.PI / 2; kr.position.y = 3.2; g.add(kr);
    g.add(dreh([[1.22, 7.36], [1.26, 7.5], [1.1, 7.74], [0.6, 7.98], [0.26, 8.05], [0.24, 8.2], [0.34, 8.4], [0.22, 8.58], [0, 8.62]], gr)); var k2 = netz(new T.TorusGeometry(1.2, 0.08, 16, 80), ch); k2.rotation.x = Math.PI / 2; k2.position.y = 7.36; g.add(k2);
    /* Vorderseite: weiße Platte mit Griff und Auswurf */
    var sh = new T.Shape(), a = 0.98, b0 = 0.5, b1 = 2.86, q = 0.4; sh.moveTo(-a + q, b0); sh.lineTo(a - q, b0); sh.absarc(a - q, b0 + q, q, -Math.PI / 2, 0); sh.lineTo(a, b1 - q); sh.absarc(a - q, b1 - q, q, 0, Math.PI / 2); sh.lineTo(-a + q, b1); sh.absarc(-a + q, b1 - q, q, Math.PI / 2, Math.PI); sh.lineTo(-a, b0 + q); sh.absarc(-a + q, b0 + q, q, Math.PI, Math.PI * 1.5 - 0.01); var pl = netz(new T.ExtrudeGeometry(sh, { depth: 0.62, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 20 }), ws); pl.position.z = 1.18; g.add(pl);
    var di = netz(new T.CylinderGeometry(0.62, 0.66, 0.12, 70), lack('#e4eccf', 0.34)); di.rotation.x = Math.PI / 2; di.position.set(0, 2.05, 1.9); g.add(di); var dr = M.dr = new T.Group(), na = netz(new T.CylinderGeometry(0.29, 0.33, 0.2, 50), ch), fl = netz(new T.CapsuleGeometry(0.13, 0.62, 10, 28), lack('#ff6f9c', 0.3)); na.rotation.x = Math.PI / 2; na.position.z = 0.1; fl.position.z = 0.27; dr.add(na, fl); dr.position.set(0, 2.05, 1.96); g.add(dr);
    var oe = new T.Mesh(new T.CircleGeometry(0.42, 50), new T.MeshBasicMaterial({ color: '#0d211a' })); oe.position.set(0, 0.98, 1.862); var oz = netz(new T.TorusGeometry(0.44, 0.06, 14, 60), ch); oz.position.set(0, 0.98, 1.87); g.add(oe, oz); M.kl = new T.Group(); var kd = netz(new T.CylinderGeometry(0.4, 0.4, 0.04, 50), lack('#9ed35a', 0.34)); kd.rotation.x = Math.PI / 2; kd.position.y = -0.4; M.kl.position.set(0, 1.38, 1.93); M.kl.add(kd); g.add(M.kl);
    var gl = new T.Mesh(new T.SphereGeometry(GR, 80, 56, 0, Math.PI * 2, 0.5, 2.0), new T.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.14, roughness: 0.02, clearcoat: 1, envMapIntensity: 1.7, depthWrite: false })); gl.position.y = GY; gl.renderOrder = 3; g.add(gl);
    /* Kapseln im Glas: ein Netz, zwei Farben je Kugel */
    var km = lack('#ffffff', 0.24, 0.6); km.onBeforeCompile = function (o) { o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nvarying float vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position.y;'); o.fragmentShader = o.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL;').replace('#include <color_fragment>', 'float fw=fwidth(vL);vec3 un=vec3(1.);\n#ifdef USE_COLOR\nun=vColor;\n#endif\ndiffuseColor.rgb=mix(un,vec3(.9,.92,.85),smoothstep(-fw,fw,vL));diffuseColor.rgb*=mix(.55,1.,smoothstep(.012,.03+fw,abs(vL)));'); };
    var n = M.n = 34, K = M.k = Kugeln(n), im = M.im = new T.InstancedMesh(new T.SphereGeometry(1, 34, 24), km, n), z = zufall(9), f = new T.Color(), BU = ['#ff8fb2', '#b79bf0', '#8ecb52', '#f8d23c', '#7fc3f2', '#ff7a59']; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; for (var i = 0; i < n; i++) { K.r[i] = 0.47; K.an[i] = true; K.x[i * 3] = (z() - 0.5) * 2.2; K.x[i * 3 + 1] = GY - 1 + i / n * 2.4; K.x[i * 3 + 2] = (z() - 0.5) * 2.2; im.setColorAt(i, f.set(BU[i % BU.length])); } g.add(im); M.o = new T.Object3D();
    M.kap = kapsel('#ff8fb2', true); M.kap.innen.visible = false; s.add(M.kap); M.f = Figuren.liste.map(function (q, i) { var e = F[i].clone(true); e.visible = false; e.k = e.children[0]; e.augen = e.k.children[1]; e.arme = [e.k.children[2], e.k.children[3]]; e.arme.forEach(function (p, j) { p.seite = j ? 1 : -1; }); s.add(e); return e; }); M.st = zustand();
    for (i = 0; i < 160; i++) kugelTakt(1 / 60);
  }
  function kugelTakt(dt) { var K = M.k; K.takt(dt, function (i, a) { var x = K.x[a], y = K.x[a + 1] - GY, z = K.x[a + 2], d = Math.sqrt(x * x + y * y + z * z), m = GR - 0.04 - K.r[i]; if (d > m) K.stoss(i, -x / d, -y / d, -z / d, d - m, 0.3); if (y < -1.72 + K.r[i] * 0.3) K.stoss(i, 0, 1, 0, -1.72 + K.r[i] * 0.3 - y, 0.2); }); }
  function ruehren(k) { var K = M.k; for (var i = 0; i < K.N; i++) { K.v[i * 3] += (Math.random() - 0.5) * 7 * k; K.v[i * 3 + 1] += Math.random() * 7 * k; K.v[i * 3 + 2] += (Math.random() - 0.5) * 7 * k; } }
  /* zug: null oder {i, t, zu}. t läuft in Sekunden ab dem Klack des Griffs */
  function probe(r, drall, zug, zeiger, dt) {
    if (!ausschnitt(r)) return null; kugelTakt(dt); var K = M.k, o = M.o, i, a = r.width / r.height, h = Math.max(10.1, 10.6 / a), c = M.c; for (i = 0; i < K.N; i++) { o.position.set(K.x[i * 3], K.x[i * 3 + 1], K.x[i * 3 + 2]); o.quaternion.copy(K.q[i]); o.scale.setScalar(K.r[i]); o.updateMatrix(); M.im.setMatrixAt(i, o.matrix); } M.im.instanceMatrix.needsUpdate = true; M.dr.rotation.z = 0.5 - drall;
    M.f.forEach(function (f) { f.visible = false; }); M.kap.visible = false; M.kl.rotation.x = 0; var X = 2.75, Z = 1.2;
    if (zug) {
      var t = zug.t, raus = weich(t / 0.55), bogen = cl((t - 0.42) / 0.62, 0, 1), rad = mix(0.4, 1.32, weich((t - 0.42) / 0.62)), u = cl((t - 1.35) / 0.9, 0, 1), weg = zug.zu ? 1 - weich(zug.zu / 0.35) : 1; M.kl.rotation.x = -1.35 * weich(t / 0.25) * (1 - weich((t - 0.6) / 0.3));
      if (u < 0.72) { var kp = M.kap, w = weich(u / 0.68), zit = weich((t - 1.02) / 0.1) * (1 - weich((t - 1.33) / 0.08)); kp.visible = t > 0.05; kp.scale.setScalar(rad * (1 - weich((u - 0.5) / 0.2))); kp.position.set(mix(MX, X, bogen), Math.max(rad, mix(0.98, rad, bogen * bogen) + Math.sin(bogen * Math.PI) * 1.9), mix(mix(1.5, 2.2, raus), Z, bogen)); kp.rotation.set((1 - bogen) * 3, 0, (1 - bogen) * 5 + Math.sin(t * 44) * 0.05 * zit); kp.deckel.position.set(w * 1.4, w * 3, -0.98); kp.deckel.rotation.set(-w * 1.6, 0, -w * 1.2); kp.halb[1].position.set(-w * 0.9, -w * 0.4, 0); kp.halb[1].lack.color.set(zug.f); }
      if (u > 0) { var f = M.f[zug.i], st = M.st, q = cl(u / 0.7, 0, 1); if (u >= 1) takt(st, dt, zeiger ? (zeiger.x - r.left - r.width * 0.76) / 400 : 0, zeiger ? (r.top + r.height * 0.7 - zeiger.y) / 400 : 0); else { st.y = st.v = 0; st.arm = 1 - weich((u - 0.5) / 0.3); st.sq = Math.sin(q * Math.PI) * 0.12 - (u > 0.7 ? Math.sin((u - 0.7) / 0.3 * Math.PI) * 0.1 : 0); st.dreh = 0; } var alt = F[zug.i]; F[zug.i] = f; st.s = weg; stelle(zug.i, st, X, Math.sin(weich(q) * Math.PI) * 1.6, Z, mix(0.3, 0.98, feder(q))); f.rotation.y += (weich(u / 0.8) - 1) * Math.PI * 2; F[zug.i] = alt; }
    }
    c.aspect = a; blick(c, h, a < 0.8 ? 4.3 : h / 2 - (a < 1.05 ? 0.9 : 0.75), 0.07, 18); M.sx = nach(M.sx === undefined ? MX : M.sx, zug ? 0.25 : MX, 4.5, dt); c.position.x = M.sx; c.updateProjectionMatrix(); c.updateMatrixWorld(); R.render(M.s, c); var p = aufSchirm(c, r, MX, 2.05, 2.1), p2 = aufSchirm(c, r, MX + 0.72, 2.05, 2.1); return { x: p.x, y: p.y, r: p2.x - p.x };
  }

  /* ================= Tauschtag: Wer unter dem Zeiger steht, hüpft und landet als jemand anderes ================= */
  function menge() {
    var s = C.s = new T.Scene(); s.environment = env; s.fog = new T.Fog(PIS, 44, 74); C.c = new T.PerspectiveCamera(20, 1, 0.5, 200); C.l = sonne(1.1, 34, innerWidth < 700 ? 2048 : 4096, -14, 26, 8); C.l.target.position.set(0, 0, -10); s.add(C.l, C.l.target, new T.AmbientLight('#ffffff', 0.34)); var bo = new T.Mesh(new T.PlaneGeometry(240, 200), new T.ShadowMaterial({ opacity: 0.16, color: '#0d2a1c' })); bo.rotation.x = -Math.PI / 2; bo.receiveShadow = true; s.add(bo);
    C.max = 133; C.m = [0, 1, 2, 3, 4].map(function (i) { var k = new T.InstancedMesh(Figuren.menge(i, 0.4), stoff, C.max); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; k.count = 0; s.add(k); return k; }); C.o = new T.Object3D(); C.o.rotation.order = 'YXZ'; C.p = []; var z = zufall(77); for (var j = 0; j < 7; j++) for (i = 0; i < 19; i++) C.p.push({ x: (i - 9 + (j % 2) * 0.5 - 0.25) * 4.3 + (z() - 0.5) * 0.5, z: -j * 4 + (z() - 0.5) * 0.5, art: -1, v: z(), t: 0, d: 0, nr: j * 19 + i }); var i; C.p.forEach(function (p) { p.art = waehle(p); });
  }
  /* Nie dieselbe Figur wie davor, dahinter oder links und rechts */
  function waehle(p) { var n = p.nr, um = [n - 19, n + 19, n - 1, n + 1, n - 38].map(function (k) { var q = C.p[k]; return q ? q.neu === undefined ? q.art : q.neu : -1; }), a = Math.random() * 5 | 0, b = a, g = 9; for (var i = 0; i < 5; i++) { var k = (a + i) % 5, s = um.filter(function (x) { return x === k; }).length + (k === p.art ? 3 : 0); if (s < g) { g = s; b = k; } } return b; }
  function tauschen(r, zeiger, dt) {
    if (!ausschnitt(r)) return; var a = r.width / r.height, c = C.c, o = C.o, n = [0, 0, 0, 0, 0], half = Math.tan((a < 1.3 ? 15 : 10) * Math.PI / 180) * a, drin = zeiger && zeiger.y > r.top && zeiger.y < r.bottom, nx = drin ? (zeiger.x - r.left) / r.width * 2 - 1 : 0, wl = (uhr * 0.22 % 1.5) * 2.6 - 1.3;
    C.p.forEach(function (p) {
      var dist = 34 - p.z * 0.95, sx = p.x / (dist * half), nah = drin ? Math.abs(sx - nx) < 0.05 + 0.03 * p.v : Math.abs(sx - wl) < 0.02; if (p.t <= 0 && nah && !p.ruh) { p.t = 0.0001; p.neu = waehle(p); p.dau = 0.62 + p.v * 0.16; } if (!nah && p.t <= 0) p.ruh = 0;
      if (p.t > 0) { p.t += dt / p.dau; if (p.t > 0.5 && p.neu !== undefined) { p.art = p.neu; p.neu = undefined; } if (p.t >= 1) { p.t = 0; p.ruh = 1; } } var t = p.t, h = Math.sin(t * Math.PI), land = t > 0.88 ? Math.sin((t - 0.88) / 0.12 * Math.PI) * 0.15 : 0, sy = 1 - land + Math.sin(uhr * 2.2 + p.v * 9) * 0.012; p.d = nach(p.d, Math.atan2((drin ? nx : Math.sin(uhr * 0.4) * 0.3) * 20 - p.x, 18 - p.z) * 0.9, 3 + p.v * 3, dt);
      o.position.set(p.x, h * 3.1, p.z); o.rotation.set(0, p.d + weich(t) * Math.PI * 2, 0); o.scale.set(1 + land * 0.5, sy, 1 + land * 0.5); o.updateMatrix(); C.m[p.art].setMatrixAt(n[p.art]++, o.matrix);
    }); C.m.forEach(function (m, i) { m.count = n[i]; m.instanceMatrix.needsUpdate = true; });
    c.aspect = a; c.fov = a < 1.3 ? 30 : 20; c.position.set(0, 13.5, 34); c.lookAt(0, a < 1.3 ? 4.0 : 1.7, -8); c.updateProjectionMatrix(); R.render(C.s, c);
  }

  /* ================= Korb: eine offene Kapselhälfte, in die alles hineinfällt ================= */
  var Korb = (function () {
    var r2, s, c, l, K, L = [], deck, da = false, RB = 3.1, zu = 0; var N = 22;
    function init(cv) { r2 = zeichner(cv); s = new T.Scene(); s.environment = studio(r2); c = new T.PerspectiveCamera(18, 1, 0.5, 200); l = sonne(1.06, 8, 1024, -6, 13, 10); s.add(l, new T.AmbientLight('#ffffff', 0.36)); var bo = new T.Mesh(new T.PlaneGeometry(80, 60), new T.ShadowMaterial({ opacity: 0.17, color: '#0d2a1c' })); bo.rotation.x = -Math.PI / 2; bo.position.y = -RB; bo.receiveShadow = true; s.add(bo); deck = kapsel('#ff8fb2', true); deck.innen.visible = false; deck.scale.setScalar(RB); s.add(deck); K = Kugeln(N); da = true; }
    function netzFuer(a) { if (a === 'k') { var k = kapsel(['#b79bf0', '#8ecb52', '#f8d23c'][Math.random() * 3 | 0]); k.scale.setScalar(1); return k; } var g = new T.Group(), m; if (a === 'b') { m = new T.Group(); G.kasten.children.forEach(function (c) { if (G.kasten.m.indexOf(c) < 0) m.add(c.clone()); }); m.position.y = -1.86; g.add(m); g.scale.setScalar(0.42); return g; } m = netz(geo[a], stoff); m.position.y = -1.3; g.add(m); g.scale.setScalar(0.64); return g; }
    return {
      init: init, zu: function (b) { zu = b ? 1 : 0; },
      /* W: Liste der Dinge im Korb, z. B. [0, 0, 'k'] */
      setze: function (W0) { if (!da) return; var alt = L.slice(), neu = []; W0.slice(0, N).forEach(function (a) { var j = alt.findIndex(function (q) { return q && q.a === a; }); if (j >= 0) { neu.push(alt[j]); alt[j] = null; } else neu.push({ a: a }); }); alt.forEach(function (q) { if (q) { s.remove(q.m); K.an[q.i] = false; } }); var w = 0; neu.forEach(function (q) { if (q.m) return; for (var i = 0; i < N; i++) if (!K.an[i]) break; if (i === N) return; q.i = i; q.m = netzFuer(q.a); q.kr = (Math.random() - 0.5) * 0.9; q.gd = (Math.random() - 0.5) * 0.9; s.add(q.m); K.an[i] = true; K.r[i] = 1.02; K.x[i * 3] = (Math.random() - 0.5) * 1.6; K.x[i * 3 + 1] = 5.5 + w++ * 1.9; K.x[i * 3 + 2] = (Math.random() - 0.5) * 1.2; K.v[i * 3] = K.v[i * 3 + 2] = 0; K.v[i * 3 + 1] = -4; }); L = neu.filter(function (q) { return q.m; }); },
      zeichne: function (w, h, dt) {
        if (!da || w < 2) return; if (r2.w0 !== w || r2.h0 !== h) { r2.setSize(w, h, false); r2.w0 = w; r2.h0 = h; }
        K.takt(dt, function (i, a) { var x = K.x[a], y = K.x[a + 1], z = K.x[a + 2], m = RB * 0.95 - K.r[i], d; if (y < -0.45) K.stoss(i, 0, 1, 0, -0.45 - y, 0.25); if (y < 0) { d = Math.sqrt(x * x + y * y + z * z); if (d > m) K.stoss(i, -x / d, -y / d, -z / d, d - m, 0.25); } else { d = Math.hypot(x, z); if (d > m) K.stoss(i, -x / d, 0, -z / d, d - m, 0.2); } });
        L.forEach(function (q) { var a = q.i * 3; q.m.position.set(K.x[a], K.x[a + 1], K.x[a + 2]); if (q.a === 'k') q.m.quaternion.copy(K.q[q.i]); else { q.w = nach(q.w || 0, cl(K.v[a] * 0.12, -0.5, 0.5), 8, dt); q.m.rotation.set(-0.12, q.gd, q.kr - q.w); } });
        deck.halb[0].visible = zu > 0; deck.z0 = nach(deck.z0 === undefined ? 1 : deck.z0, zu ? 0 : 1, 7, dt); deck.deckel.rotation.x = -deck.z0 * 1.5; deck.deckel.position.y = deck.z0 * 2.2; r2.clear(); c.aspect = w / h; blick(c, 9.6, 0.75, 0.24, 18); c.updateProjectionMatrix(); r2.render(s, c);
      }
    };
  })();

  return {
    film: function (q) { FILM = q; }, Korb: Korb, zustand: zustand, huepf: huepf, fenster: fenster, fach: fach, probe: probe, tauschen: tauschen, ruehren: ruehren, hero: REIHE,
    init: function (cv) { T.ColorManagement.legacyMode = false; T.ColorManagement.enabled = true; R = zeichner(cv); env = studio(R); regal(); automat(); menge(); },
    groesse: function (w, h) { W = w; H = h; R.setSize(w, h, false); },
    warm: function () { F.forEach(function (f) { f.visible = true; }); Object.keys(G).forEach(function (k) { G[k].visible = true; }); R.compile(S, cam); R.compile(M.s, M.c); R.compile(C.s, C.c); },
    anfang: function (dt) { uhr += dt; R.setScissorTest(false); R.setViewport(0, 0, W, H); R.clear(); R.setScissorTest(true); }
  };
})();
