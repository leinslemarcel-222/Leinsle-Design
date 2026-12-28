/* Der Laden: Regal, Filter, Produktansicht, Korb, Probedrehen. Ein Takt für alles. */
document.fonts.load('600 40px F').then(function () {
  var $ = function (q, e) { return (e || document).querySelector(q); }, $$ = function (q, e) { return [].slice.call((e || document).querySelectorAll(q)); }, ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, AUS = 'cubic-bezier(.16,1,.3,1)', FED = 'cubic-bezier(.3,1.35,.4,1)';
  function euro(x) { return x.toFixed(2).replace('.', ',') + ' €'; }
  function weich(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
  function ware(id) { return WAREN.find(function (w) { return w.id === id; }); }
  function setze(e, t) { var n = 0; e.innerHTML = t.split('|').map(function (z) { var h = '<span class="z">' + Schrift.zeile(z, n) + '</span>'; n += z.replace(/ /g, '').length; return h; }).join(''); }
  function breite(t) { return Math.max.apply(null, t.split('|').map(function (z) { return Schrift.lage(z).breite; })) / 250; }
  $$('[data-v]').forEach(function (e) { setze(e, e.dataset.v); e.classList.add('w'); });

  /* ---------- Regal ---------- */
  var regal = $('.regal'), geht = true, cv = $('#b'), zeiger = null, zs = {};
  WAREN.forEach(function (w) {
    var li = document.createElement('li'); li.className = 'ware'; li.dataset.id = w.id; li.dataset.art = w.art; li.style.setProperty('--bg', w.bg);
    li.innerHTML = '<a href="#' + w.id + '" aria-label="' + w.n + ', ' + euro(w.p) + ', ansehen"><span class="fach"></span><span class="name">' + w.n + '</span><span class="preis">' + euro(w.p) + '</span></a><button type="button" class="plus" aria-label="' + w.n + ' in den Korb"><i></i><b></b></button>'; regal.appendChild(li); w.el = li; w.fach = $('.fach', li); w.st = null;
  });
  try { Buehne.init(cv); } catch (e) { geht = false; cv.remove(); document.documentElement.classList.add('ohne'); console.warn('Ohne 3D', e); }
  if (geht) WAREN.forEach(function (w) { w.st = Buehne.zustand(true); w.st.s = 0; });
  var hero = geht ? Buehne.hero.map(function () { return Buehne.zustand(true); }) : [];

  var KF = null; try { KF = parent !== window && parent.KapselFilm || null; } catch (e) { } window.KapselFilm = KF;
  var L = new Lenis({ lerp: 0.12, smoothWheel: !ruhig }), vw = 1, vh = 1, lab = 60;
  function messen() { vw = document.documentElement.clientWidth; vh = innerHeight; lab = parseFloat(getComputedStyle(document.body).fontSize) * 3.4; cv.style.width = vw + 'px'; cv.style.height = vh + 'px'; if (geht) Buehne.groesse(vw, vh); }
  addEventListener('resize', messen); messen();

  $$('.ware').forEach(function (li) { var w = ware(li.dataset.id); li.addEventListener('pointerenter', function (e) { if (e.pointerType === 'touch' || !w.st) return; w.st.ueber = true; if (/^anh/.test(w.id)) w.st.wv += 2.6; else Buehne.huepf(w.st, 0.55); }); li.addEventListener('pointerleave', function () { if (w.st) w.st.ueber = false; }); });

  /* Filtern: Was bleibt, rutscht an seinen neuen Platz */
  $$('.wahl button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-pressed') === 'true') return; $$('.wahl button').forEach(function (c) { c.setAttribute('aria-pressed', c === b); }); var f = b.dataset.f, vor = {}; $$('.ware').forEach(function (e) { if (!e.hidden) vor[e.dataset.id] = e.getBoundingClientRect(); });
      $$('.ware').forEach(function (e) { e.hidden = f !== 'alle' && e.dataset.art !== f; }); regal.dataset.f = f; var k = 0; $$('.ware').forEach(function (e) { if (e.hidden) return; var r = e.getBoundingClientRect(), v = vor[e.dataset.id], w = ware(e.dataset.id); if (v) { if (!ruhig) e.animate([{ transform: 'translate(' + (v.left - r.left) + 'px,' + (v.top - r.top) + 'px)' }, { transform: 'none' }], { duration: 750, easing: AUS }); } else { if (!ruhig) e.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: k * 40, easing: AUS, fill: 'backwards' }); if (w.st) { w.st.y = 5; w.st.v = 0; w.st.s = 0; w.st.wart = 0.1 + k * 0.04; } } k++; }); L.resize(); var sr = $('#regal').getBoundingClientRect(); if (sr.top < -4) L.scrollTo(sr.top + scrollY, { immediate: true, force: true });
    });
  });

  /* ---------- Korb ---------- */
  var korb = {}, kEl = $('.korb'), kAuf = false, kListe = $('.korb__l'), kKnopf = $('.kopf__k'), kzahl = $('.kopf__k b'), vorher = null, kInit = false, kDa = 0;
  function menge() { return Object.keys(korb).reduce(function (s, k) { return s + korb[k]; }, 0); }
  function dinge() { var L0 = []; Object.keys(korb).forEach(function (k) { for (var i = 0; i < korb[k]; i++) L0 = L0.concat(ware(k).korb); }); return L0; }
  function korbZeigen() {
    var n = menge(), s = 0; Object.keys(korb).forEach(function (k) { s += korb[k] * ware(k).p; }); kzahl.textContent = n; kKnopf.setAttribute('aria-label', 'Korb, ' + n + (n === 1 ? ' Artikel' : ' Artikel')); kKnopf.classList.toggle('voll', n > 0); $('.korb__leer').hidden = n > 0; $('.korb__f').hidden = n === 0;
    WAREN.forEach(function (w) { var z = korb[w.id] || 0; w.el.classList.toggle('drin', z > 0); $('.plus b', w.el).textContent = z || ''; });
    /* Zeilen behalten, damit der Fokus nicht springt */
    WAREN.forEach(function (w) { var e = kListe.querySelector('[data-id="' + w.id + '"]'), z = korb[w.id] || 0; if (!z) { if (e) e.remove(); return; } if (!e) { e = document.createElement('li'); e.dataset.id = w.id; e.innerHTML = '<span class="punkt" style="--f:' + w.o + '"></span><span class="kn">' + w.n + '</span><span class="stueck"><button type="button" data-d="-1" aria-label="Eins weniger, ' + w.n + '"></button><b></b><button type="button" data-d="1" aria-label="Eins mehr, ' + w.n + '"></button></span><span class="kp"></span>'; kListe.appendChild(e); } $('.stueck b', e).textContent = z; $('.kp', e).textContent = euro(z * w.p); });
    var v = s >= 40 ? 0 : 3.9; $('[data-v0]').textContent = v ? euro(v) : 'geschenkt'; $('[data-s0]').textContent = euro(s + v); if (geht && kInit) { Buehne.Korb.zu(false); Buehne.Korb.setze(dinge()); } $('.korb__zu').textContent = '';
  }
  function rein(id, n, von) {
    korb[id] = (korb[id] || 0) + (n || 1); Ton.plopp(); var w = ware(id), a = von.getBoundingClientRect(), b = kKnopf.getBoundingClientRect(), f = document.createElement('span'), g = document.createElement('i'), dx, dy; f.className = 'flug'; f.style.setProperty('--f', w.o); f.appendChild(g); document.body.appendChild(f); f.style.left = a.left + a.width / 2 + 'px'; f.style.top = a.top + a.height / 2 + 'px'; dx = b.left + b.width - 20 - a.left - a.width / 2; dy = b.top + b.height / 2 - a.top - a.height / 2; var D = ruhig ? 1 : 780; if (w.st && !P) Buehne.huepf(w.st, 1);
    f.animate([{ transform: 'none' }, { transform: 'translateX(' + dx + 'px)' }], { duration: D, easing: 'cubic-bezier(.45,.05,.6,1)', fill: 'forwards' }); g.animate([{ transform: 'translateY(0) scale(.4) rotate(0)' }, { transform: 'translateY(' + (Math.min(0, dy) - 70) + 'px) scale(1.15) rotate(300deg)', offset: 0.55, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translateY(' + dy + 'px) scale(.55) rotate(540deg)' }], { duration: D, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).onfinish = function () { f.remove(); korbZeigen(); kKnopf.animate([{ transform: 'none' }, { transform: 'translateY(5px) scale(1.08,.9)' }, { transform: 'translateY(-3px) scale(.97,1.05)' }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }); $('.sage').textContent = w.n + ' liegt im Korb.'; };
  }
  regal.addEventListener('click', function (e) { var b = e.target.closest('.plus'), a = e.target.closest('a'); if (b) rein(b.parentNode.dataset.id, 1, b); else if (a) { e.preventDefault(); if (e.target.closest('.ware')) oeffne(a.parentNode.dataset.id, true); } });
  function korbAuf(b) {
    if (kAuf === b) return; kAuf = b; if (b) { vorher = document.activeElement; if (geht && !kInit) { try { Buehne.Korb.init($('.korb__b')); kInit = true; } catch (e) { } } if (kInit) { Buehne.Korb.zu(false); Buehne.Korb.setze([]); setTimeout(function () { if (kAuf) Buehne.Korb.setze(dinge()); }, 260); } L.stop(); kEl.inert = false; $('.korb__x').focus({ preventScroll: true }); } else { kEl.inert = true; if (!P) L.start(); if (vorher) vorher.focus({ preventScroll: true }); }
    document.body.classList.toggle('korb-auf', b);
  }
  kKnopf.addEventListener('click', function () { korbAuf(!kAuf); }); $('.korb__x').addEventListener('click', function () { korbAuf(false); }); $('.schleier').addEventListener('click', function () { korbAuf(false); }); $('.korb__leer button').addEventListener('click', function () { korbAuf(false); if (P) schliesse(); hin($('#regal')); });
  kListe.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var id = b.closest('li').dataset.id; korb[id] += +b.dataset.d; if (korb[id] < 1) { delete korb[id]; $('.korb__x').focus({ preventScroll: true }); } Ton.rast(); korbZeigen(); });
  $('.kasse').addEventListener('click', function () { if (kInit) Buehne.Korb.zu(true); Ton.klack(); $('.korb__zu').textContent = 'Eingepackt. Hier käme jetzt die Kasse, aber den Laden gibt es nur als Konzept.'; });

  /* ---------- Produktansicht: Das Fach wächst zur Bühne ---------- */
  var P = null, pEl = $('.produkt'), pB = $('.produkt__b'), pT = $('.produkt__t'), stueck = 1, hand = null;
  function fuelle(w) {
    var i = WAREN.indexOf(w), nx = WAREN[(i + 1) % WAREN.length], n = $('.produkt h2'), t = w.kurz || w.n; pEl.style.setProperty('--bg', w.bg); pEl.style.setProperty('--o', w.o); pEl.style.setProperty('--u', w.u); n.setAttribute('aria-label', w.n); t = breite(t) > 4.6 && t.indexOf(' ') > 0 ? t.replace(' ', '|') : t; n.style.setProperty('--b', breite(t)); setze(n, t); n.classList.remove('an'); void n.offsetWidth; n.classList.add('an');
    $('.produkt__s').textContent = w.s; $('.produkt dl').innerHTML = w.d.map(function (q) { return '<div><dt>' + q[0] + '</dt><dd>' + q[1] + '</dd></div>'; }).join(''); stueck = 1; zahl(w); var a = $('.weiter'); a.href = '#' + nx.id; a.dataset.id = nx.id; $('.weiter b').textContent = nx.n; a.style.setProperty('--bg', nx.bg);
  }
  function zahl(w) { $('.produkt .stueck b').textContent = stueck; $('.produkt .kk b').textContent = euro(stueck * w.p); }
  function vonNach(r, zurueck) { var z = pB.getBoundingClientRect(), a = { transform: 'translate(' + (r.left - z.left) + 'px,' + (r.top - z.top) + 'px) scale(' + r.width / z.width + ',' + r.height / z.height + ')', borderRadius: '28px' }, b = { transform: 'none', borderRadius: '0px' }; return pB.animate(zurueck ? [b, a] : [a, b], { duration: ruhig ? 1 : zurueck ? 520 : 760, easing: zurueck ? 'cubic-bezier(.5,0,.15,1)' : AUS, fill: 'both' }); }
  function oeffne(id, verlauf) {
    var w = ware(id); if (!w || P && P.w === w) return; var war = P; if (verlauf) history[war ? 'replaceState' : 'pushState']({ w: id }, '', '#' + id); if (!war) { vorher = document.activeElement; L.stop(); pEl.hidden = false; }
    if (w.st) { w.st.ueber = false; w.st.hand = 0; w.st.hv = 0; w.st.da = true; } P = { w: w, t: 0, z: war ? 1 : 0, art: 'auf' }; fuelle(w); cv.classList.add('hoch');
    if (!war) { vonNach(w.fach.getBoundingClientRect()); void pEl.offsetWidth; pEl.classList.add('an'); } else if (w.st) { w.st.s = 1; w.st.y = 7; w.st.v = -6; w.st.dreh = -2; pB.animate([{ backgroundColor: war.w.bg }, { backgroundColor: w.bg }], { duration: 400 }); } pEl.scrollTop = 0; document.body.classList.add('produkt-auf'); $('.produkt__x').focus({ preventScroll: true });
  }
  function schliesse(ohne) {
    if (!P || P.art === 'zu') return; var w = P.w, r; P.art = 'zu'; if (w.el.hidden) $('.wahl button').click(); r = w.fach.getBoundingClientRect(); if (r.top < 100 || r.bottom > vh + 60) { scrollTo(0, scrollY + r.top - vh / 2 + r.height / 2); L.scrollTo(scrollY, { immediate: true, force: true }); r = w.fach.getBoundingClientRect(); } pEl.classList.remove('an'); if (!ohne) history.pushState({}, '', location.pathname + location.search);
    pEl.scrollTop = 0; vonNach(r, true).onfinish = function () { pEl.hidden = true; pB.getAnimations().forEach(function (a) { a.cancel(); }); P = null; cv.classList.remove('hoch'); document.body.classList.remove('produkt-auf'); if (!kAuf) L.start(); if (w.st) { w.st.hand = 0; Buehne.huepf(w.st, 0.6); } $('a', w.el).focus({ preventScroll: true }); };
  }
  addEventListener('popstate', function () { var w = ware(location.hash.slice(1)); if (w) oeffne(w.id); else schliesse(true); });
  $('.produkt__x').addEventListener('click', function () { schliesse(); }); $('.weiter').addEventListener('click', function (e) { e.preventDefault(); oeffne(this.dataset.id, true); });
  $('.produkt .stueck').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; stueck = Math.max(1, Math.min(9, stueck + +b.dataset.d)); zahl(P.w); Ton.rast(); }); $('.produkt .kk').addEventListener('click', function () { rein(P.w.id, stueck, this); Buehne.huepf(P.w.st, 1); });
  /* Mit der Hand drehen, sie läuft nach und kommt wieder nach vorn */
  pB.addEventListener('pointerdown', function (e) { if (!P || !P.w.st) return; pB.setPointerCapture(e.pointerId); hand = { x: e.clientX, weg: 0 }; }); pB.addEventListener('pointermove', function (e) { if (!hand || !P) return; var d = (e.clientX - hand.x) * 0.011; hand.x = e.clientX; hand.weg += Math.abs(d); P.w.st.hand += d; P.w.st.hv = d * 60; }); function lass() { if (hand && P && hand.weg < 0.05) { Buehne.huepf(P.w.st, 1.1); P.w.st.wv += 3; Ton.huepf(1); } hand = null; } pB.addEventListener('pointerup', lass); pB.addEventListener('pointercancel', function () { hand = null; });

  addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (kAuf) korbAuf(false); else if (P) schliesse(); } if (e.key !== 'Tab' || !(kAuf || P)) return; var B = $$('button,a[href]', kAuf ? kEl : pEl).filter(function (q) { return q.offsetParent; }); if (P && !kAuf) B.push(kKnopf); var i = B.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); B[B.length - 1].focus(); } else if (!e.shiftKey && (i === B.length - 1 || i < 0)) { e.preventDefault(); B[0].focus(); }
  });

  /* ---------- Probedrehen ---------- */
  var griff = $('.griff'), gp = null, dr = { d: 0, art: null }, zug = null, letzte = -1, gedreht = 0, erg = $('.ergebnis'), EIN = ['eine Tomate', 'eine Zitrone', 'eine Aubergine', 'ein Radieschen', 'ein Pilz'];
  function rast(v, n) { if (n > v && Math.floor(n / (Math.PI / 6)) !== Math.floor(v / (Math.PI / 6))) { Ton.rast(); Buehne.ruehren(0.12); } }
  function selbst() { if (dr.art === 'selbst' || zug && zug.t < 2.2) return; dr.art = 'selbst'; dr.t = 0; dr.von = dr.d; }
  griff.addEventListener('pointerdown', function (e) { if (dr.art || e.button || zug && zug.t < 2.2 || !gp) return; griff.setPointerCapture(e.pointerId); dr.art = 'hand'; dr.a = Math.atan2(e.clientY - gp.y, e.clientX - gp.x); dr.weg = 0; });
  griff.addEventListener('pointermove', function (e) { if (dr.art !== 'hand') return; var a = Math.atan2(e.clientY - gp.y, e.clientX - gp.x), n = Math.atan2(Math.sin(a - dr.a), Math.cos(a - dr.a)), v = dr.d; dr.a = a; dr.weg += Math.abs(n); dr.d = Math.max(0, v + n); rast(v, dr.d); if (dr.d > Math.PI * 1.94) { gedreht = performance.now(); fertig(); } });
  function los() { if (dr.art !== 'hand') return; gedreht = performance.now(); dr.art = null; if (dr.weg < 0.08) selbst(); else dr.art = 'zurueck'; } griff.addEventListener('pointerup', los); griff.addEventListener('pointercancel', los); griff.addEventListener('click', function () { if (performance.now() - gedreht > 400) selbst(); });
  function fertig() { dr.art = null; dr.d = 0; Ton.klack(); Buehne.ruehren(1); var i; if (window.KapselFilm && KapselFilm.zieh) i = KapselFilm.zieh.shift(); else do { i = Math.random() < 1 / 12 ? 5 : Math.random() * 5 | 0; } while (i === letzte); letzte = i; function neu() { zug = { i: i, t: 0, laut: 0, f: ['#ff8fb2', '#b79bf0', '#8ecb52', '#f8d23c', '#7fc3f2'][Math.random() * 5 | 0] }; } if (zug) { zug.zu = 0.0001; zug.dann = neu; } else neu(); erg.classList.remove('an'); }

  /* ---------- Zeiger ---------- */
  function trifft(x, y) { if (P || kAuf) return null; var b = null; hero.forEach(function (st, i) { if (st.sx !== undefined && Math.hypot(x - st.sx, y - st.sy) < st.sr) b = st; }); return b && $('.hero').getBoundingClientRect().bottom > y ? b : null; }
  addEventListener('pointermove', function (e) { zeiger = { x: e.clientX, y: e.clientY }; var t = e.target.closest && e.target.closest('a,button') ? null : trifft(e.clientX, e.clientY); hero.forEach(function (st) { st.ueber = st === t && e.pointerType !== 'touch'; }); document.body.classList.toggle('zeig', !!t); });
  addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') setTimeout(function () { zeiger = null; }, 900); }); document.documentElement.addEventListener('pointerleave', function () { zeiger = null; });
  $('.hero').addEventListener('click', function (e) { if (e.target.closest('a,button')) return; var t = trifft(e.clientX, e.clientY); if (!t) return; Buehne.huepf(t, 1.15); t.dreh -= Math.PI * 2; Ton.huepf(0.8 + hero.indexOf(t) * 0.14); });

  function hin(e) { L.scrollTo(typeof e === 'number' ? e : e.getBoundingClientRect().top + scrollY - (e.dataset.ab ? +e.dataset.ab : 0), ruhig ? { immediate: true, force: true } : { duration: 1.3, force: true, easing: function (t) { return 1 - Math.pow(1 - t, 4); } }); }
  document.addEventListener('click', function (e) { var a = e.target.closest('a[data-hin]'); if (!a) return; e.preventDefault(); if (P) schliesse(); setTimeout(function () { hin(a.dataset.hin === 'oben' ? 0 : $('#' + a.dataset.hin)); }, P ? 560 : 0); });
  $('.zieh').addEventListener('click', function () { rein('kapsel', 1, this); });
  var io = new IntersectionObserver(function (E) { E.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('an'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -12% 0px' }); $$('.probe h2,.tausch h2').forEach(function (e) { io.observe(e); });

  /* ---------- Takt ---------- */
  var alt = 0, zeit = 0, kopf = $('.kopf'), hB = $('.hero__b'), pr = $('.probe__b'), ta = $('.tausch__b'), gestartet = false;
  function takt(now) {
    requestAnimationFrame(takt); L.raf(now); var dt = Math.min(0.045, (now - (alt || now)) / 1000); alt = now; if (document.hidden) return; zeit += dt; var y = scrollY; kopf.classList.toggle('fest', y > vh * 0.06 || !!P); if (!geht) return; cv.style.transform = 'translateY(' + y + 'px)'; Buehne.anfang(dt);
    hero.forEach(function (st, i) { if (!st.da && !(KF && KF.halt) && zeit > 0.25 + i * 0.13) { st.da = true; st.y = ruhig ? 0 : 8; st.v = -8; st.dreh = ruhig ? 0 : -1.6; } });
    var nurP = P && P.art === 'auf' && P.t > 0.8; if (P) { P.t += dt; P.z += ((P.art === 'zu' ? 0 : 1) - P.z) * (1 - Math.exp(-dt * 8)); }
    if (!nurP) {
      Buehne.fenster(hB.getBoundingClientRect(), P ? [] : hero, zeiger, dt); var kh = P ? 0 : 0;
      WAREN.forEach(function (w, i) { if (w.el.hidden || P && P.w === w) return; var r = w.fach.getBoundingClientRect(), st = w.st; if (r.bottom < -40 || r.top > vh + 40) return; if (!st.da && r.top < vh * 0.94) { st.da = true; st.y = ruhig ? 0 : 5 + (i % 4) * 0.9; st.v = -2; } if (!st.da) return; if (st.wart > 0) { st.wart -= dt; return; } st.s += ((P && P.art === 'auf' ? 0 : 1) - st.s) * (1 - Math.exp(-dt * 16)); Buehne.fach(r, w.id, st, dt, P ? null : zeiger, 1, lab); });
      if (!P) { Buehne.tauschen(ta.getBoundingClientRect(), zeiger, dt); }
    }
    if (P) { var st = P.w.st; if (!hand) { st.hv *= Math.exp(-dt * 2.6); st.hand += st.hv * dt; if (Math.abs(st.hv) < 1.6) { var z = Math.round(st.hand / Math.PI / 2) * Math.PI * 2; st.hand += (z - st.hand) * (1 - Math.exp(-dt * 2.4)); } } st.s += (1 - st.s) * (1 - Math.exp(-dt * 14)); Buehne.fach(pB.getBoundingClientRect(), P.w.id, st, dt, hand ? null : zeiger, 1 + 0.12 * P.z, lab * (1 - P.z)); }
    /* Automat */
    if (dr.art === 'selbst') { dr.t += dt / 1.05; var v = dr.d; dr.d = dr.von + (Math.PI * 2 - dr.von) * weich(dr.t); rast(v, dr.d); if (dr.t >= 1) fertig(); } else if (dr.art === 'zurueck') { dr.d *= Math.exp(-dt * 11); if (dr.d < 0.004) { dr.d = 0; dr.art = null; } }
    if (zug) { zug.t += dt; [[0.05, 'roll'], [1.35, 'plopp']].forEach(function (q, j) { if (zug.t > q[0] && zug.laut <= j) { zug.laut = j + 1; Ton[q[1]](); } }); if (zug.t > 1.9 && !zug.ges) { zug.ges = true; erg.textContent = zug.i === 5 ? 'Nummer sechs! Und du hast nur Probe gedreht.' : 'Es wäre ' + EIN[zug.i] + ' gewesen.'; erg.classList.add('an'); } if (zug.zu) { zug.zu += dt; if (zug.zu > 0.36) zug.dann(); } }
    if (!P) { gp = Buehne.probe(pr.getBoundingClientRect(), dr.d, zug, zeiger, dt); griff.style.cssText = gp ? 'visibility:visible;width:' + gp.r * 2 + 'px;height:' + gp.r * 2 + 'px;transform:translate(' + (gp.x - gp.r) + 'px,' + (gp.y - gp.r) + 'px)' : ''; } else griff.style.cssText = '';
    if (kAuf || kDa > 0) { kDa = kAuf ? 0.6 : kDa - dt; if (kInit) { var kb = $('.korb__b'); Buehne.Korb.zeichne(kb.clientWidth, kb.clientHeight, dt); } }
  }
  if (geht) Buehne.warm(); $('.hero h1').classList.add('an'); kEl.inert = true; korbZeigen(); requestAnimationFrame(takt); var w0 = ware(location.hash.slice(1)); if (w0) setTimeout(function () { hin(w0.el); setTimeout(function () { oeffne(w0.id); }, 300); }, 200);
  window.Laden = { L: L, oeffne: oeffne, schliesse: schliesse, korbAuf: korbAuf, rein: rein, dreh: selbst, hin: hin, hero: hero, start: function () { zeit = 0; } };
});
