/* Die Serie „Bohnen“: fünf Bohnen, die sich verkleidet haben, und eine, die es gelassen hat. Alles eigene Entwürfe, aus Formeln gebaut. */
window.Figuren = (function () {
  var T = THREE;
  /* bg: Farbe der Bühne, o/u: obere und untere Hälfte der Schrift */
  var liste = [
    { t: 'Tomate', s: 'Wird bei jedem Kompliment rot.', f: '#e2361a', bg: '#ffc4ae', o: '#e2361a', u: '#74140a' },
    { t: 'Zitrone', s: 'Sagt immer, was sie denkt.', f: '#f7c600', bg: '#a9d4ff', o: '#1747d6', u: '#0a1f63' },
    { t: 'Aubergine', s: 'Trägt Lila, auch im Hochsommer.', f: '#4c2183', bg: '#d8c4ff', o: '#5a28a0', u: '#210a45' },
    { t: 'Radieschen', s: 'Sieht süß aus. Ist es nicht.', f: '#e8246f', bg: '#bfe8c6', o: '#dc1f66', u: '#175c33' },
    { t: 'Pilz', s: 'Geht nur bei Regen raus.', f: '#c1572a', bg: '#f6dfae', o: '#b34a1d', u: '#46200d' },
    { t: 'Bohne', s: 'Hat sich als Einzige nicht verkleidet.', f: '#f3ead6', bg: '#17151a', o: '#fff3e4', u: '#e2361a' }
  ];
  var GRUEN = '#2f7d3a', HELL = '#6fb04a';

  function prof(y) { var u = 2 * y - 1; return Math.sqrt(Math.max(0, 1 - u * u)) * (1.04 - 0.2 * y) * (1 + 0.05 * Math.sin(y * Math.PI)); }
  /* Je Figur: Breite, Höhe, Tiefe; k verbiegt den Körper */
  var MASS = [[1.62, 1.12, 1.46], [1.42, 1.12, 1.32], [1.34, 1.42, 1.24], [1.42, 1.10, 1.32], [1.22, 1.10, 1.14], [1.34, 1.30, 1.18]], HB = 2.4;

  function mische(L) {
    var n = 0, m = 0; L.forEach(function (q) { n += q.g.attributes.position.count; m += q.g.index.count; });
    var p = new Float32Array(n * 3), o = new Float32Array(n * 3), c = new Float32Array(n * 3), ix = new Uint32Array(m), a = 0, b = 0;
    L.forEach(function (q) { var P = q.g.attributes.position, N = q.g.attributes.normal, F = new T.Color(q.f), i, k; for (i = 0; i < P.count; i++) { p[(a + i) * 3] = P.getX(i); p[(a + i) * 3 + 1] = P.getY(i); p[(a + i) * 3 + 2] = P.getZ(i); o[(a + i) * 3] = N.getX(i); o[(a + i) * 3 + 1] = N.getY(i); o[(a + i) * 3 + 2] = N.getZ(i); k = q.w ? q.w(P.getX(i), P.getY(i), P.getZ(i)) : F; c[(a + i) * 3] = k.r; c[(a + i) * 3 + 1] = k.g; c[(a + i) * 3 + 2] = k.b; } for (i = 0; i < q.g.index.count; i++) ix[b + i] = q.g.index.getX(i) + a; a += P.count; b += q.g.index.count; });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(o, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(new T.BufferAttribute(ix, 1)); return g;
  }
  function setz(g, x, y, z, rx, ry, rz, sx, sy, sz) { var m = new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new T.Vector3(sx || 1, sy || sx || 1, sz || sx || 1)); g.applyMatrix4(m); return g; }
  function kugel(r, d) { return new T.SphereGeometry(r, Math.round(40 * d), Math.round(26 * d)); }
  /* Ein Blatt: vorne spitz, in der Mitte gewölbt, zur Spitze hin gebogen */
  function blatt(l, b, dick, bieg, d) { var g = new T.SphereGeometry(1, Math.round(28 * d), Math.round(18 * d)), p = g.attributes.position, i, z, w; for (i = 0; i < p.count; i++) { z = (p.getZ(i) + 1) / 2; w = Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, z * 0.96 + 0.04), 0.72)), 0.8); p.setXYZ(i, p.getX(i) * b * (0.25 + 0.75 * w) * (1 - 0.65 * z * z), p.getY(i) * dick * (0.4 + 0.6 * w) - bieg * z * z + (1 - Math.abs(p.getX(i))) * 0.02, z * l); } g.computeVertexNormals(); return g; }
  function schwung(pts, r, d) { return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function (q) { return new T.Vector3(q[0], q[1], q[2] || 0); })), Math.round(20 * d), r, Math.round(16 * d), false); }

  /* d: Feinheit. Ergebnis nach beweglichen Teilen getrennt */
  function teile(i, d) {
    d = d || 1; var M = MASS[i], F = liste[i].f, H = HB * M[1], bie = i === 5 ? 0.34 : 0, r = [], pts = [], k, n = Math.round(56 * d);
    function krumm(y) { var u = y / H; return bie * (4 * u * (1 - u) - 0.5) * -1; }
    for (k = 0; k <= n; k++) { var y = (Math.sin(-Math.PI / 2 + k / n * Math.PI) + 1) / 2, w = prof(y); if (i === 1) w += 0; if (i === 2) w *= 1 - 0.16 * Math.pow(y, 2); pts.push(new T.Vector2(Math.max(1e-4, w), y * HB)); }
    var g = new T.LatheGeometry(pts, Math.round(96 * d), Math.PI, Math.PI * 2); g.computeVertexNormals(); setz(g, 0, 0, 0, 0, 0, 0, M[0], M[1], M[2]);
    if (bie) { var p = g.attributes.position; for (k = 0; k < p.count; k++) p.setX(k, p.getX(k) + krumm(p.getY(k))); g.computeVertexNormals(); }
    /* Naht der Drehform liegt hinten; die Normalen dort angleichen */
    (function (q) { var S = Math.round(96 * d), R = pts.length, N = q.attributes.normal, j; for (j = 0; j < R; j++) { var a = j, b = S * R + j, x = N.getX(a) + N.getX(b), y2 = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y2, z) || 1; N.setXYZ(a, x / l, y2 / l, z / l); N.setXYZ(b, x / l, y2 / l, z / l); } })(g);
    var koerper = { g: g, f: i === 4 ? '#f2e2c4' : F };
    if (i === 3) { var rosa = new T.Color(F), weiss = new T.Color('#fff4ec'); koerper.w = function (x, y3) { var t = Math.max(0, Math.min(1, (y3 / H - 0.10) / 0.24)); t = t * t * (3 - 2 * t); return new T.Color().copy(weiss).lerp(rosa, t); }; }
    if (i === 1) { var gelb = new T.Color(F), tief = new T.Color('#f2ab00'); koerper.w = function (x, y3) { return new T.Color().copy(tief).lerp(gelb, Math.min(1, y3 / H * 1.6)); }; }
    r.push(koerper);
    /* Punkt und Richtung auf dem Körper: dort sitzen Augen und Mund */
    function auf(h, th) { var yy = h / H, f = i === 2 ? 1 - 0.16 * yy * yy : 1, rr = prof(yy) * f, e = 0.004, f2 = i === 2 ? 1 - 0.16 * (yy + e) * (yy + e) : 1, dr = (prof(yy + e) * f2 - rr) / e / H, s = Math.sin(th), c = Math.cos(th); return { p: new T.Vector3(rr * M[0] * s + krumm(h), h, rr * M[2] * c), n: new T.Vector3(s / M[0], -dr, c / M[2]).normalize() }; }
    function drauf(geo, h, th, tief) { var a = auf(h, th), o = new T.Object3D(); o.position.copy(a.p).addScaledVector(a.n, tief || 0); o.lookAt(o.position.clone().add(a.n)); o.updateMatrix(); geo.applyMatrix4(o.matrix); return geo; }

    var he = i === 4 ? 0.50 : i === 2 ? 0.60 : i === 5 ? 0.64 : 0.60, ah = H * he, ab = i === 4 ? 0.30 : 0.29, augen = [];
    [-ab, ab].forEach(function (th) { var e = kugel(0.13, d * 0.8); e.scale(0.82, 1.26, 0.34); augen.push({ g: drauf(e, ah, th), f: '#0d0a0a' }); });
    /* Mund: fünf Launen */
    var mb = { 0: [0.13, 1.15, 0.7], 2: [0.10, 1.12, 0.76], 4: [0.09, 1.0, 1.0], 5: [0.15, 1.2, 0.6] }[i], mu;
    if (mb) mu = new T.TorusGeometry(mb[0], 0.022, 8, 24, Math.PI * mb[2]).rotateZ(Math.PI * mb[1]); else if (i === 1) mu = new T.CapsuleGeometry(0.022, 0.2, 6, 10).rotateZ(Math.PI / 2 + 0.16); else mu = new T.TorusGeometry(0.075, 0.024, 8, 26);
    r.push({ g: drauf(mu, ah - H * 0.105, 0, 0.002), f: '#0d0a0a' });

    /* Verkleidung */
    if (i === 0) { for (k = 0; k < 5; k++) r.push({ g: setz(blatt(1.12, 0.26, 0.07, 0.36, d), 0, H + 0.03, 0, 0.02 + (k % 2) * 0.05, k / 5 * Math.PI * 2 + 0.32, 0), f: GRUEN }); r.push({ g: schwung([[0, H - 0.05], [0.0, H + 0.16], [0.10, H + 0.40]], 0.085, d), f: GRUEN }, { g: setz(kugel(0.087, d * 0.6), 0.10, H + 0.40, 0), f: GRUEN }); }
    if (i === 1) { var nu = new T.SphereGeometry(0.34, Math.round(30 * d), Math.round(20 * d)); nu.scale(1, 0.9, 1); r.push({ g: setz(nu, 0, H - 0.05, 0), f: F }, { g: schwung([[0, H + 0.2], [0.02, H + 0.34], [0.05, H + 0.46]], 0.06, d), f: GRUEN }, { g: setz(kugel(0.061, d * 0.6), 0.05, H + 0.46, 0), f: GRUEN }, { g: setz(blatt(1.0, 0.30, 0.05, 0.16, d), 0.04, H + 0.36, 0, -0.32, 1.25, 0.12), f: HELL }); }
    if (i === 2) { for (k = 0; k < 6; k++) r.push({ g: setz(blatt(0.98, 0.30, 0.08, 0.50, d), 0, H + 0.04, 0, 0.12, k / 6 * Math.PI * 2 + 0.52, 0), f: GRUEN }); r.push({ g: schwung([[0, H - 0.05], [0.0, H + 0.24], [0.13, H + 0.46], [0.34, H + 0.56]], 0.125, d), f: GRUEN }, { g: setz(kugel(0.127, d * 0.7), 0.34, H + 0.56, 0), f: GRUEN }); }
    if (i === 3) { [[-0.42, -0.62, 1.15], [0.34, 0.5, 1.25], [0.02, 0.0, 1.42], [0.1, 2.6, 0.9]].forEach(function (q, j) { r.push({ g: setz(blatt(q[2], 0.31, 0.07, -0.1, d), 0, H - 0.04, 0, -1.28 + (j === 3 ? -0.2 : 0.06), q[1] * 2.1, 0), f: j % 2 ? HELL : GRUEN }); }); }
    if (i === 4) {
      var hp = [], hn = Math.round(40 * d); for (k = 0; k <= hn; k++) { var a = k / hn; hp.push(a < 0.24 ? new T.Vector2(0.0001 + (1.92 - 0.0) * (a / 0.24), 0.10 - 0.10 * Math.sin(a / 0.24 * Math.PI) - 0.02) : new T.Vector2(1.92 * Math.pow(Math.max(0, Math.cos((a - 0.24) / 0.76 * Math.PI / 2)), 0.72) + 0.0001, 0.08 + 1.42 * Math.sin((a - 0.24) / 0.76 * Math.PI / 2))); }
      var hut = new T.LatheGeometry(hp, Math.round(90 * d), Math.PI, Math.PI * 2); hut.computeVertexNormals(); setz(hut, 0, H * 0.63, 0, -0.05, 0, 0.06); var rot = new T.Color(F), sand = new T.Color('#ead4ae'); r.push({ g: hut, f: F, w: function (x, y4, z4) { return y4 < H * 0.63 + 0.05 && Math.hypot(x, z4) < 1.75 ? sand : rot; } });
      [[0.25, 0.62, 0.30], [-0.75, 0.95, 0.22], [1.15, 0.8, 0.24], [-0.15, 1.12, 0.17], [-1.5, 0.55, 0.26], [0.62, 1.2, 0.2], [2.4, 0.7, 0.3], [3.6, 0.8, 0.26], [4.4, 0.45, 0.22]].forEach(function (q) { var s = kugel(q[2], d * 0.6), al = q[1], rr = 1.92 * Math.pow(Math.cos(al), 0.72), hh = 0.08 + 1.42 * Math.sin(al), o = new T.Object3D(), v = new T.Vector3(Math.sin(q[0]) * rr, H * 0.63 + hh, Math.cos(q[0]) * rr); s.scale(1, 1, 0.22); o.position.copy(v); o.lookAt(v.x + Math.sin(q[0]) * 1.42 * Math.cos(al), v.y + 1.92 * Math.sin(al), v.z + Math.cos(q[0]) * 1.42 * Math.cos(al)); o.rotateZ(0.3); o.updateMatrix(); s.applyMatrix4(o.matrix); setz(s, 0, 0, 0); r.push({ g: s, f: '#fff3dd' }); });
    }
    /* Arme an der Schulter, Füße als weiche Noppen */
    var gl = i === 3 ? '#fff4ec' : i === 4 ? '#f2e2c4' : F, sh = H * 0.46, arme = [-1, 1].map(function (s) { var q = auf(sh, s * Math.PI / 2), c = new T.CapsuleGeometry(0.19, 0.42, Math.round(8 * d) + 2, Math.round(20 * d)); c.translate(0, -0.26, 0); return { x: q.p.x - s * 0.06, y: sh + 0.12, g: mische([{ g: c, f: i === 3 ? F : gl }]) }; });
    [-1, 1].forEach(function (s) { r.push({ g: setz(kugel(0.42, d), s * M[0] * 0.40 + krumm(0) * 0.5, 0.15, 0.34, 0, s * 0.16, 0, 0.98, 0.52, 1.25), f: gl }); });
    return { rumpf: r, augen: augen, ah: ah, arme: arme, h: H };
  }
  function stoff() { return new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.62 }); }
  /* Einzelfigur mit beweglichen Augen und Armen */
  function figur(i, mat) {
    var q = teile(i, 1), g = new T.Group(), k = new T.Group(), m = new T.Mesh(mische(q.rumpf), mat), ag = mische(q.augen), a; m.castShadow = m.receiveShadow = true; ag.translate(0, -q.ah, 0); a = new T.Mesh(ag, mat); a.position.y = q.ah; k.add(m, a);
    g.arme = q.arme.map(function (r, s) { var e = new T.Mesh(r.g, mat), p = new T.Group(); e.castShadow = e.receiveShadow = true; p.position.set(r.x, r.y, 0.12); p.add(e); k.add(p); p.seite = s ? 1 : -1; return p; });
    g.add(k); g.k = k; g.augen = a; g.h = q.h; return g;
  }
  /* Ganze Figur als ein Stück, grob, für die Menge */
  function menge(i, d) { var q = teile(i, d || 0.42), L = q.rumpf.concat(q.augen); q.arme.forEach(function (a, s) { var g = a.g; g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(a.x, a.y, 0.12), new T.Quaternion().setFromEuler(new T.Euler(0.1, 0, (s ? 1 : -1) * 0.34)), new T.Vector3(1, 1, 1))); L.push({ g: g, f: i === 4 ? '#f2e2c4' : liste[i].f }); }); return mische(L); }
  return { liste: liste, figur: figur, menge: menge, stoff: stoff };
})();
