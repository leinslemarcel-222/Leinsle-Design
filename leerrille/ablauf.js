/* Ablauf: Scrollstand, Teller, Tonarm, Texte. Ein Takt für alles. */
document.fonts.load('700 40px A').then(function () {
  var $ = function (q) { return document.querySelector(q); }, $$ = function (q) { return [].slice.call(document.querySelectorAll(q)); }, ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function glatt(x) { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }
  function nach(a, b, k, dt) { return a + (b - a) * (1 - Math.exp(-k * dt)); }
  var P = Huellen.liste, film = window.LeerrilleFilm || (parent !== window && parent.LeerrilleFilm) || null;   /* nur für Aufnahmen: der Film führt Regie */

  /* ---------- Inhalte ---------- */
  $$('[data-v]').forEach(function (e) { e.innerHTML = Schrift.zeile(e.dataset.v, true); });
  $$('[data-r]').forEach(function (e) { e.classList.add('schnitt'); e.innerHTML = Schrift.zeile(e.dataset.r); });
  var ti = $('.titel'), info = $('.info');
  P.forEach(function (p, i) {
    var a = document.createElement('p'), b = document.createElement('article'); a.className = b.className = 'w'; a.style.setProperty('--ft', p.ft); a.style.setProperty('--fb', p.fb); b.style.setProperty('--ft', p.ft);
    var br = p.z.map(function (w) { return Schrift.breite(w) / 250; }), mx = Math.max(br[0], br[1]); a.style.setProperty('--k', Math.min(1, 2.62 / mx).toFixed(3)); a.style.setProperty('--km', Math.min(1, 3.8 / mx, 2.85 / br[0]).toFixed(3)); a.innerHTML = p.z.map(function (w) { return '<span class="schnitt">' + Schrift.zeile(w) + '</span>'; }).join('');
    b.innerHTML = '<h3 class="sr">' + p.t + ' von ' + p.w + '</h3><p class="wer"><b>' + p.w + '</b>' + p.wie + '<small><a href="' + p.q + '" target="_blank" rel="noopener">Quelle</a>, <a href="' + p.l[1] + '" target="_blank" rel="license noopener">' + p.l[0] + '</a>, gekürzt</small></p><button class="hoer" type="button" data-p="' + i + '"><span>Reinhören</span><svg viewBox="0 0 120 25" aria-hidden="true"><path/></svg></button>';
    ti.appendChild(a); info.appendChild(b);
  });
  var wahl = $('.wahl'); Ton.namen.forEach(function (n, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = n + ' anhören'; b.addEventListener('click', function () { hoer(i); }); wahl.appendChild(b); });
  var saetze = $$('.satz'), neben = $$('.neben p'), titel = $$('.titel p'), artikel = $$('.info article'), rate = $$('.rat p'), zahl = $('.zahl'), bgF = $('.fach'), bgR = $('.rille .bg'), balken = $$('.ton__w i'), tonB = $('.ton'), tonT = $('.ton__t');
  var linien = $$('h1 svg').map(function (s) { return [].slice.call(s.querySelectorAll('g')); }), dick = [6.4, 6.4, 6.4, 6.4];
  saetze.concat(rate).forEach(function (e) { e.classList.add('w'); });
  /* Genau ein Text einer Gruppe ist da. Der alte verlässt das Feld nach oben, der neue kommt von unten */
  function zeig(L, i) { if (L.jetzt === i) return; var alt = L.jetzt; L.jetzt = i; L.forEach(function (e, j) { if (j === i) { e.classList.add('sofort'); e.classList.remove('weg-oben'); void e.offsetWidth; e.classList.remove('sofort'); e.classList.add('an'); } else if (j === alt) { e.classList.add('weg-oben'); e.classList.remove('an'); } }); }

  /* ---------- 3D ---------- */
  var geht = true; try { Bild.init($('#b')); } catch (e) { geht = false; $('#b').remove(); console.warn('Ohne 3D', e); }
  var L = new Lenis({ lerp: 0.1, smoothWheel: !ruhig }), S = {}, vw = 1, vh = 1, sh = 1;
  function messen() { vw = document.documentElement.clientWidth; vh = innerHeight; sh = $('#b') ? $('#b').clientHeight : vh; ['start', 'rille', 'fach', 'ankauf', 'laden'].forEach(function (k) { var e = document.getElementById(k); S[k] = { o: e.offsetTop, h: e.offsetHeight, e: e.offsetTop + e.offsetHeight - vh }; }); if (geht) Bild.groesse(vw, sh); }
  addEventListener('resize', messen); messen();

  /* ---------- Zustand ---------- */
  var z = { rot: 0, om: 0, strobe: 0, sel: [0, 0, 0, 0, 0], hov: [0, 0, 0, 0, 0], armR: 6.7, hub: 1, ein: ruhig ? 1 : 0, drift: 0, fahrt: 0, n: 0, mx: 0, my: 0, tmx: 0, tmy: 0, hover: -1, zug: null, seiteB: false, t: 0, welle: 0 };
  function hoer(i) { Ton.waehle(i); z.drift = 0; if (!Ton.an) { Ton.schalte(true); knopf(); } stueck(); namen(); }
  /* Rille und Etikett gehören immer zum gewählten Stück, auch wenn es erst noch lädt */
  function stueck() { var i = Ton.akt; if (geht) Bild.titel(Huellen.zu(i)); Ton.lade(i).then(function () { if (Ton.akt === i) welle(); }); }
  function knopf() { tonB.setAttribute('aria-pressed', Ton.an); tonT.textContent = Ton.an ? 'Ton aus' : 'Ton an'; }
  function namen() { var n = Ton.namen[Ton.akt]; $('[data-innen]').textContent = 'Die Wellen sind echt. So sieht „' + Huellen.zu(Ton.akt).t + '“ von innen aus.'; $('[data-genre]').innerHTML = Schrift.zeile('durch ' + n + '.', true); saetze[2].setAttribute('aria-label', 'Du fährst gerade durch ' + n + '.'); }
  function welle() { if (geht) Bild.welle(Ton.welle(Ton.akt)); }
  namen(); stueck();
  tonB.addEventListener('click', function () { Ton.schalte(!Ton.an); knopf(); });
  info.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var g = P[+b.dataset.p].g; if (Ton.an && Ton.akt === g) { Ton.schalte(false); knopf(); } else hoer(g); });

  function zuFach(i) { var s = S.fach; return s.o + (s.e - s.o) * (i / P.length + 0.4 / P.length); }
  function hin(y, sofort) { L.scrollTo(y, sofort || ruhig ? { immediate: true, force: true } : { duration: cl(Math.abs(y - scrollY) / vh * 0.35, 1.2, 3.4), easing: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; } }); }
  document.addEventListener('click', function (e) { var a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); var k = a.getAttribute('href').slice(1); hin(k === 'start' ? 0 : k === 'fach' ? zuFach(0) : k === 'ankauf' ? S.ankauf.o + (S.ankauf.e - S.ankauf.o) * 0.1 : S.laden.e); });
  $('.um').addEventListener('click', function () { z.seiteB = !z.seiteB; document.body.classList.toggle('b', z.seiteB); hin(0, true); $('.held').classList.remove('an'); setTimeout(function () { $('.held').classList.add('an'); }, 320); $('.logo').focus({ preventScroll: true }); });

  /* ---------- Platte anfassen: Ring wählen, drehen, scratchen ---------- */
  function aufPlatte(e) { if (!geht || scrollY > vh * 0.25 || e.target.closest('a,button')) return null; var t = Bild.treffer(e.clientX, e.clientY); return t && t.r < 5.6 ? t : null; }
  function ringBei(t) { var n = -1; Bild.BAND.forEach(function (b, i) { if (t.r < b[0] + 0.04 && t.r > b[1] - 0.04) n = i; }); return n; }
  addEventListener('pointermove', function (e) {
    z.tmx = e.clientX / vw * 2 - 1; z.tmy = 1 - e.clientY / vh * 2; var t = aufPlatte(e); z.hover = t ? ringBei(t) : -1;
    document.body.style.cursor = z.zug ? 'grabbing' : z.hover >= 0 ? 'pointer' : t ? 'grab' : '';
    if (z.zug) { t = Bild.treffer(e.clientX, e.clientY); var d = t.a - z.zug.a; d = Math.atan2(Math.sin(d), Math.cos(d)); z.zug.weg += Math.abs(d); z.zug.sum += d; z.zug.a = t.a; }
  });
  addEventListener('pointerdown', function (e) { var t = e.button === 0 && e.pointerType !== 'touch' && aufPlatte(e); if (!t) return; e.preventDefault(); z.zug = { a: t.a, weg: 0, sum: 0, ring: ringBei(t) }; });
  addEventListener('pointerup', function () { if (!z.zug) return; if (z.zug.weg < 0.04 && z.zug.ring >= 0) hoer(z.zug.ring); z.zug = null; });
  addEventListener('click', function (e) { if (e.pointerType !== 'touch') return; var t = aufPlatte(e); t = t ? ringBei(t) : -1; if (t >= 0) hoer(t); });

  /* ---------- Takt ---------- */
  var heldI = $('.held__i'), kopf = $('.kopf'), ladenH = $('.laden .halt'), alt = 0, tinte = '', zahlAlt = '', grundAlt = '';
  function farbe(c) { if (c !== tinte) { tinte = c; document.documentElement.style.setProperty('--t', c); } }
  function takt(now) {
    requestAnimationFrame(takt); L.raf(now); var dt = Math.min(0.05, (now - (alt || now)) / 1000); alt = now; z.t += dt; if (document.hidden) return;
    var y = scrollY, i, sA = {}, r = S.rille, f = S.fach, k = S.ankauf, l = S.laden, spielt = Ton.an && !!Ton.buf[Ton.akt];
    z.mx = nach(z.mx, z.tmx, 3, dt); z.my = nach(z.my, z.tmy, 3, dt);

    /* Teller: läuft an wie ein echter, träge; die Hand hat Vorrang */
    if (z.zug) { var soll = z.zug.sum / Math.max(dt, 0.004); z.zug.sum = 0; z.om = nach(z.om, cl(soll, -14, 14), 26, dt); } else z.om = nach(z.om, spielt ? -3.49 : ruhig ? 0 : -0.16, spielt ? 2.6 : 1.7, dt);
    z.rot = (z.rot - z.om * dt) % (Math.PI * 200); z.strobe += (spielt ? z.om + 3.49 : z.om) * dt; Ton.tempo(z.om / 3.49);
    for (i = 0; i < 5; i++) { z.sel[i] = nach(z.sel[i], i === Ton.akt ? 1 : 0, 7, dt); z.hov[i] = nach(z.hov[i], i === z.hover && i !== Ton.akt ? 1 : 0, 12, dt); }
    for (i = 0; i < 4; i++) { var pg = Ton.pegel(i); balken[i].style.transform = 'scaleY(' + (0.16 + 0.84 * pg).toFixed(3) + ')';
      /* Die Rillen der Überschrift werden mit der Musik breiter, jede Zeile hört auf ein anderes Band */
      if (y < vh) { var d = nach(dick[i], 6.4 + (spielt ? 3.4 * Math.pow(pg, 1.3) : 0), 22, dt); if (Math.abs(d - dick[i]) > 0.004) { dick[i] = d; Schrift.breiten(d).forEach(function (b, n) { linien[i][n].setAttribute('stroke-width', b.toFixed(2)); }); } } }
    if (z.t > 0.25) z.ein = ruhig ? 1 : Math.min(1, z.ein + dt / 2.2); var ein = 1 - Math.pow(1 - z.ein, 4); if (film) ein = z.ein = film.ein;

    if (y < vh * 1.2) heldI.style.transform = 'translate3d(' + (-Math.pow(cl(y / (vh * 0.6), 0, 1), 1.6) * 62).toFixed(2) + 'vw,' + y + 'px,0)';
    kopf.classList.toggle('leise', (y > f.e + 2 && y < k.o - 40) || (y > k.e + 2 && y < l.o - 40) || y > l.o + (l.e - l.o) * 0.52);

    /* Laden: Die Platte wird abgehoben, gewendet und aufgelegt. Dann rückt das Etikett heran, darauf steht alles */
    var lp = cl((y - l.o) / Math.max(1, l.e - l.o), 0, 1), imLaden = y > l.o - vh, wende = glatt((lp - 0.05) / 0.33), nah = cl((lp - 0.40) / 0.36, 0, 1);
    var b = Bild.BAND[Ton.akt]; if (spielt) z.drift = Math.min(1, z.drift + dt / 60);
    var ziel = imLaden ? (lp > 0.42 ? 1.94 : 6.7) : z.ein < 0.86 ? 6.7 : b[0] - (b[0] - b[1]) * (0.35 + 0.5 * z.drift), weit = Math.abs(ziel - z.armR) > 0.12;
    z.hub = nach(z.hub, weit || ziel > 6 ? 1 : 0, weit ? 9 : 5, dt); if (z.hub > 0.75 || !weit) z.armR = nach(z.armR, ziel, weit ? 3.4 : 6, dt);

    /* Fahrt in die Rille */
    var t0 = 0.04 * vh, t1 = r.o + 1.15 * vh, tauch = cl((y - t0) / (t1 - t0), 0, 1), kp = cl((y - t1) / (r.e - t1), 0, 1), drin = y >= t1 && y <= r.e + 2;
    if (y < t1) sA.platte = { ein: ein, links: !!film, fern: film && film.fern, abst: film && film.abst, versteckt: film && film.versteckt, rot: z.rot, strobe: z.strobe, blur: z.om * Math.min(dt, 0.018) * 0.8, dunkel: 1 - glatt((tauch - 0.84) / 0.15), sel: z.sel, hov: z.hov, armR: z.armR, hub: z.hub, tauch: tauch, wende: z.seiteB ? Math.PI : 0, off: 0 };
    z.fahrt += dt * (spielt ? 5.5 : 1.6); if (drin) sA.rille = { off: 20 + kp * 74 + z.fahrt, licht: glatt(kp / 0.1), hoch: glatt((kp - 0.84) / 0.15), mx: z.mx, my: z.my, weg: 0 };
    bgR.style.background = y > t1 - 2 ? 'var(--gelb)' : ''; var sn = !drin ? -1 : kp > 0.10 && kp < 0.33 ? 0 : kp > 0.35 && kp < 0.58 ? 1 : kp > 0.60 && kp < 0.83 ? 2 : -1; zeig(saetze, sn); neben.forEach(function (e, j) { e.classList.toggle('an', j === sn); });

    /* Kiste: Platte für Platte, dazwischen wird geblättert */
    if (y > f.o - vh && y < f.o + f.h) {
      var fp = cl((y - f.o) / (f.e - f.o), 0, 1) * P.length, n = Math.min(P.length - 1, Math.floor(fp)), rest = fp - n, ff = n + (n < P.length - 1 ? glatt((rest - 0.62) / 0.38) : 0), an = Math.round(ff), da = y < f.o - vh * 0.35 ? -1 : an;
      zeig(titel, da); zeig(artikel, da); if (P[an].fb !== grundAlt) { grundAlt = P[an].fb; bgF.style.setProperty('--grund', grundAlt); }
      sA.kiste = { f: ff, off: y < f.o ? y - f.o : y > f.e ? y - f.e : 0, raus: 1, rot: spielt && Ton.akt === P[an].g ? -z.rot : -z.rot * 0.2, mx: z.mx, zeit: z.t };
      var lauf = spielt && Ton.akt === P[an].g; z.welle = nach(z.welle, lauf ? 1.5 + 9 * Ton.pegel(1) : 0, 9, dt); var w = 'M0 12.5', x; for (x = 3; x <= 120; x += 3) w += 'L' + x + ' ' + (12.5 + Math.sin(x * 0.24 - z.t * 7) * z.welle * Math.sin(x / 120 * Math.PI)).toFixed(2); artikel[an].querySelector('path').setAttribute('d', w);
      var bt = artikel[an].querySelector('.hoer span'), s = Ton.an && Ton.akt === P[an].g ? 'Anhalten' : 'Reinhören'; if (bt.textContent !== s) bt.textContent = s;
    }
    /* Stapel */
    if (y > k.o - vh && y < k.o + k.h) {
      var ap = cl((y - k.o + vh * 0.25) / (k.e - k.o + vh * 0.25), 0, 1), g = glatt(ap / 0.86), nr = g < 0.33 ? 1 + 9 * g / 0.33 : g < 0.66 ? 10 * Math.pow(10, (g - 0.33) / 0.33) : 100 * Math.pow(10, (g - 0.66) / 0.34), st = g < 0.33 ? 1 + 9 * g / 0.33 : g < 0.66 ? 10 + 60 * (g - 0.33) / 0.33 : 70 + 350 * (g - 0.66) / 0.34;
      z.n = nach(z.n, st, 9, dt); var tx = String(Math.round(nr)); if (tx !== zahlAlt) { zahlAlt = tx; zahl.innerHTML = Schrift.zeile(tx.split('').join(' ')); } zeig(rate, y < k.o - vh * 0.35 ? -1 : nr < 24 ? 0 : nr < 240 ? 1 : 2);
      sA.stapel = { n: z.n, ganz: (ap - 0.62) / 0.33, dreh: ap * 0.9 + z.mx * 0.04, off: y < k.o ? y - k.o : y > k.e ? y - k.e : 0 };
    }
    if (imLaden) sA.platte2 = { ein: 1, rot: z.rot, strobe: z.strobe, blur: z.om * Math.min(dt, 0.018) * 0.8, dunkel: 1, sel: z.sel, hov: z.hov, armR: z.armR, hub: z.hub, tauch: 0, nah: nah, wende: (z.seiteB ? Math.PI : 0) + wende * Math.PI, neig: Math.sin(wende * Math.PI) * 0.22, off: y < l.o ? y - l.o : 0, b: true };
    ladenH.classList.toggle('an', lp > 0.76);
    farbe(y < t1 ? '#fff6e4' : drin ? (kp > 0.07 ? '#0b0b0d' : '#fff6e4') : y < f.o - 40 ? '#0b0b0d' : y < k.o - 40 ? P[Math.max(0, titel.jetzt || 0)].ft : y < l.o - 40 ? '#0b0b0d' : '#fff6e4');
    if (geht) Bild.zeichne(sA);
  }
  if (geht) Bild.warm();
  if (location.hash.length > 1) { var a0 = document.querySelector('a[href="' + location.hash + '"]'); if (a0) setTimeout(function () { a0.click(); }, 300); }
  if (!film) setTimeout(function () { $('.held').classList.add('an'); }, ruhig ? 0 : 450); requestAnimationFrame(takt);
  window.Leerrille = { z: z, S: S, hin: hin, hoer: hoer, L: L, zuFach: zuFach };
});
