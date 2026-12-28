/* =====================================================================
   Leinsle Design · Kontakt mit Vorstellung (28.12.2026)
   Man steckt in riesigen Buchstaben (HALLO ICH BIN MARCEL). Mit Abstand ergeben sie ein Porträt,
   dann fliegen die Zeichen hinüber und werden zur Überschrift „Schreiben Sie mir.“.
   Computer (bis zum Porträt): hängt am Scrollen. Handy und Tablet: läuft einmal von selbst, das Scrollen bleibt frei.
   Ohne Skript oder bei „Bewegung reduzieren“ steht alles sofort fertig da.
   ===================================================================== */
(function () {
  'use strict';
  var sec = document.querySelector('.kt'); if (!sec || !window.HTMLCanvasElement) return;
  function $(s) { return sec.querySelector(s); }
  var root = document.documentElement, eng = root.classList.contains('handy'), ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var st = $('.kt__st'), innen = $('.kt__in'), box = $('.kt__b'), h2 = $('.kt__h'), cv = $('.kt__cv'), x = cv.getContext('2d');
  var ZEICHEN = '01HALOICBNMRE', SATZ = 'HALLOICHBINMARCEL', RX = 18, RY = 22, DAUER = 4.6, AB_BILD = 0.5, LX = 0.5, LY = 0.3, DICHT = 2.3;
  var P = [], W = 0, H = 0, B, d = 1, fs = 8, gs = 8, at, blass, p = 0, alt = -1, zeit = -1, da = false, raf = 0, vor = 0, bereit = false, gebaut = '', zAlt = 0, nah = 0, flug = 0, an = false, AN = 0.76, FLUG = 2.4, fertig = false, steht = 0, syAlt = -1;

  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sm(a, b, v) { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }
  function io(v) { v = cl(v); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function rnd(i) { var v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function neu(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  /* Helligkeit und Umriss des Porträts, klein und eingebettet: daraus werden die Buchstaben gesetzt. Gemacht mit src/work/portraet/machen.html */
  var karte = new Image(), karteDa = new Promise(function (ok) { karte.onload = karte.onerror = ok; }); karte.src = 'data:image/webp;base64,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';
  /* gleicher Ausschnitt wie object-fit: cover beim Foto */
  function gesicht(g, w, h) { if (!karte.naturalWidth) return; var v = 1121 / 1403, bw = Math.max(w, h * v), bh = bw / v; g.drawImage(karte, (w - bw) * LX, (h - bh) * LY, bw, bh); }

  /* alle Zeichen einmal vorgezeichnet, danach nur noch gestempelt. Zeilen: grün, hell, dunkles Grün */
  function stempel(px) {
    var w = Math.ceil(px * 0.62), h = Math.ceil(px * 1.1), c = neu(w * ZEICHEN.length, h * 3), g = c.getContext('2d'); g.font = '600 ' + px + 'px "Geist Mono", ui-monospace, monospace'; g.textBaseline = 'middle'; g.textAlign = 'center';
    ['#29ff69', '#c9ffd8', '#0b5a2a'].forEach(function (f, r) { g.fillStyle = f; ZEICHEN.split('').forEach(function (z, i) { g.fillText(z, (i + 0.5) * w, (r + 0.5) * h); }); }); return { c: c, w: w, h: h };
  }

  function bauen() {
    var r = st.getBoundingClientRect(), b = box.getBoundingClientRect(), hr = h2.getBoundingClientRect(), i, xx, yy; if (!r.width || !b.width) return false;
    W = r.width; H = r.height; d = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5.5e6 / (W * H))); gebaut = Math.round(W) + 'x' + Math.round(H);
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); B = { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height };

    /* Ziel: die Buchstabenform der Überschrift, in ein Raster zerlegt */
    var cs = getComputedStyle(h2), gr = parseFloat(cs.fontSize), m = neu(hr.width + 8, hr.height + 8), q = m.getContext('2d', { willReadFrequently: true }), T = []; q.font = cs.fontWeight + ' ' + gr + 'px ' + cs.fontFamily;
    [].forEach.call(h2.querySelectorAll('.kt__l'), function (l) { var lr = l.getBoundingClientRect(), t = q.measureText(l.textContent), a = t.fontBoundingBoxAscent || gr * 0.93, u = t.fontBoundingBoxDescent || gr * 0.22; q.fillText(l.textContent, lr.left - hr.left + (eng ? (lr.width - t.width) / 2 : 0), lr.top - hr.top + (lr.height - a - u) / 2 + a); });
    var px = q.getImageData(0, 0, m.width, m.height).data; fs = Math.max(4.6, gr * 0.044); var cw = fs * 0.643, ch = fs * 0.92;
    for (yy = 0; yy < m.height; yy += ch) for (xx = 0; xx < m.width; xx += cw) { i = (Math.min(m.height - 1, Math.round(yy + ch / 2)) * m.width + Math.min(m.width - 1, Math.round(xx + cw / 2))) * 4; if (px[i + 3] > 120) T.push([hr.left - r.left + xx + cw / 2, hr.top - r.top + yy + ch / 2]); }

    /* Start: das Porträt, dichter gesetzt als die Überschrift, damit man das Gesicht erkennt */
    var o = neu(b.width, b.height), f = o.getContext('2d', { willReadFrequently: true }), n = 0; gesicht(f, b.width, b.height); var D = f.getImageData(0, 0, o.width, o.height).data; for (i = 3; i < D.length; i += 4) if (D[i] > 120) n++;
    if (!T.length || !n) return false; gs = Math.sqrt(n / (T.length * DICHT) / 1.42); var A = [], zeile = 0, sp;
    for (yy = gs * 0.7; yy < o.height; yy += gs * 1.42, zeile++) for (xx = gs / 2, sp = 0; xx < o.width; xx += gs, sp++) { i = ((yy | 0) * o.width + (xx | 0)) * 4; if (D[i + 3] > 120) A.push([xx, yy, D[i] / 255, sp + zeile * 5]); }
    A.forEach(function (a, k) { a.s = a[0] + rnd(k) * b.width * 0.22; }); T.forEach(function (a, k) { a.s = a[0] + rnd(k + 9) * hr.width * 0.22; }); A.sort(function (a, c) { return a.s - c.s; }); T.sort(function (a, c) { return a.s - c.s; });
    P = []; var N = Math.max(A.length, T.length); for (i = 0; i < N; i++) { var a = A[Math.min(A.length - 1, Math.floor(i * A.length / N))], t = T[Math.min(T.length - 1, Math.floor(i * T.length / N))]; P.push({ x: a[0], y: a[1], v: a[2], s: ZEICHEN.indexOf(SATZ[a[3] % SATZ.length]), t: t[0], u: t[1], r: rnd(i * 3.7), q: rnd(i * 9.1), g: rnd(i * 5.3) > 0.5 ? 1 : 0 }); }

    /* blasse Plätze, an denen die Überschrift entsteht */
    at = stempel(Math.max(16, Math.min(40, Math.round(gs * 1.5 * d)))); var hh = fs * 1.144, ww = fs * 0.645, bx; blass = neu(cv.width, cv.height); bx = blass.getContext('2d'); bx.scale(d, d); bx.globalAlpha = 0.13;
    T.forEach(function (a, k) { bx.drawImage(at.c, (rnd(k * 5.3) > 0.5 ? 1 : 0) * at.w, 2 * at.h, at.w, at.h, a[0] - ww / 2, a[1] - hh / 2, ww, hh); });
    h2.classList.add('is-drawn'); bereit = true; alt = -1; return true;
  }

  function setz(q, X, Y, s, a, dunkel) { if (X < -20 || Y < -20 || X > W + 20 || Y > H + 20) return; var h = s * 1.1, w = s * 0.62; x.globalAlpha = a; x.drawImage(at.c, q * at.w, (dunkel ? 2 : a > 0.85 ? 1 : 0) * at.h, at.w, at.h, X - w / 2, Y - h / 2, w, h); }
  function malen(t) {
    var e = io(t / 0.5), z = Math.pow(39, 1 - e), ax = B.x + B.w * 0.47, ay = B.y + B.h * 0.37, mx = eng ? ax : W / 2, my = eng ? ay : H / 2, cx = mix(mx, ax, e), cy = mix(my, ay, e), s = gs * 1.5 * z, i, j, o;
    x.setTransform(d, 0, 0, d, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, W, H); x.imageSmoothingQuality = 'medium'; x.drawImage(blass, 0, 0, W, H); x.fillStyle = '#031008';
    if (t < 0.5) x.fillRect(cx + (B.x - ax) * z, cy + (B.y - ay) * z, B.w * z, B.h * z);
    else if (t < 0.9) for (j = 0; j < RY; j++) for (i = 0; i < RX; i++) { var a = 1 - sm(0, 0.1, t - 0.54 - (j + 0.5) / RY * 0.16 - rnd(i * 7 + j * 31) * 0.08); if (a > 0.01) { x.globalAlpha = a; x.fillRect(B.x + i * B.w / RX, B.y + j * B.h / RY, B.w / RX + 0.6, B.h / RY + 0.6); } }
    var gross = s > 40; if (gross) { x.fillStyle = '#29ff69'; x.font = '600 ' + s.toFixed(1) + 'px "Geist Mono", ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; }
    for (i = 0; i < P.length; i++) {
      o = P[i]; var k = cl((t - 0.53 - o.y / B.h * 0.15 - o.r * 0.05) / 0.24), X = cx + (B.x + o.x - ax) * z, Y = cy + (B.y + o.y - ay) * z;
      if (k <= 0) { if (X < -s || Y < -s || X > W + s || Y > H + s) continue; if (gross) { x.globalAlpha = 0.35 + 0.65 * o.v; x.fillText(ZEICHEN[o.s], X, Y); } else setz(o.s, X, Y, s, 0.14 + 0.86 * o.v, false); continue; }
      var e2 = io(k); setz(k > 0.5 ? o.g : o.s, mix(X, o.t, e2), mix(Y, o.u, e2) + Math.sin(k * Math.PI) * (o.q - 0.5) * 90, mix(s, fs * 1.04, e2), 0.92, k > 0.16);
    }
    x.globalAlpha = 1; innen.classList.toggle('is-zu', t < 0.42);       /* solange die Buchstaben davorliegen, ist darunter nichts anklickbar */
  }

  function ziel() { return cl(-sec.getBoundingClientRect().top / Math.max(1, sec.offsetHeight - window.innerHeight)); }
  /* Computer: Scrollen führt bis zum Porträt. Ist man dort, fliegen die Zeichen von selbst los, einmal pro Laden. Danach bleibt alles fertig stehen */
  function fahrt(dt) {
    if (flug > 0) { flug = Math.min(1, flug + dt / FLUG); p = AB_BILD + flug * (1 - AB_BILD); return; }
    var z = ziel(), sprung = Math.abs(z - zAlt) > 0.3; zAlt = z; an = z >= (an ? 0.6 : AN); var soll = an ? AB_BILD : z / AN * 0.46;
    if (sprung) nah = soll; nah += (soll - nah) * (1 - Math.exp(-dt * 9)); if (Math.abs(soll - nah) < 0.0006) nah = soll;
    if (an && nah > 0.488) { flug = 0.0001; nah = AB_BILD; } p = nah;
  }
  /* Fertig: der Scrollweg der Animation fällt weg, ohne dass sich im Bild etwas verschiebt */
  function kuerzen() {
    if (fertig) return; fertig = true; flug = 1; p = 1; var oben = -sec.getBoundingClientRect().top, weg = Math.max(0, sec.offsetHeight - st.offsetHeight), y = window.scrollY - Math.max(0, Math.min(oben, weg));
    sec.classList.add('is-fertig'); if (oben > 0 && window.LeinsleSprung) window.LeinsleSprung(y); else if (oben > 0) window.scrollTo(0, y); if (window.LeinsleKarte) window.LeinsleKarte(); if (alt !== 1) { alt = 1; malen(1); }
  }
  function takt(n) {
    raf = 0; if (!da || document.hidden) { vor = 0; return; } var dt = vor ? Math.min(0.05, (n - vor) / 1000) : 0.016; vor = n;
    if (bereit) {
      if (ruhig) p = 1; else if (eng) { if (zeit < 0) warten(); if (zeit >= 0) zeit += dt; p = cl(zeit / DAUER); } else fahrt(dt);
      if (p !== alt) { alt = p; malen(p); } if (eng && p >= 1 || ruhig || fertig) { vor = 0; return; }
      if (!eng) { var sy = window.scrollY; steht = sy === syAlt ? steht + dt : 0; syAlt = sy; if (flug >= 1 && steht > 0.25) { kuerzen(); vor = 0; return; } }                                  /* fertig: nichts läuft weiter */
    }
    raf = requestAnimationFrame(takt);
  }
  function los() { if (!raf && da) raf = requestAnimationFrame(takt); }
  function start(ab) { if (zeit < 0) { zeit = ab * DAUER; los(); } }
  /* vor dem ersten Blick: bauen, zeichnen und die Grafikkarte das Bild wirklich ausrechnen lassen, sonst hakt es beim Hineinscrollen */
  function vorab() { if (bereit || !bauen()) return; if (ruhig) p = 1; alt = p; malen(p); if (window.createImageBitmap) createImageBitmap(cv, 0, 0, 1, 1).then(function (b) { b.close(); }, function () {}); }
  function sicher() { if (!bereit && schrift) bauen(); if (bereit && !eng && !ruhig && !fertig) fahrt(0); }

  var schrift = false;
  (document.fonts && document.fonts.load ? Promise.all(['600 20px "Geist Mono"', '500 20px "Geist Mono"', '700 40px Geist', '400 20px Geist'].map(function (f) { return document.fonts.load(f); }).concat(karteDa)).catch(function () {}) : karteDa).then(function () {
    schrift = true; if (da) { sicher(); los(); } else if (window.LeinsleWarm) window.LeinsleWarm.push(function () { vorab(); });
    new IntersectionObserver(function (e, ob) { if (e[e.length - 1].isIntersecting) { ob.disconnect(); vorab(); } }, { rootMargin: '120% 0px' }).observe(sec);
    if (window.ResizeObserver) { var rt = 0; new ResizeObserver(function () { if (!bereit || !st.offsetWidth || Math.round(st.offsetWidth) + 'x' + Math.round(st.offsetHeight) === gebaut) return; clearTimeout(rt); rt = setTimeout(function () { if (bauen()) { if (!eng && !ruhig && !fertig) fahrt(0); malen(ruhig ? 1 : p); los(); } }, 140); }).observe(st); }
  });
  new IntersectionObserver(function (e) { var war = da; da = e[e.length - 1].isIntersecting; if (da && !war) { sicher(); los(); } else if (!da && war && !eng && !ruhig && flug > 0) kuerzen(); }).observe(sec);
  document.addEventListener('visibilitychange', los);

  /* Handy: Start, sobald das Porträt ganz zu sehen ist. Wer von unten kommt oder schnell vorbeiwischt, bekommt die Kontaktdaten sofort */
  function warten() { var r = box.getBoundingClientRect(); if (r.top < -r.height * 0.3) start(AB_BILD); else if (r.bottom < window.innerHeight || r.top < window.innerHeight * 0.3) start(0); }  /* Handy: Wer über Menü, „Anfragen“ oder Adresse kommt, überspringt die großen Buchstaben */
  function direkt() { if (eng) start(AB_BILD); }
  [].forEach.call(document.querySelectorAll('[data-to="kontakt"]'), function (a) { a.addEventListener('click', direkt); });
  if (location.hash === '#kontakt') direkt();
  /* Tastatur: nie hinter den Buchstaben landen */
  innen.addEventListener('focusin', function (e) { if (ruhig || !e.target.matches(':focus-visible')) return; if (eng) { zeit = DAUER; los(); } else if (!fertig && ziel() < AN && window.LeinsleHin) window.LeinsleHin(sec, true); });
})();
