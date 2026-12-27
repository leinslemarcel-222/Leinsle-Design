/* Einstieg in die Leistungen (27.12.): Der Satz steht groß in der Mitte, nur das Wort ALTE ist grob gepixelt.
   Beim Scrollen wird es scharf, während der Satz klein nach links wandert.
   Das Entstehen läuft nach Zeit, der Weg nach Scrollstand mit weichem Nachlauf. */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var sec = document.querySelector('.svc'), txt = sec.querySelector('.svc__txt'), auf = txt.querySelector('.svc__auf'), hh = txt.querySelector('.svc__h');
  var COL = '#f2fff5', OLD = [74, 232, 138], NEU = [242, 255, 245];
  var DUR = 1.5;
  var cv = document.createElement('canvas'), x = cv.getContext('2d');
  cv.className = 'ein'; cv.setAttribute('aria-hidden', 'true'); auf.appendChild(cv); txt.classList.add('ein-an');

  var W, H, VH, PAD, dpr, gl = [], lines = [], hs, hx, hy, fsB, cap, bigX, pix = null;
  var f = 0, m = 0, v = 0, last = 0, raf = 0, rest = false, bereit = false;

  function cl(a) { return a < 0 ? 0 : a > 1 ? 1 : a; }
  function seg(t, a, b) { return cl((t - a) / (b - a)); }
  function smooth(t) { t = cl(t); return t * t * t * (t * (t * 6 - 15) + 10); }
  function out(t) { t = cl(t); return 1 - Math.pow(1 - t, 4); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function hash(i) { var q = Math.sin(i * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); }

  /* ---------- Messen: Endlage jedes Buchstabens kommt aus der echten Überschrift ---------- */
  function measure() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    var a = auf.getBoundingClientRect(), cs = getComputedStyle(hh), fs = parseFloat(cs.fontSize), node = hh.firstChild, s = node.data;
    W = document.documentElement.clientWidth; VH = window.innerHeight; H = a.height; PAD = Math.round(VH * 0.2);
    cv.width = Math.round(W * dpr); cv.height = Math.round((H + PAD * 2) * dpr);
    cv.style.cssText = 'left:' + (-a.left) + 'px;top:' + (-PAD) + 'px;width:' + W + 'px;height:' + (H + PAD * 2) + 'px';
    x.font = '400 ' + fs + 'px Geist'; var asc = x.measureText('H').fontBoundingBoxAscent;
    var rg = document.createRange(); gl = []; lines = [];
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, lastTop = null;
    for (var i = 0; i < s.length; i++) {
      if (/\s/.test(s[i])) continue;
      rg.setStart(node, i); rg.setEnd(node, i + 1); var r = rg.getBoundingClientRect();
      if (lastTop === null || Math.abs(r.top - lastTop) > fs * 0.5) { lines.push([]); lastTop = r.top; }
      var g = { ch: s[i], i: i, x: r.left, w: r.width, b: r.top - a.top + asc, l: lines.length - 1 };
      gl.push(g); lines[g.l].push(g);
      x0 = Math.min(x0, r.left); x1 = Math.max(x1, r.right); y0 = Math.min(y0, g.b - fs * 0.72); y1 = Math.max(y1, g.b + fs * 0.2);
    }
    hs = Math.max(1, Math.min(W * (W < 1024 ? 0.92 : 0.74) / (x1 - x0), H * 0.5 / (y1 - y0), 3.2));
    hx = W / 2 - (x0 + x1) / 2 * hs; hy = H / 2 - (y0 + y1) / 2 * hs;
    fsB = fs * hs; cap = fsB * 0.71;
    gl.forEach(function (g) { g.X = g.x * hs + hx; g.B = g.b * hs + hy; g.W = g.w * hs; sprite(g); });
    bigX = x0 * hs + hx - fsB * 0.2;
    pixels();
  }
  function sprite(g) {
    var c = document.createElement('canvas'), p = fsB * 0.15; c.width = Math.ceil((g.W + p * 2) * dpr); c.height = Math.ceil(fsB * 1.25 * dpr);
    var q = c.getContext('2d'); q.scale(dpr, dpr); q.font = '400 ' + fsB + 'px Geist'; q.fillStyle = COL; q.fillText(g.ch, p, fsB * 0.95);
    g.c = c; g.p = p;
  }
  /* „alte,“ in drei Auflösungen: 10, 20 und 40 Pixel je Versalhöhe */
  function pixels() {
    var s = hh.firstChild.data, a = s.indexOf('alte,'); pix = null; if (a < 0) return;
    var w = gl.filter(function (g) { return g.i >= a && g.i < a + 5; }); if (w.some(function (g) { return g.l !== w[0].l; })) return;
    var L = w[0].X - fsB * 0.02, wd = w[4].X + w[4].W - L, top = w[0].B - cap * 1.125, ht = cap * 1.5, lev = [];
    [10, 20, 40].forEach(function (n) {
      var u = cap / n, cols = Math.ceil(wd / u) + 1, rows = Math.ceil(ht / u), S = 6, c = document.createElement('canvas'); c.width = cols * S; c.height = rows * S;
      var q = c.getContext('2d', { willReadFrequently: true }); q.scale(S / u, S / u); q.font = '400 ' + fsB + 'px Geist';
      w.forEach(function (g) { q.fillText(g.ch, g.X - L, g.B - top); });
      var d = q.getImageData(0, 0, c.width, c.height).data, on = new Uint8Array(cols * rows);
      for (var r = 0; r < rows; r++) for (var k = 0; k < cols; k++) { var t = 0; for (var yy = 0; yy < S; yy++) for (var xx = 0; xx < S; xx++) t += d[((r * S + yy) * c.width + k * S + xx) * 4 + 3]; on[r * cols + k] = t / 255 / S / S > (n === 10 ? 0.46 : 0.5) ? 1 : 0; }
      lev.push({ u: u, cols: cols, rows: rows, on: on });
    });
    w.forEach(function (g) { g.alt = true; }); pix = { L: L, top: top, lev: lev, g: w };
  }

  /* Lage eines Punktes der großen Fassung bei Fortschritt k (0 groß in der Mitte, 1 klein links): ein gleichmäßiger Zoom */
  function scaleAt(k) { return Math.pow(hs, -k); }             /* 1 -> 1/hs */
  function mapX(X, s) { var a = hs > 1.001 ? (s - 1 / hs) / (1 - 1 / hs) : 0; return mix((X - hx) / hs, X, a); }
  function mapY(Y, s) { var a = hs > 1.001 ? (s - 1 / hs) / (1 - 1 / hs) : 0; return mix((Y - hy) / hs, Y, a); }

  function glyph(g, px, by, rot, s, al) {
    if (al <= 0.003) return;
    var c = Math.cos(rot) * s, n = Math.sin(rot) * s; x.globalAlpha = al;
    x.setTransform(c * dpr, n * dpr, -n * dpr, c * dpr, px * dpr, (by + PAD) * dpr);
    x.drawImage(g.c, -g.W / 2 - g.p, -fsB * 0.95, g.c.width / dpr, g.c.height / dpr);
  }

  /* Weg nach links: Jeder Buchstabe hat seine eigene Größe, die Abstände richten sich nach den Nachbarn und reißen nie auf */
  function reihe(st, dl) {
    var sp = 1 - st - dl;
    lines.forEach(function (l) {
      var px = 0, pg = null;
      l.forEach(function (g) {
        var o = (g.X + g.W / 2 - bigX) / (W * 0.8); g.k = smooth(seg(m, o * st + g.l * dl, sp + o * st + g.l * dl)); g.s = scaleAt(g.k);
        var c = g.X + g.W / 2; px = pg ? px + (c - (pg.X + pg.W / 2)) * (g.s + pg.s) / 2 : mapX(c, g.s); g.px = px; pg = g;
      });
    });
  }

  function draw() {
    var fein = seg(m, 0.04, 0.72), klar = smooth(seg(fein, 0.8, 1)); reihe(0.16, 0.06);
    gl.forEach(function (g, n) {
      var o = (g.X - bigX) / (W * 0.8), sc = g.s, e = out(seg(f, o * 0.35 + g.l * 0.14, 0.5 + o * 0.35 + g.l * 0.14));
      if (g.alt && klar <= 0) return;
      glyph(g, g.px, mapY(g.B + (1 - e) * fsB * 0.42, sc), 0, sc, e * (g.alt ? klar : 1));
    });
    if (!pix || klar >= 1) return;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    var mg = pix.g[2], sc2 = mg.s, mc = mg.X + mg.W / 2, A = pix.lev[0], col = NEU.map(function (q, i) { return Math.round(mix(OLD[i], q, smooth(seg(fein, 0.45, 1)))); });
    x.fillStyle = 'rgb(' + col.join(',') + ')';
    function cell(l, c, r, id) {
      var L = pix.lev[l]; if (c >= L.cols || r >= L.rows) return;
      /* Jeder Bildpunkt teilt sich zu seinem eigenen Zeitpunkt in vier kleinere */
      if (l < 2 && fein > 0.08 + l * 0.34 + hash(id) * 0.3) { for (var q = 0; q < 4; q++) cell(l + 1, c * 2 + (q & 1), r * 2 + (q >> 1), id * 4 + q + 1); return; }
      if (!L.on[r * L.cols + c]) return;
      var an = l === 0 ? out(seg(f, 0.3 + hash(id + 7) * 0.4, 0.55 + hash(id + 7) * 0.4)) : 1; if (an <= 0) return;
      var u = L.u * sc2, luft = l === 0 ? mix(0.1, 0.02, seg(fein, 0, 0.2)) : 0, h = u * an * (1 - luft) + (l ? 0.3 : 0);
      x.globalAlpha = (1 - klar) * an; x.fillRect(mg.px + (pix.L + (c + 0.5) * L.u - mc) * sc2 - h / 2, mapY(pix.top + (r + 0.5) * L.u, sc2) - h / 2 + PAD, h, h);
    }
    for (var r = 0; r < A.rows; r++) for (var c = 0; c < A.cols; c++) cell(0, c, r, r * A.cols + c + 1);
  }

  /* ---------- Ablauf ---------- */
  function ziel() { var r = txt.getBoundingClientRect(); return { top: r.top, p: cl((-r.top / Math.max(1, r.height - VH) - 0.14) / 0.64) }; }
  function leer() { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, cv.width, cv.height); }
  function fertig(r) { if (r !== rest) { rest = r; txt.classList.toggle('ein-fertig', r); } }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    var z = ziel(), dt = Math.min(0.04, (now - (last || now)) / 1000); last = now;
    f = cl(f + (z.top < VH * 0.15 ? 1 : -1.7) * dt / DUR);
    /* Nachlauf wie eine Feder ohne Überschwingen: startet und bremst weich, auch bei harten Mausrad-Schritten */
    var w = 11, a = w * w * (z.p - m) - 2 * w * v; v += a * dt; m += v * dt; if (Math.abs(z.p - m) < 0.0004 && Math.abs(v) < 0.002) { m = z.p; v = 0; }
    var r = m >= 0.9995 && f >= 1; if (r && rest) return;
    leer(); fertig(r); if (r || f <= 0) return;
    x.imageSmoothingQuality = 'high'; draw();
  }
  /* Läuft nur, solange der Abschnitt in der Nähe ist */
  function schalten(an) {
    if (an && !raf && bereit) { last = 0; raf = requestAnimationFrame(tick); return; }
    if (an) return;
    cancelAnimationFrame(raf); raf = 0; var unten = ziel().top < 0; f = m = unten ? 1 : 0; v = 0; leer(); fertig(unten);
  }
  document.fonts.load('400 40px Geist').then(function () {
    measure(); bereit = true; window.addEventListener('resize', measure);
    new IntersectionObserver(function (en) { schalten(en[en.length - 1].isIntersecting); }, { rootMargin: '10% 0px' }).observe(txt);
  });
})();