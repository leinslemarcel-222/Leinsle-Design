/* =====================================================================
   Leinsle Design · Handy und Tablet hochkant (bis 1023 px), 27.12.2026
   Eigene, leichte Fassung: keine 3D-Bibliothek, kein eigenes Scrollen.
   Es scrollt immer der Browser selbst. Die Szenen sind vorgerechnete Bilder
   (handy-bilder.ps1), bewegt wird nur, was gerade zu sehen ist.
   ===================================================================== */
(function () {
  'use strict';
  var M = {"hammer":{"L":280.8,"dreh":[-480,78.4],"b":[[0.12,-36.253,2,2,296,227,-329.8,152.5,296,226.5],[0.25,-7.553,302,2,328,140,-307.3,25,328,139.5],[0.4,7.89,634,2,416,210,-316.8,-100.5,319.5,161.5],[0.62,12,1054,2,535,312,-321.3,-134,314.5,183],[0.7,12.75,2,318,467,276,-323.3,-136.5,311,183.5],[0.78,14.25,473,318,450,276,-326.3,-140.5,299.5,183.5],[0.86,15,927,318,440,281,-327.8,-141.5,293,187],[0.89,14.662,1371,318,354,223,-326.8,-140,294.5,185.5],[0.915,13.866,2,603,328,199,-324.3,-136.5,297.5,180.5],[0.94,12.6,334,603,335,196,-321.8,-133,304,178],[0.96,11.25,673,603,342,194,-318.8,-128.5,310.5,175.5],[0.98,9.6,1019,603,350,189,-314.8,-122,317.5,171.5],[1,7.65,1373,603,357,183,-310.8,-112.5,324,165.5],[1.02,5.4,2,806,360,176,-306.3,-100.5,327,159.5],[1.04,2.85,366,806,359,165,-301.3,-84.5,325.5,149.5],[1.0599,0.015,729,806,485,204,-296.8,-64.5,323,135.5],[1.0601,0,1218,806,465,150,-293.3,-48.5,310,99.5],[1.08,0,2,1014,462,148,-291.8,-48,308,98.5],[1.11,0,468,1014,429,138,-290.3,-48,306,98.5],[1.145,0,901,1014,428,138,-289.8,-47.5,305.5,98],[1.18,-0.368,1333,1014,337,107,-289.8,-44.5,306,96.5],[1.22,-3.625,1674,1014,341,89,-288.8,-17.5,310,80.5],[1.26,-13.068,2,1166,346,65,-291.3,64,314.5,59],[1.3,-31.804,352,1166,313,175,-316.3,138,284.5,158.5],[1.35,-50.633,669,1166,157,230,-333.8,212.5,156.5,229.5],[1.4,-57.217,830,1166,89,191,-333.8,285,89,191]]},"figuren":{"c":64,"r":31,"n":13},"pc":{"w":880,"h":788,"ecken":[[0.32546634672343605,0.1060420327514958],[0.6962725831157509,0.13329854749330375],[0.6930311861942211,0.47183721991358163],[0.33501560161419663,0.42462313708956856]]},"kasse":{"w":940,"h":598,"anzeige":[[0.2088873460964113,0.17903543852564288],[0.7911126539035886,0.17903543852564288],[0.7916544053774017,0.29168032756553847],[0.20834559462259827,0.29168032756553847]],"schlitz":[[0.26664582080604254,0.02338282780082514],[0.7333541791939574,0.02338282780082514]]}};
  var root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || document).querySelectorAll(s)); }
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function weich(a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function neu(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function bild(src) { var i = new Image(); i.decoding = 'async'; i.src = src; return (i.decode ? i.decode() : new Promise(function (ok, no) { i.onload = ok; i.onerror = no; })).then(function () { return i; }); }
  var ORT = '/assets/';

  /* Breite springt über die Grenze (Tablet gedreht): die passende Fassung laden */
  var grenze = matchMedia('(max-width:1023px)');
  if (grenze.addEventListener) grenze.addEventListener('change', function () { try { sessionStorage.setItem('ohne-intro', '1'); } catch (e) {} location.reload(); });

  /* ---------- Ein gemeinsamer Takt: zeichnet nur sichtbare Flächen, höchstens rund 30 Bilder pro Sekunde ---------- */
  var laeufer = [], raf = 0, wartet = root.classList.contains('intro-run');
  function takt(now) {
    raf = 0; var weiter = false;
    laeufer.forEach(function (l) { if (!l.da || l.ruhe) return; weiter = true; if (now - l.zuletzt < 30) return; var d = Math.min(0.1, (now - (l.zuletzt || now)) / 1000); l.zuletzt = now; l.zeit += d; if (l.f(l.zeit, d) === false) l.ruhe = true; });
    if (weiter && !document.hidden) raf = requestAnimationFrame(takt);
  }
  function los() { if (!raf && !wartet && !document.hidden) raf = requestAnimationFrame(takt); }
  function laufe(el, f) {
    var l = { f: f, da: false, ruhe: false, zeit: 0, zuletzt: 0 }; if (reduce) { f(99, 0); return l; }
    laeufer.push(l); new IntersectionObserver(function (e) { l.da = e[e.length - 1].isIntersecting; l.zuletzt = 0; if (l.da) los(); }, { rootMargin: '40px 0px' }).observe(el); return l;
  }
  document.addEventListener('visibilitychange', los);
  function einmal(el, f, rand, teil) { var o = new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) { o.disconnect(); f(); } }, { rootMargin: rand || '0px', threshold: teil || 0 }); o.observe(el); }

  /* Rechteck auf vier Punkte legen (Bildschirm des Rechners, Anzeige der Kasse) */
  function legen(el, w, h, p) {
    var x0 = p[0][0], y0 = p[0][1], x1 = p[1][0], y1 = p[1][1], x2 = p[2][0], y2 = p[2][1], x3 = p[3][0], y3 = p[3][1];
    var a1 = x1 - x2, a2 = x3 - x2, a3 = x0 - x1 + x2 - x3, b1 = y1 - y2, b2 = y3 - y2, b3 = y0 - y1 + y2 - y3, n = a1 * b2 - a2 * b1, g = (a3 * b2 - a2 * b3) / n, k = (a1 * b3 - a3 * b1) / n;
    el.style.transform = 'matrix3d(' + [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map(function (v) { return +v.toFixed(8); }).join(',') + ')';
  }
  function passen(el, box, w, h, ecken) { var alt = 0; function f() { var W = box.clientWidth, H = box.clientHeight; if (!W || W === alt) return; alt = W; legen(el, w, h, ecken.map(function (e) { return [e[0] * W, e[1] * H]; })); } f(); if (window.ResizeObserver) new ResizeObserver(f).observe(box); else addEventListener('resize', f); }

  /* Leuchtende Null und Eins, einmal gezeichnet, danach nur gestempelt. Zeile 0: grün, Zeile 1: heller Kern */
  function stempel(fs, w, h) {
    var p = Math.ceil(fs * 0.4), c = neu((w + 2 * p) * 2, (h + 2 * p) * 2), x = c.getContext('2d'), gw = c.width / 2, gh = c.height / 2;
    x.font = '500 ' + fs + 'px "Geist Mono", ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    ['0', '1'].forEach(function (z, i) { var a = i * gw + gw / 2, b = gh / 2 + fs * 0.05; x.shadowColor = 'rgba(0,255,90,.9)'; x.shadowBlur = p * 0.9; x.fillStyle = '#29ff69'; x.fillText(z, a, b); x.fillText(z, a, b + gh); x.fillText(z, a, b + gh); x.shadowBlur = 0; x.fillStyle = '#d2ffe0'; x.fillText(z, a, b + gh); });
    return { c: c, w: gw, h: gh, p: p };
  }
  var schrift = document.fonts && document.fonts.load ? Promise.all(['500 20px "Geist Mono"', '600 20px "Geist Mono"', '700 40px Geist', '400 40px Geist'].map(function (f) { return document.fonts.load(f); })).catch(function () {}) : Promise.resolve();

  /* ---------- Menü und Sprungziele ---------- */
  (function () {
    var dock = $('.dock'), tog = $('.dock__tog'), list = $('.dock__list'), lauf = null;
    function zu() { return tog.getAttribute('aria-expanded') !== 'true'; }
    function menue(auf) {
      if (auf !== zu()) return; tog.setAttribute('aria-expanded', auf); if (lauf) lauf.cancel(); list.hidden = false;
      if (reduce || !list.animate) { list.hidden = !auf; return; }
      var h = list.offsetHeight, a = { height: '0px', opacity: 0 }, b = { height: h + 'px', opacity: 1 }; list.style.overflow = 'hidden';
      lauf = list.animate(auf ? [a, b] : [b, a], { duration: auf ? 340 : 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
      lauf.onfinish = function () { list.style.overflow = ''; if (!auf) list.hidden = true; lauf = null; };
    }
    $('.dock__bar').addEventListener('click', function (e) { if (!e.target.closest('a')) menue(zu()); });
    document.addEventListener('click', function (e) { if (!dock.contains(e.target)) menue(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !zu()) { menue(false); tog.focus(); } });
    function ziel(n) { return $(n === 'arbeit' ? '#arbeit-liste' : '#' + n); }
    function hin(y, sofort) { window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: sofort || reduce ? 'auto' : 'smooth' }); }
    function geh(n, sofort) { var z = ziel(n); if (z) hin(z.getBoundingClientRect().top + window.scrollY + (n === 'leistungen' ? 1 : -14), sofort); }
    $$('[data-to]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); menue(false); geh(a.dataset.to); }); });
    $$('[data-home]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); menue(false); hin(0); }); });
    var h = decodeURIComponent(location.hash.slice(1)); if (h && h !== 'start' && /^[a-z]+$/.test(h)) { geh(h, true); addEventListener('load', function () { setTimeout(function () { geh(h, true); }, 60); }); }
    addEventListener('hashchange', function () { geh(location.hash.slice(1), true); });
  })();

  /* ---------- Sanftes Erscheinen: nur Deckkraft und Lage, beides macht die Grafikkarte ---------- */
  if (!reduce) $$('.svc__auf > *, .lt__i > h3, .lt__i > p, .lt__g > p, .lt__g > .btn, .ap__t > *, .pr__i, .kt__mail, .kt__tel, .kt__keyw').forEach(function (e) {
    if (e.getBoundingClientRect().top < innerHeight) return;
    e.classList.add('auf'); einmal(e, function () { e.classList.add('da'); }, '0px 0px -9% 0px');
  });

  /* ---------- Start: Bildschirm des Rechners ---------- */
  schrift.then(function () {
    var box = $('.hp'), cv = $('.hp__s'), x = cv.getContext('2d'), C = 18, cw = 320 / C, ch = 21.8, st = stempel(23, cw, ch), R = Math.ceil(240 / ch) + 1;
    passen(cv, box, 320, 240, M.pc.ecken);
    laufe(box, function (t) {
      x.clearRect(0, 0, 320, 240); var strahl = ((t * 0.22) % 1.3 - 0.15) * 240;
      for (var c = 0; c < C; c++) {
        var o = t * (3 + hash(c * 5.3) * 11), roll = o % ch, b = Math.floor(o / ch);
        for (var r = -1; r < R; r++) {
          var id = ((r - b) % 97 + 97) % 97 * 31 + c, y = r * ch + roll, a = (0.32 + 0.5 * hash(id * 7.7)) * (0.75 + 0.25 * Math.sin(t * 1.3 + c * 0.7 + y * 0.018)) + Math.max(0, 1 - Math.abs(y + ch / 2 - strahl) / 30) * 0.6;
          var dx = (c + 0.5) * cw - 160, dy = y + ch / 2 - 120; a *= 1 - 0.55 * cl((Math.sqrt(dx * dx + dy * dy) - 85) / 125);
          x.globalAlpha = Math.min(1, a); x.drawImage(st.c, (hash(id + Math.floor(t * (0.4 + hash(id * 3.1) * 2.2))) > 0.5 ? 1 : 0) * st.w, a > 0.8 ? st.h : 0, st.w, st.h, c * cw - st.p, y - st.p, st.w, st.h);
        }
      }
    });
    cv.classList.add('da');
  });

  /* ---------- Leistungen: Werkzeuge aus Nullen und Einsen. Helligkeiten liegen fertig im Bild, 13 Haltungen je Figur ---------- */
  (function () {
    var sec = $('.svc'), orte = [], F = M.figuren, C = F.c, R = F.r, N = F.n, TEMPO = [0.45, 0.5, 0.45, 0.4, 0.42, 0.45];
    var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (b) { return 0.06 + b / 15 * 0.84; });
    $$('.lt__i', sec).forEach(function (li) { var d = document.createElement('div'); d.className = 'fg'; d.setAttribute('aria-hidden', 'true'); li.insertBefore(d, li.firstChild); orte.push(d); });
    [$('.lt__g .svc__sq'), $('.ap .svc__sq')].forEach(function (d) { d.classList.add('fg'); orte.push(d); });
    function bauen(px) {
      orte.forEach(function (d, i) {
        var dpr = Math.min(devicePixelRatio || 1, 2), S = d.clientWidth, cv = neu(S * dpr, S * dpr), x = cv.getContext('2d'), cw = cv.width / C, ch = cv.height / R, st = stempel(cw / 0.62 * 1.04, cw, ch), n = C * R, saat = new Float32Array(n), rate = new Float32Array(n), an = 0;
        for (var k = 0; k < n; k++) { saat[k] = hash(k + i * 991); rate[k] = 0.1 + hash(k * 3.1) * 0.5; }
        d.appendChild(cv);
        laufe(d, function (t, dt) {
          if (reduce) an = 1; else if (an < 1) { if (an > 0 || d.getBoundingClientRect().top < innerHeight * 0.8) an = Math.min(1, an + dt / 1.1); if (!an) return; }
          var p = (Math.sin(t * TEMPO[i]) * 0.5 + 0.5) * (N - 1), a = Math.min(N - 2, Math.floor(p)), f = p - a, p1 = an * 1.25;
          x.clearRect(0, 0, cv.width, cv.height);
          for (var y = 0, k = 0; y < R; y++) for (var z = (i * R + y) * C * N + a * C, c = 0; c < C; c++, k++) {
            var v = (px[z + c] * (1 - f) + px[z + C + c] * f) / 255; if (v < 0.03) continue;
            var b = BAYER[(y & 3) * 4 + (c & 3)], w = weich(b - 0.045, b + 0.045, v); if (w < 0.02) continue;
            var s = saat[k] * 0.55 + y / R * 0.45, neuDa = p1 - s; if (neuDa <= 0) continue; var hell = v > 0.6 || an < 1 && neuDa < 0.16;
            x.globalAlpha = (an < 1 && neuDa < 0.16 ? 0.9 : 0.34 + 0.6 * v) * w;
            x.drawImage(st.c, (hash(k + Math.floor(t * rate[k] + saat[k] * 10)) > 0.5 ? 1 : 0) * st.w, hell ? st.h : 0, st.w, st.h, c * cw - st.p, y * ch - st.p, st.w, st.h);
          }
        });
      });
    }
    einmal(sec, function () {
      Promise.all([bild(ORT + 'h-figuren.png'), schrift]).then(function (e) {
        var c = neu(C * N, R * 6), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(e[0], 0, 0); var d = x.getImageData(0, 0, c.width, c.height).data, px = new Uint8Array(d.length / 4); for (var i = 0; i < px.length; i++) px[i] = d[i * 4]; bauen(px);
      }).catch(function () {});
    }, '100% 0px');
  })();

  /* ---------- Anzeigen mit grünen Ziffern (Kasse, Referenzen) ---------- */
  function anzeige(cv, N) {
    var x = cv.getContext('2d'), W = cv.width, H = cv.height, alt = null;
    return function (s) {
      if (s === alt) return; alt = s; while (s.length < N) s = ' ' + s;
      x.shadowBlur = 0; x.fillStyle = '#031008'; x.fillRect(0, 0, W, H); x.font = '500 ' + H * 0.72 + 'px "Geist Mono", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (var i = 0; i < N; i++) { var a = W * 0.025 + (i + 0.5) * W * 0.95 / N; x.shadowBlur = 0; x.fillStyle = 'rgba(61,255,122,.07)'; x.fillText('8', a, H * 0.54); if (s[i] !== ' ') { x.fillStyle = '#4dff86'; x.shadowColor = 'rgba(0,255,90,.9)'; x.shadowBlur = H * 0.13; x.fillText(s[i], a, H * 0.54); } }
    };
  }
  function wuerfel(n, t) { var s = ''; for (var i = 0; i < n; i++) s += hash(i * 3.3 + Math.floor(t * 14)) > 0.5 ? '1' : '0'; return s; }

  /* ---------- Preise: Die Kasse druckt einmal, während man vorbeischaut. Das Scrollen bleibt frei ---------- */
  schrift.then(function () {
    var k = $('.hk'), bon = $('.hk__p img'), cv = $('.hk__a'), zeig = anzeige(cv, 15), T1 = 0.3, DAUER = 2.5;
    passen(cv, k, 680, 84, M.kasse.anzeige.map(function (e) { return [e[0], (714 + e[1] * 598) / 1312]; })); zeig(reduce ? 'AB 200 €' : ''); k.classList.add('bereit');
    if (reduce || !bon.animate) { k.classList.add('fertig'); return; }
    einmal(k, function () {
      (bon.decode ? bon.decode().catch(function () {}) : Promise.resolve()).then(function () {
        var n = 26, kf = []; for (var i = 0; i <= n; i++) kf.push({ transform: 'translate3d(0,' + (100 - 100 * i / n) + '%,0)', easing: 'cubic-bezier(.35,0,.3,1)' });
        bon.animate(kf, { duration: DAUER * 1000, delay: T1 * 1000, fill: 'backwards' }); k.classList.add('fertig');
        laufe(k, function (t) { if (t > T1 + DAUER) { zeig('AB 200 €'); return false; } zeig(wuerfel(15, t)); });
      });
    }, '0px', 0.6);
  });

  /* ---------- Referenzen: grüne Anzeige als Überschrift, jede Ansicht wird vom Code zum Bild ---------- */
  (function () {
    var h = $('.wk__k'), cv = neu(720, 88), WORT = 'REFERENZEN', N = 14; cv.setAttribute('aria-hidden', 'true'); h.classList.add('led'); h.appendChild(cv);
    schrift.then(function () {
      var zeig = anzeige(cv, N), an = 0; zeig(reduce ? '  REFERENZEN  ' : wuerfel(N, 0)); if (reduce) return;
      einmal(h, function () { laufe(h, function (t, d) { an += d; var f = cl((an - 0.3) / 0.9), s = ''; for (var i = 0; i < N; i++) s += f >= 1 || hash(i * 2.3) < f * 1.1 - 0.1 ? (i > 1 && i < 12 ? WORT[i - 2] : ' ') : hash(i * 3.3 + Math.floor(t * 14)) > 0.5 ? '1' : '0'; zeig(s); return f < 1; }); }, '0px 0px -20% 0px');
    });
    $$('.wk__m').forEach(function (m) {
      var img = $('img', m), src = $('source', m).getAttribute('srcset'), code = document.createElement('img'), alt = $('canvas', m); alt.remove(); if (reduce) return;
      code.className = 'wk__o'; code.alt = ''; code.setAttribute('aria-hidden', 'true'); code.loading = 'lazy'; code.decoding = 'async'; code.width = 640; code.height = 360; code.src = src.replace('.webp', '-code.webp'); m.appendChild(code);
      einmal(m, function () { (img.decode ? img.decode().catch(function () {}) : Promise.resolve()).then(function () { setTimeout(function () { m.classList.add('da'); }, 260); }); }, '0px 0px -12% 0px', 0.55);
    });
  })();

  /* ---------- Kontakt: „Schreiben Sie mir.“ aus grünen Nullen und Einsen ---------- */
  schrift.then(function () {
    var h = $('.kt__h'), cv = document.createElement('canvas'), x = cv.getContext('2d'), z = [], W = 0, H = 0, fs = 8, an = reduce ? 1 : 0; cv.setAttribute('aria-hidden', 'true'); h.appendChild(cv);
    function bauen() {
      var r = h.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = Math.ceil(r.width); H = Math.ceil(r.height); cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      var cs = getComputedStyle(h), g = parseFloat(cs.fontSize), m = neu(W, H), q = m.getContext('2d', { willReadFrequently: true }); q.font = cs.fontWeight + ' ' + g + 'px ' + cs.fontFamily;
      $$('.kt__l', h).forEach(function (l) { var b = l.getBoundingClientRect(), t = q.measureText(l.textContent), a = t.fontBoundingBoxAscent || g * 0.93, u = t.fontBoundingBoxDescent || g * 0.22; q.fillText(l.textContent, b.left - r.left, b.top - r.top + (b.height - (a + u)) / 2 + a); });
      var px = q.getImageData(0, 0, W, H).data; fs = Math.max(4.6, g * 0.041); var cw = fs * 0.643, ch = fs * 0.905, n = 0; z = [];
      for (var y = 0; y < H; y += ch) for (var a = 0; a < W; a += cw) { var sx = Math.round(a + cw * 0.46), sy = Math.round(y + ch * 0.53); if (sx >= W || sy >= H || px[(sy * W + sx) * 4 + 3] <= 120) continue; n++; z.push([a, y, hash(n) < 0.5 ? '0' : '1', hash(n * 1.7) < 0.08 ? '#16a34a' : hash(n * 2.9) < 0.35 ? '#0f6b33' : '#0b5a2a', a / W * 0.6 + hash(n * 4.1) * 0.4]); }
      x.setTransform(d, 0, 0, d, 0, 0); x.font = '600 ' + fs + 'px "Geist Mono", ui-monospace, monospace'; x.textBaseline = 'top'; h.classList.add('is-drawn'); malen(-1);
    }
    /* nur die neuen Zeichen dazuschreiben, nichts doppelt zeichnen */
    function malen(ab) { if (ab < 0) x.clearRect(0, 0, W, H); for (var i = 0; i < z.length; i++) if (z[i][4] <= an && z[i][4] > ab) { x.fillStyle = z[i][3]; x.fillText(z[i][2], z[i][0], z[i][1]); } }
    bauen(); if (!reduce) einmal(h, function () { laufe(h, function (t, d) { var ab = an; an = Math.min(1, an + d / 1.2); malen(ab || -1); return an < 1; }); }, '0px 0px -12% 0px', 0.3);
    var b = innerWidth, rt = 0; addEventListener('resize', function () { if (innerWidth === b) return; b = innerWidth; clearTimeout(rt); rt = setTimeout(bauen, 200); });
    var key = $('.kt__key'); key.addEventListener('keydown', function (e) { if (e.key === 'Enter') { key.classList.add('is-down'); setTimeout(function () { key.classList.remove('is-down'); }, 140); } });
  });

  /* ---------- Für die Geeks: erst hier kommt die 3D-Bibliothek dazu ---------- */
  (function () {
    var b = $('.gk-open'), D = ['three.min.js', 'geeks3d.js', 'geeks.js'], da = false, laedt = null;
    function skript(f) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = ORT + f; s.onload = ok; s.onerror = no; document.body.appendChild(s); }); }
    function holen() { return laedt || (laedt = D.reduce(function (p, f) { return p.then(function () { return skript(f); }); }, Promise.resolve()).then(function () { da = true; }, function () { laedt = null; throw 0; })); }
    function klick(e) { if (da) return; e.stopImmediatePropagation(); b.classList.add('laedt'); holen().then(function () { b.removeEventListener('click', klick, true); b.classList.remove('laedt'); b.click(); }, function () { b.classList.remove('laedt'); }); }
    b.addEventListener('click', klick, true);
    /* in der Nähe schon vorladen, aber noch nichts ausführen */
    einmal($('.lt__g'), function () { D.forEach(function (f) { var l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = ORT + f; document.head.appendChild(l); }); }, '0px');
  })();

  /* ---------- Intro: Der Hammer zerschlägt die alte Seite. Gleicher Ablauf und gleiche Physik wie am Computer,
     aber auf einer flachen Zeichenfläche mit vorgerechneten Hammerbildern ---------- */
  (function () {
    var ov = $('#intro'), wrap = $('.wrap'), R = window.Retro, fertig = false, gezeigt = false;
    function zeigen() { if (gezeigt) return; gezeigt = true; ov.classList.add('is-leaving'); root.classList.remove('intro-veil'); wartet = false; los(); dispatchEvent(new Event('intro:reveal')); }
    function ende() { if (fertig) return; fertig = true; cancelAnimationFrame(lauf); if (R) R.stop(); zeigen(); ov.remove(); root.classList.remove('intro-run', 'intro-hold'); wrap.inert = false; dispatchEvent(new Event('intro:done')); }
    function weg(ms) { if (fertig || aus) return; aus = true; cancelAnimationFrame(lauf); zeigen(); ov.style.transition = 'opacity ' + ms + 'ms ease'; ov.style.opacity = '0'; setTimeout(ende, ms + 20); }
    var lauf = 0, aus = false; if (!R || !root.classList.contains('intro-run')) { ende(); return; }
    wrap.inert = true; $('.intro__skip').addEventListener('click', function () { weg(260); }); ov.addEventListener('touchmove', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
    if (reduce) { setTimeout(function () { weg(420); }, 500); return; }

    var T_LIFT = 0.62, T_AIM = 0.86, T_HIT = 1.06, U_TITEL = 0.78, U_ENDE = 1.45, DT = 0.004, TAU = [0], G = 9.81;
    function rate(u) { var x = cl((u - 0.05) / 1.15); return 0.09 + 0.91 * x * x * (3 - 2 * x); }
    for (var i = 1; i <= 900; i++) TAU[i] = TAU[i - 1] + DT * 0.5 * (rate((i - 1) * DT) + rate(i * DT));
    function phys(u) { var f = u / DT, k = Math.min(899, Math.floor(f)); return TAU[k] + (TAU[k + 1] - TAU[k]) * (f - k); }
    function rnd(s) { var x = Math.sin(s * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
    var W, H, d, P, k, PXM, cv, x, muster, S = [], risse = [], staub = [], weit = 1, HB = M.hammer, OM = 2 * Math.sqrt(625) / 0.2, bilder = null, t = 0, vorher = 0, bruch = false;

    function heben(p) {                                       /* Winkel des Unterarms in der Bildebene */
      if (p < T_LIFT) return mix(-80, 12, 1 - Math.pow(1 - p / T_LIFT, 3));
      if (p < T_AIM) return mix(12, 15, (1 - Math.cos(Math.PI * (p - T_LIFT) / (T_AIM - T_LIFT))) / 2);
      if (p < T_HIT) { var s = (p - T_AIM) / 0.2; return 15 * (1 - s * s); }
      var q = cl((p - T_HIT - 0.085) / 0.3); return -58 * (q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2);
    }
    function flaeche(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); }
    function schneiden(p) {
      [[0, 0, 1], [0, W, -1], [1, 0, 1], [1, H, -1]].forEach(function (e) { var ein = p; p = []; for (var i = 0; i < ein.length; i++) { var c = ein[i], v = ein[(i + ein.length - 1) % ein.length], ci = (c[e[0]] - e[1]) * e[2] >= 0, vi = (v[e[0]] - e[1]) * e[2] >= 0; if (ci !== vi) { var q = (e[1] - v[e[0]]) / (c[e[0]] - v[e[0]]); p.push([mix(v[0], c[0], q), mix(v[1], c[1], q)]); } if (ci) p.push(c); } }); return p;
    }
    /* Bruchmuster von Floatglas: Strahlen vom Treffer aus, dazwischen Ringe, nach außen gröber */
    function brechen() {
      var n = 13, max = Math.hypot(Math.max(P.x, W - P.x), Math.max(P.y, H - P.y)) * 1.08, st = Math.PI * 2 / n, a0 = rnd(9) * 6.283, w = [], r = [0], q = 14 + rnd(5) * 6, j = 0, i;
      for (i = 0; i < n; i++) w.push(a0 + (i + (rnd(i + 3) - 0.5) * 0.55) * st);
      while (q < max) { r.push(q); q *= 1.45 + rnd(j++ + 40) * 0.35; } r.push(max * 1.6);
      var g = r.map(function (rad, ri) { return w.map(function (a, ai) { if (!ri) return [P.x, P.y]; var aj = a + (rnd(ri * 31 + ai * 7) - 0.5) * st * 0.4, rj = rad * (1 + (rnd(ri * 13 + ai * 17) - 0.5) * (ri === r.length - 1 ? 0 : 0.26)); return [P.x + Math.cos(aj) * rj, P.y + Math.sin(aj) * rj]; }); });
      var kopf = OM * Math.PI / 180 * ((0.85 * HB.L * k + 27 * HB.L * k / 33) / PXM), nr = 0;
      for (var rj = 0; rj < r.length - 1; rj++) for (var ai = 0; ai < n; ai++) {
        var A = g[rj][ai], B = g[rj][(ai + 1) % n], C = g[rj + 1][(ai + 1) % n], D = g[rj + 1][ai], zwei = rj && rnd(rj * 51 + ai * 3) > 0.5 && rj < r.length - 2;
        (rj === 0 ? [[A, C, D]] : zwei ? [[A, B, C], [A, C, D]] : [[A, B, C, D]]).forEach(function (p) {
          p = schneiden(p); if (p.length < 3 || flaeche(p) < 0.5) return; var i = nr++, cx = 0, cy = 0; p.forEach(function (o) { cx += o[0] / p.length; cy += o[1] / p.length; });
          var dx = cx - P.x, dy = cy - P.y, ab = Math.hypot(dx, dy) || 1, r1 = rnd(i * 3.1), r2 = rnd(i * 7.7), r3 = rnd(i * 1.3), r4 = rnd(i * 5.9), nah = Math.exp(-ab / PXM / 0.06), vr = 0.25 + 1.6 * nah * (0.6 + 0.8 * r1); weit = Math.max(weit, ab);
          var vx = dx / ab * vr + (r3 - 0.5) * 0.3, vy = dy / ab * vr - (r4 - 0.5) * 0.3 - 0.15 * nah, vz = -(kopf * 0.5 * nah + 0.25 * r2) + (r4 > 0.9 ? 0.6 * r3 : 0), ax = r1 - 0.5, ay = r2 - 0.5, az = (r3 - 0.5) * 0.6, l = Math.hypot(ax, ay, az) || 1;
          var pf = new Path2D(); p.forEach(function (o, m) { if (m) pf.lineTo(o[0] * d, o[1] * d); else pf.moveTo(o[0] * d, o[1] * d); }); pf.closePath();
          S.push({ p: pf, x: cx, y: cy, vx: vx * PXM, vy: vy * PXM, vz: vz * PXM, a: [ax / l, ay / l, az / l], w: Math.hypot(vx, vy, vz) / Math.max(0.02, Math.sqrt(flaeche(p)) / PXM) * 0.22 * (r1 > 0.5 ? 1 : -1) + (r2 - 0.5) * 2, s: r4 * 0.006 + (1 - nah) * 0.008 });
        });
        [[A, D], rj < r.length - 2 ? [D, C] : null, zwei ? [A, C] : null].forEach(function (e) { if (e) risse.push([e[0], e[1], Math.hypot((e[0][0] + e[1][0]) / 2 - P.x, (e[0][1] + e[1][1]) / 2 - P.y)]); });
      }
      S.sort(function (a, b) { return a.vz - b.vz; });
      for (i = 0; i < 90; i++) { var a = rnd(i * 5.3) * 6.283, v = (0.4 + rnd(i * 9.1) * 2.6) * PXM; staub.push([Math.cos(a) * v, Math.sin(a) * v - 0.3 * PXM, 1 + rnd(i * 2.9) * 1.6]); }
    }
    function hammer(p, op) {
      if (op <= 0) return; var b = HB.b, n = 0, best = 9; for (var i = 0; i < b.length; i++) { var q = Math.abs(b[i][0] - p); if (q < best && (b[i][0] < T_HIT) === (p < T_HIT)) { best = q; n = i; } }
      var m = b[n], ox = P.x + HB.dreh[0] * k, oy = P.y + HB.dreh[1] * k, w = -(heben(p) - m[1]) * Math.PI / 180, c = Math.cos(w), s = Math.sin(w);
      x.globalAlpha = op; x.setTransform(c * d, s * d, -s * d, c * d, ox * d, oy * d); x.drawImage(bilder, m[2], m[3], m[4], m[5], (m[6] - HB.dreh[0]) * k, (m[7] - HB.dreh[1]) * k, m[8] * k, m[9] * k); x.globalAlpha = 1;
    }
    function scherben(u, q) {
      var tief = H / 2 / Math.tan(Math.PI / 12), blass = 1 - weich(0.95, U_ENDE - 0.05, u), wackel = u < 0.3 ? 3 * Math.pow(1 - u / 0.3, 2) : 0, sx = -wackel * Math.sin(u * 91), sy = wackel * Math.cos(u * 77); if (blass <= 0) return;
      x.lineWidth = d * 0.9;
      S.forEach(function (e) {
        var s = Math.max(0, q - e.s), z = e.vz * s, f = tief / (tief - z), X = (e.x + e.vx * s - W / 2) * f + W / 2 + sx, Y = (e.y + e.vy * s + 0.5 * G * PXM * s * s - H / 2) * f + H / 2 + sy; if (Y > H * 1.25 || X < -W * 0.5 || X > W * 1.5) return;
        var w = e.w * s, c = Math.cos(w), n = Math.sin(w), t = 1 - c, a = e.a, m11 = (t * a[0] * a[0] + c) * f, m21 = (t * a[0] * a[1] + n * a[2]) * f, m12 = (t * a[0] * a[1] - n * a[2]) * f, m22 = (t * a[1] * a[1] + c) * f, nz = t * a[2] * a[2] + c;
        x.setTransform(m11, m21, m12, m22, (X - m11 * e.x - m12 * e.y) * d, (Y - m21 * e.x - m22 * e.y) * d); x.globalAlpha = blass; x.fillStyle = muster; x.fill(e.p);
        var gl = Math.pow(1 - Math.abs(nz), 1.2) * 0.55 + (nz > 0.93 && nz < 0.99 ? 0.12 : 0); if (gl > 0.02) { x.globalAlpha = blass * gl; x.fillStyle = nz > 0 ? '#ffffff' : '#7fa79e'; x.fill(e.p); }
        if (s > 0.004) { x.globalAlpha = blass * 0.6; x.strokeStyle = '#a9d9cf'; x.stroke(e.p); }
      });
      x.setTransform(d, 0, 0, d, 0, 0);
      if (u < 0.4) { var weite = weit * 1.25 * (1 - Math.pow(1 - cl(u / 0.09), 3)); x.globalAlpha = 0.85 * (1 - weich(0.12, 0.4, u)); x.strokeStyle = '#9fb3b8'; x.lineWidth = 1; x.beginPath(); risse.forEach(function (r) { if (r[2] <= weite) { x.moveTo(r[0][0], r[0][1]); x.lineTo(r[1][0], r[1][1]); } }); x.stroke(); }
      if (u < 1.3) { x.globalAlpha = 0.9 * (1 - weich(0.8, 1.3, u)); x.fillStyle = '#dff1f3'; staub.forEach(function (e) { x.fillRect(P.x + e[0] * q, P.y + e[1] * q + 0.5 * G * PXM * q * q, e[2], e[2]); }); }
      x.globalAlpha = 1;
    }
    function frame(now) {
      lauf = requestAnimationFrame(frame); t += Math.min(0.034, Math.max(0, (now - (vorher || now)) / 1000)); vorher = now;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
      if (t < T_HIT) { hammer(t, 1); return; }
      if (!bruch) { bruch = true; R.canvas.style.visibility = 'hidden'; ov.classList.add('is-broken'); }
      var u = t - T_HIT, q = phys(u); scherben(u, q); hammer(T_HIT + 0.0001 + q, 1 - weich(0.33, 0.42, q));
      if (u > U_TITEL) zeigen(); if (u > U_ENDE) ende();
    }
    /* Ist das Hammerbild nach 2,5 Sekunden nicht da (schlechtes Netz), blendet die alte Seite einfach weg */
    var not = setTimeout(function () { weg(500); }, 2500);
    bild(ORT + 'h-hammer.webp').then(function (b) { return window.createImageBitmap ? createImageBitmap(b).catch(function () { return b; }) : b; }).then(function (b) {
      if (aus || fertig) return; clearTimeout(not); bilder = b; var sz = R.size(); W = sz.W; H = sz.H; d = sz.dpr; P = R.impactPoint(); k = Math.min(900, Math.max(0.6484 * W, 0.72 * Math.min(W, H), 260)) / HB.L; PXM = HB.L * k / 33 * 100;
      cv = $('#intro-gl'); cv.width = R.canvas.width; cv.height = R.canvas.height; x = cv.getContext('2d'); brechen(); muster = x.createPattern(R.canvas, 'no-repeat');
      setTimeout(function () { if (!aus) lauf = requestAnimationFrame(frame); }, Math.max(0, 450 - (performance.now() - R.t0)));
    }).catch(function () { clearTimeout(not); weg(500); });
  })();
})();
