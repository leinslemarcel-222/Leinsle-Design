/* Die Kletterfigur. Man sieht sie von hinten. Hände und Füße sind feste Punkte an der Wand, der Körper hängt mit Gewicht dazwischen.
   Alles in den Maßen der Wand: x nach rechts, y nach oben, z aus der Wand heraus. */
window.Kletterin = (function () {
  var T = THREE, ARM = 1.92, BEIN = 2.12;
  function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function weich(x) { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }
  function matt(f, r) { return new T.MeshStandardMaterial({ color: f, roughness: r || 0.78, metalness: 0 }); }
  function netz(g, m) { var q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; return q; }
  var a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), e = new T.Vector3(), n1 = new T.Vector3(), n2 = new T.Vector3(), ta = new T.Vector3();

  /* Ein Arm oder Bein: Schlauch über Schulter, Ellbogen, Hand. Vorn Stoff, hinten Haut */
  var N = 22, M = 12;
  function Glied(r0, r1, stoff, haut, bis) {
    var g = new T.BufferGeometry(), po = new Float32Array((N + 1) * (M + 1) * 3), no = new Float32Array(po.length), co = new Float32Array(po.length), ix = [], i, j, f1 = new T.Color(stoff), f2 = new T.Color(haut);
    for (i = 0; i <= N; i++) for (j = 0; j <= M; j++) { var k = (i * (M + 1) + j) * 3, f = i / N < bis ? f1 : f2; co[k] = f.r; co[k + 1] = f.g; co[k + 2] = f.b; if (i < N && j < M) { var q = i * (M + 1) + j; ix.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1); } }
    g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(po, 3)); g.setAttribute('normal', new T.BufferAttribute(no, 3)); g.setAttribute('color', new T.BufferAttribute(co, 3)); var m = netz(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })); m.frustumCulled = false;
    /* p: Ansatz, q: Ende, L: Länge, k: wohin sich das Gelenk beugt */
    m.lege = function (p, q, L, k) {
      d.subVectors(q, p); var D = Math.max(0.001, d.length()), h = Math.sqrt(Math.max(0, L * L - D * D)) / 2; e.copy(k).addScaledVector(d, -k.dot(d) / (D * D)).normalize(); c.addVectors(p, q).multiplyScalar(0.5).addScaledVector(e, h * 1.25); n1.set(0, 0, 1);
      for (var i = 0; i <= N; i++) {
        var t = i / N, u = 1 - t, A = u * u, B = 2 * u * t, C = t * t, r = r0 + (r1 - r0) * t; r *= i / N < bis ? 1.2 : 1; if (i === 0) r *= 0.92; a.set(0, 0, 0).addScaledVector(p, A).addScaledVector(c, B).addScaledVector(q, C); ta.set(0, 0, 0).addScaledVector(p, -2 * u).addScaledVector(c, 2 * (u - t)).addScaledVector(q, 2 * t).normalize(); n2.crossVectors(ta, n1).normalize(); n1.crossVectors(n2, ta).normalize();
        for (var j = 0; j <= M; j++) { var w = j / M * Math.PI * 2, s = Math.sin(w), o = Math.cos(w), k3 = (i * (M + 1) + j) * 3; no[k3] = n2.x * o + n1.x * s; no[k3 + 1] = n2.y * o + n1.y * s; no[k3 + 2] = n2.z * o + n1.z * s; po[k3] = a.x + no[k3] * r; po[k3 + 1] = a.y + no[k3 + 1] * r; po[k3 + 2] = a.z + no[k3 + 2] * r; }
      } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    };
    return m;
  }

  function neu(o) {
    var g = new T.Group(), hemd = matt(o.hemd), hose = matt(o.hose), haut = matt(o.haut, 0.62), haar = matt(o.haar, 0.9), schuh = matt(o.schuh, 0.6);
    var rumpf = new T.Group(), br = netz(new T.CapsuleGeometry(0.4, 0.62, 12, 30), hemd), hu = netz(new T.SphereGeometry(0.42, 30, 22), hose); br.scale.set(1.06, 1, 0.78); br.position.y = 0.5; hu.scale.set(1.04, 0.86, 0.86); rumpf.add(br, hu);
    var sack = new T.Group(), sa = netz(new T.CylinderGeometry(0.17, 0.15, 0.32, 22), matt(o.sack)), ra = netz(new T.TorusGeometry(0.165, 0.035, 10, 26), matt('#ffffff')), ku = new T.Mesh(new T.CircleGeometry(0.15, 22), matt('#ffffff', 1)); ra.rotation.x = Math.PI / 2; ra.position.y = 0.16; ku.rotation.x = -Math.PI / 2; ku.position.y = 0.13; sack.add(sa, ra, ku); sack.position.set(0, 0.05, 0.44); rumpf.add(sack);
    var kopf = new T.Group(), sch = netz(new T.SphereGeometry(0.36, 32, 24), haut), fr = netz(new T.SphereGeometry(0.385, 32, 24), haar), ohr = [-1, 1].map(function (s) { var q = netz(new T.SphereGeometry(0.075, 14, 10), haut); q.position.set(s * 0.37, -0.03, -0.04); q.scale.set(0.6, 1.1, 0.8); return q; }); sch.scale.set(0.96, 1.08, 1); fr.scale.set(1, 0.98, 1); fr.position.set(0, 0.075, 0.05); kopf.add(sch, fr, ohr[0], ohr[1]);
    if (o.dutt) { var du = netz(new T.SphereGeometry(0.17, 22, 16), haar); du.position.set(0, 0.42, 0.2); kopf.add(du); } if (o.zopf) { var zo = netz(new T.CapsuleGeometry(0.09, 0.42, 8, 16), haar); zo.position.set(0, -0.2, 0.42); zo.rotation.x = -0.2; kopf.add(zo); kopf.zopf = zo; } if (o.band) { var ba = netz(new T.TorusGeometry(0.375, 0.05, 10, 40), matt(o.band)); ba.rotation.x = Math.PI / 2 - 0.12; ba.position.y = 0.07; kopf.add(ba); }
    var hals = netz(new T.CylinderGeometry(0.14, 0.17, 0.3, 18), haut); var joch = new T.Group(), jo = netz(new T.CapsuleGeometry(0.25, 0.44, 10, 26), hemd); jo.rotation.z = Math.PI / 2; jo.scale.z = 1.06; jo.position.y = 0.04; joch.add(jo); g.add(rumpf, kopf, hals, joch);
    var arme = [-1, 1].map(function () { var q = Glied(0.145, 0.1, o.hemd, o.haut, 0.26); g.add(q); return q; }), beine = [-1, 1].map(function () { var q = Glied(0.2, 0.115, o.hose, o.haut, 0.5); g.add(q); return q; });
    var haende = [-1, 1].map(function (s) { var h = new T.Group(), pa = netz(new T.SphereGeometry(0.135, 18, 14), haut); pa.scale.set(1, 1.1, 0.72); h.add(pa); for (var i = 0; i < 4; i++) { var fi = netz(new T.CapsuleGeometry(0.034, 0.11, 5, 8), haut); fi.position.set((i - 1.5) * 0.062, 0.12, -0.05); fi.rotation.x = -0.85; h.add(fi); } var da = netz(new T.CapsuleGeometry(0.038, 0.09, 5, 8), haut); da.position.set(-s * 0.13, 0.03, -0.03); da.rotation.z = s * 0.7; h.add(da); g.add(h); return h; });
    var schuhe = [-1, 1].map(function () { var h = new T.Group(), k = netz(new T.SphereGeometry(0.17, 20, 14), schuh), sp = netz(new T.SphereGeometry(0.125, 18, 12), schuh), so = netz(new T.SphereGeometry(0.155, 18, 12), matt('#2b0f52')); k.scale.set(0.86, 0.86, 1.15); sp.position.set(0, -0.02, -0.17); sp.scale.set(0.95, 0.8, 1.3); so.position.set(0, -0.075, -0.09); so.scale.set(0.92, 0.42, 1.85); h.add(k, sp, so); g.add(h); return h; });

    var F = { g: g, art: 'wand', zeit: Math.random() * 9, C: new T.Vector3(), P: new T.Vector3(), cv: new T.Vector3(), pv: new T.Vector3(), H: [], S: [], halt: [null, null], weg: [], ruhe: 0, zug: new T.Vector3(0, -1, 0), blick: null, boden: function (p) { return p.y - (o.boden || -99); }, tempo: o.tempo || 1 };
    [0, 1].forEach(function (i) { F.H.push({ p: new T.Vector3(), von: new T.Vector3(), nach: new T.Vector3(), v: new T.Vector3(), t: 1, d: 1 }); F.S.push({ p: new T.Vector3(), von: new T.Vector3(), nach: new T.Vector3(), v: new T.Vector3(), t: 1, d: 1 }); });

    function griff(h, i) { return b.set(h.x + (i ? 0.13 : -0.13), h.y + 0.02 + h.ry * 0.22, h.z + 0.1); }
    F.setze = function (h) { F.art = 'wand'; F.halt = [h, h]; F.weg = []; [0, 1].forEach(function (i) { F.H[i].p.copy(griff(h, i)); F.H[i].t = 1; F.S[i].p.set(h.x + (i ? 0.55 : -0.55), h.y - 4.2, 0.16); F.S[i].t = 1; F.H[i].v.set(0, 0, 0); }); F.C.set(h.x, h.y - 1.5, 0.95); F.P.set(h.x, h.y - 2.6, 0.85); F.cv.set(0, 0, 0); F.pv.set(0, 0, 0); };
    /* Die freie Hand ist die, die weiter weg vom nächsten Griff ist */
    F.greif = function (h, dauer) { var i, H = F.halt; if (H[0] === H[1]) i = h.x > H[0].x ? 1 : 0; else i = Math.hypot(H[0].x - h.x, H[0].y - h.y) > Math.hypot(H[1].x - h.x, H[1].y - h.y) ? 0 : 1; var q = F.H[i]; q.von.copy(q.p); q.nach.copy(griff(h, i)); q.t = 0; q.d = dauer || (0.42 + 0.07 * q.von.distanceTo(q.nach)) / F.tempo; F.halt[i] = h; F.blick = h; return i; };
    F.nach = function (h) { var i = F.halt[0] === h ? 1 : 0, q = F.H[i]; if (F.halt[i] === h) return; q.von.copy(q.p); q.nach.copy(griff(h, i)); q.t = 0; q.d = 0.5 / F.tempo; F.halt[i] = h; };
    F.beschaeftigt = function () { return F.H[0].t < 1 || F.H[1].t < 1; };
    F.falle = function (vx) { if (F.art !== 'wand') return; F.art = 'fall'; F.weg = []; F.ft = 0; F.unten = 0; F.cv.set(vx || 0, 1.4, 2.1); F.pv.set((vx || 0) * 0.6, 0.4, 2.3); F.H.concat(F.S).forEach(function (q) { q.t = 1; q.v.set(0, 0, 2); }); };
    F.auf = function (h) { F.art = 'wand'; F.halt = [h, h]; F.weg = []; [0, 1].forEach(function (i) { var q = F.H[i]; q.von.copy(q.p); q.nach.copy(griff(h, i)); q.t = 0; q.d = 0.75 + i * 0.12; F.S[i].t = 1; }); };

    var links = new T.Vector3(), sh = new T.Vector3(), hi = new T.Vector3(), po = new T.Vector3(), auf = new T.Vector3(), quer = new T.Vector3(), vor = new T.Vector3(), mat = new T.Matrix4(), sicht = new T.Vector3();
    function feder(p, v, z, k, da, dt) { v.x += ((z.x - p.x) * k - v.x * da) * dt; v.y += ((z.y - p.y) * k - v.y * da) * dt; v.z += ((z.z - p.z) * k - v.z * da) * dt; p.addScaledVector(v, dt); }
    F.takt = function (dt, H) {
      F.zeit += dt; var i, q, w = F.zeit, n = Math.max(1, Math.ceil(dt / 0.008)), hh = dt / n;
      if (F.art === 'wand') {
        for (i = 0; i < 2; i++) { q = F.H[i]; if (q.t < 1) { q.t = Math.min(1, q.t + dt / q.d); var t = weich(q.t); q.p.lerpVectors(q.von, q.nach, t); q.p.z += Math.sin(q.t * Math.PI) * 0.6; q.p.y += Math.sin(q.t * Math.PI) * 0.18; if (q.t >= 1 && F.beimGriff) F.beimGriff(F.halt[i]); } }
        /* Wohin der Oberkörper will: unter die Hände, so tief, wie es die Arme bequem hergeben */
        var A = F.H[0].t < 1 ? F.H[0].nach : F.H[0].p, B = F.H[1].t < 1 ? F.H[1].nach : F.H[1].p, breit = Math.max(0, Math.abs(A.x - B.x) / 2 - 0.4), tief = cl(Math.sqrt(Math.max(0.2, 1.62 * 1.62 - breit * breit)), 0.55, 1.55), hb = F.beschaeftigt(); c.set((A.x + B.x) / 2 + Math.sin(w * 0.9) * 0.05, (A.y + B.y) / 2 - tief - Math.abs(A.y - B.y) * 0.18 + Math.sin(w * 1.7) * 0.035, 0.92 + F.zug.z * 0.5 + (hb ? -0.08 : 0)); links.copy(c);
        for (var s = 0; s < n; s++) {
          feder(F.C, F.cv, links, 62, 12.5, hh); po.copy(F.C).addScaledVector(F.zug, 1.0); po.x += ((F.S[0].p.x + F.S[1].p.x) / 2 - po.x) * 0.26 + Math.sin(w * 0.9 + 1) * 0.06; po.z = Math.max(0.62, po.z); feder(F.P, F.pv, po, 48, 9.5, hh); d.subVectors(F.P, F.C); var R0 = d.length(), R1 = cl(R0, 0.9, 1.06); if (R1 !== R0) { d.multiplyScalar(1 / R0); F.P.copy(F.C).addScaledVector(d, R1); var rv = d.x * (F.pv.x - F.cv.x) + d.y * (F.pv.y - F.cv.y) + d.z * (F.pv.z - F.cv.z); if (rv * (R0 - R1) > 0) F.pv.addScaledVector(d, -rv); F.P.z = Math.max(0.6, F.P.z); }
          for (i = 0; i < 2; i++) { a.set(F.C.x + (i ? 0.42 : -0.42), F.C.y + 0.28, F.C.z); d.subVectors(F.H[i].p, a); var D = d.length(); if (D > ARM && F.H[i].t >= 1) F.C.addScaledVector(d, (D - ARM) / D * 0.5); }
        }
        /* Füße: bequemer Platz unter der Hüfte, am liebsten auf einem Griff, sonst auf Reibung an der Wand */
        for (i = 0; i < 2; i++) {
          q = F.S[i]; if (q.t < 1) { q.t = Math.min(1, q.t + dt / q.d); q.p.lerpVectors(q.von, q.nach, weich(q.t)); q.p.z += Math.sin(q.t * Math.PI) * 0.42; continue; } if (F.S[1 - i].t < 1) continue; var seit = i ? 1 : -1; a.set(F.P.x + seit * 0.62, Math.max(F.min === undefined ? -99 : F.min, F.P.y - 1.52), 0.17); hi.set(F.P.x + seit * 0.2, F.P.y - 0.1, F.P.z); if (a.distanceTo(q.p) < 0.78 && hi.distanceTo(q.p) < BEIN) { if (hi.distanceTo(q.p) < BEIN * 1.06) continue; }
          var best = null, bd = 0.72; (H || []).forEach(function (h) { if (h.weg || h === F.halt[0] || h === F.halt[1]) return; var x = Math.hypot(h.x - a.x, h.y + h.ry * 0.6 - a.y); if (x < bd) { bd = x; best = h; } }); q.von.copy(q.p); if (best) q.nach.set(best.x, best.y + best.ry * 0.75, best.z + 0.16); else q.nach.copy(a); q.t = 0; q.d = (0.26 + 0.05 * q.von.distanceTo(q.nach)) / F.tempo;
        }
      } else {
        F.ft += dt; for (s = 0; s < n; s++) {
          F.cv.addScaledVector(F.zug, (F.unten > 0.12 ? 0 : 25) * hh); F.pv.addScaledVector(F.zug, 25 * hh); F.C.addScaledVector(F.cv, hh); F.P.addScaledVector(F.pv, hh); d.subVectors(F.C, F.P); D = d.length(); d.multiplyScalar((D - 1.0) / D * 0.5); F.C.sub(d); F.P.add(d); F.C.z = Math.max(0.6, F.C.z); F.P.z = Math.max(0.6, F.P.z);
          var by = F.boden(F.P) - 0.42; if (by < 0) { F.P.addScaledVector(F.zug, by); if (!F.unten) { F.unten = 0.001; if (F.beimAufprall) F.beimAufprall(); } var vn = F.pv.dot(F.zug); if (vn > 0) F.pv.addScaledVector(F.zug, -vn * (vn > 3 ? 1.32 : 1)); F.pv.multiplyScalar(0.93); F.cv.multiplyScalar(0.985); }
          if (F.unten) { po.copy(F.P).addScaledVector(F.zug, -0.93); po.z += 0.2; feder(F.C, F.cv, po, 90, 13, hh); if (F.unten > 0.12) { var br2 = Math.exp(-9 * hh); F.pv.x *= br2; F.pv.z *= br2; } }
        } if (F.unten) F.unten += dt;
        for (i = 0; i < 2; i++) {
          seit = i ? 1 : -1; if (F.unten) { a.copy(F.P); a.x += seit * 0.95; a.z += 0.42; a.addScaledVector(F.zug, 0.24); b.copy(F.P); b.x += seit * 0.5; b.z = Math.max(F.nahe || 0.25, b.z - 1.55); b.addScaledVector(F.zug, 0.2); } else { a.copy(F.C); a.x += seit * (1.15 + Math.sin(F.ft * 19 + i * 2) * 0.2); a.z += 0.3; a.addScaledVector(F.zug, -1.05 + Math.sin(F.ft * 23 + i) * 0.25); b.copy(F.P); b.x += seit * 0.75; b.z = Math.max(0.25, b.z - 0.5 + Math.sin(F.ft * 17 + i * 3) * 0.3); b.addScaledVector(F.zug, 1.25); }
          feder(F.H[i].p, F.H[i].v, a, 190, 21, Math.min(dt, 0.02)); feder(F.S[i].p, F.S[i].v, b, 170, 20, Math.min(dt, 0.02));
        }
      }
      stellen();
    };
    function stellen() {
      auf.subVectors(F.C, F.P).normalize(); vor.set(0, 0, 1); quer.crossVectors(auf, vor).normalize(); var dr = cl((F.H[1].p.y - F.H[0].p.y) * 0.07, -0.3, 0.3); quer.addScaledVector(auf, dr).normalize(); vor.crossVectors(quer, auf).normalize(); mat.makeBasis(quer, auf, vor); rumpf.quaternion.setFromRotationMatrix(mat); rumpf.position.copy(F.P); joch.quaternion.copy(rumpf.quaternion); joch.position.copy(F.C); sack.rotation.z = cl(-F.pv.x * 0.12, -0.6, 0.6); sack.rotation.x = cl(F.pv.y * 0.05, -0.3, 0.4);
      kopf.position.copy(F.C).addScaledVector(auf, 0.8); kopf.position.z += 0.02; hals.position.copy(F.C).addScaledVector(auf, 0.44); hals.quaternion.copy(rumpf.quaternion); var hx = 0, hy = 0; if (F.blick && F.art === 'wand') { hx = cl((F.blick.x - F.C.x) * 0.24, -0.75, 0.75); hy = cl((F.blick.y - F.C.y - 0.6) * 0.16, -0.5, 0.6); } if (F.unten) { hy = 0.12; if (F.kuck) { hx = cl((F.kuck.x - F.C.x) * 0.16, -0.95, 0.95); hy = cl((F.kuck.y - F.C.y) * 0.08, -0.15, 0.4); } } sicht.x += (hx - sicht.x) * 0.1; sicht.y += (hy - sicht.y) * 0.1; kopf.rotation.set(sicht.y, -sicht.x, -sicht.x * 0.25); if (kopf.zopf) kopf.zopf.rotation.set(-0.2 + cl(F.cv.y * 0.06, -0.8, 0.5), 0, cl(-F.cv.x * 0.14, -0.7, 0.7));
      for (var i = 0; i < 2; i++) {
        var s = i ? 1 : -1; sh.copy(F.C).addScaledVector(quer, s * 0.37).addScaledVector(auf, 0.05); d.subVectors(F.H[i].p, sh); var L = Math.max(ARM, d.length() * 1.004); a.copy(F.H[i].p); a.z += 0.05; e.set(s * 0.8, -0.75, 0.55); links.copy(e); arme[i].lege(sh, F.H[i].p, L, links); haende[i].position.copy(F.H[i].p); haende[i].rotation.set(F.art === 'wand' ? 0 : 0.4, 0, F.art === 'wand' ? cl((sh.x - F.H[i].p.x) * 0.32, -0.8, 0.8) : -s * 0.6);
        hi.copy(F.P).addScaledVector(quer, s * 0.21).addScaledVector(auf, -0.1); d.subVectors(F.S[i].p, hi); L = Math.max(BEIN, d.length() * 1.004); if (F.unten) links.set(s * 0.45, 1, 0.1); else links.set(s, 0.35, 0.42); beine[i].lege(hi, F.S[i].p, L, links); schuhe[i].position.copy(F.S[i].p); if (F.unten) schuhe[i].rotation.set(0.75, -s * 0.3, 0); else schuhe[i].rotation.set(0.25, -s * 0.38, 0);
      }
    }
    return F;
  }
  return { neu: neu };
})();
