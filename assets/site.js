/* =====================================================================
   Leinsle Design · Verhalten
   Schwebendes Menü, Mini-Übersicht, Einblendung des Startbereichs.
   Bei „Bewegung reduzieren“ oder ohne Bibliotheken: alles sofort fertig.
   ===================================================================== */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  var motion = !reduce && !!gsap && !!ST;
  if (motion) gsap.registerPlugin(ST);
  var introRunning = root.classList.contains('intro-run');
  var lenis = null;
  /* 26.12.: schwere Szenen in Ruhe vorbereiten, solange niemand scrollt; so hakt es später nicht */
  var warm = window.LeinsleWarm = [], lastMove = 0;
  window.addEventListener('scroll', function () { lastMove = performance.now(); }, { passive: true });
  function warmUp() {
    if (document.hidden || performance.now() - lastMove < 500) { setTimeout(warmUp, 300); return; }
    var f = warm.shift(); if (!f) return;
    try { f(); } catch (e) {}
    setTimeout(warmUp, 350);
  }

  /* ---------- Preise: Weiter geht es erst, wenn der Bon ausgedruckt ist (27.12.) ----------
     kasse.js meldet window.LeinsleBon.da, sobald die Kasse steht, und .fertig nach dem Druck.
     Hoch geht immer, Menü und Seitenübersicht dürfen vorbei. Nach 6 Sekunden ist in jedem Fall frei. */
  var halt = (function () {
    var frei = false, seit = 0, zu = false, ty = 0, trk = $('.pr__trk');
    function y0() { return Math.round(trk.getBoundingClientRect().top + window.scrollY); }
    function gilt() {
      var b = window.LeinsleBon;
      if (reduce || frei || !trk || !b || !b.da || !trk.offsetHeight) return false;
      if (b.fertig || seit && performance.now() - seit > 6000) { frei = true; sperre(false); return false; }
      return true;
    }
    function sperre(an) { if (an === zu) return; zu = an; root.classList.toggle('bon-halt', an); if (an) (function warte() { if (gilt()) requestAnimationFrame(warte); else sperre(false); })(); }
    function da() { if (!seit) seit = performance.now(); }
    window.addEventListener('scroll', function () {
      if (!gilt()) return; var z = y0();
      if (window.scrollY >= z - 1) da();
      if (window.scrollY > z + 1) { if (lenis) { lenis.scrollTo(z, { immediate: true, force: true }); } window.scrollTo(0, z); if (matchMedia('(pointer: coarse)').matches) sperre(true); }
    }, { passive: true });
    window.addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; }, { passive: true });
    window.addEventListener('touchmove', function (e) { if (gilt() && window.scrollY >= y0() - 1 && e.touches[0].clientY < ty && e.cancelable) e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') { if (gilt() && window.scrollY >= y0() - 1) frei = true; return; }
      if (gilt() && window.scrollY >= y0() - 1 && /^(ArrowDown|PageDown|End| )$/.test(e.key) && !e.shiftKey && !/^(INPUT|TEXTAREA|BUTTON|A)$/.test(e.target.tagName)) e.preventDefault();
    });
    return {
      weg: function (y) { if (trk && y > y0() + 1) { frei = true; sperre(false); } },
      rad: function (d) {                                  /* Mausrad: weich bis zur Kasse, dort bleibt es stehen */
        if (d.deltaY <= 0 || !lenis || !/wheel/.test(d.event.type) || d.event.ctrlKey || !gilt()) return true;
        var rest = y0() - lenis.targetScroll; if (d.deltaY <= rest) return true;
        if (rest < 1) { if (d.event.cancelable) d.event.preventDefault(); return false; }
        d.deltaY = rest; return true;
      }
    };
  })();

  /* ---------- Seiten: Start, Impressum, Datenschutz ---------- */
  var pages = $$('[data-page]'), startY = 0;
  function jump(y) {
    if (lenis) lenis.stop();
    window.scrollTo(0, y);
    if (lenis) { lenis.resize(); lenis.start(); }
  }
  function showPage(name, opts) {
    var target = pages.filter(function (p) { return p.dataset.page === name; })[0] || pages[0];
    var changed = target.hidden;
    var fromStart = changed && !pages[0].hidden;
    if (fromStart) startY = window.scrollY;           /* 24.12.: Position merken, „Zurück“ landet wieder dort */
    pages.forEach(function (p) { p.hidden = p !== target; });
    document.title = target.dataset.title || document.title;
    if (changed) {
      jump(target === pages[0] && opts && opts.restore ? startY : 0);
      if (motion) ST.refresh();
      buildMap();
      if (motion && !root.classList.contains('intro-run')) gsap.fromTo(target, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out', clearProps: 'opacity' });
      if (!opts || !opts.silent) { var m = $('#main'); if (m) m.focus({ preventScroll: true }); }
    }
  }
  function glide(t) { return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; }   /* weich los, weich an */
  function scrollToEl(el, instant) {
    if (!el) return;
    if (instant && motion) ST.refresh();
    if (el.id === 'leistungen' && !reduce) el = $('.svc__txt', el);   /* dort steht die Überschrift groß in der Mitte */
    /* Abschnitte, die unter der Bildschirm-Fahrt beginnen: erst nach der Fahrt ankommen */
    var dv = $('.dive'), y = el.getBoundingClientRect().top + window.scrollY;
    if (dv && !dv.classList.contains('no-dive') && dv.offsetHeight > window.innerHeight * 1.5) {
      var dEnd = dv.getBoundingClientRect().top + window.scrollY + dv.offsetHeight - window.innerHeight;
      if (y < dEnd && y > dEnd - dv.offsetHeight) y = dEnd;
    }
    halt.weg(y);
    if (instant) { jump(Math.round(y)); return; }
    if (lenis) lenis.scrollTo(y, { duration: Math.min(2.4, 1.1 + Math.abs(y - window.scrollY) / 3200), easing: glide });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  function route() {
    var h = decodeURIComponent(location.hash.replace('#', ''));
    closeDock();
    if (h === 'impressum' || h === 'datenschutz') { showPage(h); return; }
    showPage('start', { silent: true, restore: !h || h === 'start' });
    if (h && h !== 'start') { var el = document.getElementById(h); if (el) setTimeout(function () { scrollToEl(el, true); }, 60); }
  }
  window.addEventListener('hashchange', route);
  /* Der Browser springt beim Laden selbst noch einmal zum Anker und landet mitten in der Bildschirm-Fahrt: einmal richtigstellen */
  window.addEventListener('load', function () { setTimeout(function () {
    var el = document.getElementById(decodeURIComponent(location.hash.replace('#', '')));
    if (el && !el.closest('[hidden]') && Math.abs(el.getBoundingClientRect().top) < 3) scrollToEl(el, true);
  }, 120); });

  $$('[data-to]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      closeDock();
      var el = document.getElementById(a.dataset.to);
      if ($('[data-page="start"]').hidden) {
        history.pushState(null, '', '#start'); showPage('start', { silent: true });
        requestAnimationFrame(function () { requestAnimationFrame(function () { scrollToEl(el, true); }); });
        return;
      }
      scrollToEl(el);
    });
  });
  $$('[data-home]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      closeDock();
      if ($('[data-page="start"]').hidden) { history.pushState(null, '', '#start'); showPage('start', { silent: true }); return; }
      if (lenis) lenis.scrollTo(0, { duration: Math.min(2.4, 1.1 + window.scrollY / 3200), easing: glide }); else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
  $$('[data-replay]').forEach(function (b) {
    b.addEventListener('click', function () { location.assign(location.pathname + '?intro'); });
  });

  /* ---------- Schwebendes Menü ---------- */
  var dock = $('.dock'), tog = $('.dock__tog'), list = $('.dock__list');
  function openDock() {
    if (motion) { gsap.killTweensOf(list); gsap.set(list, { clearProps: 'all' }); }
    list.hidden = false; tog.setAttribute('aria-expanded', 'true');
    if (motion) gsap.fromTo(list.children, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, ease: 'power3.out' });
  }
  function closeDock() { if (!list || list.hidden || tog.getAttribute('aria-expanded') === 'false') return; tog.setAttribute('aria-expanded', 'false'); if (motion) gsap.to(list, { opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0, marginTop: 0, overflow: 'hidden', duration: 0.28, ease: 'power3.out', onComplete: function () { list.hidden = true; gsap.set(list, { clearProps: 'all' }); } }); else list.hidden = true; }
  tog.addEventListener('click', function () { if (tog.getAttribute('aria-expanded') !== 'true') openDock(); else closeDock(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !list.hidden) { closeDock(); tog.focus(); } });
  document.addEventListener('click', function (e) { if (!dock.contains(e.target)) closeDock(); });
  $$('.dock__list a[href^="#impressum"], .dock__list a[href^="#datenschutz"]').forEach(function (a) { a.addEventListener('click', closeDock); });

  /* Uhrzeit in Frankfurt im Laufband */
  var clocks = $$('[data-clock]');
  function tick() {
    var t;
    try { t = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }).format(new Date()); } catch (e) { t = ''; }
    clocks.forEach(function (c) { c.textContent = t; });
  }
  tick(); setInterval(tick, 15000);

  /* ---------- Mini-Übersicht: echte Abschnitte im Kleinformat ---------- */
  var map = $('.map'), mapPage = $('.map__page'), mapView = $('.map__view'), mapScale = 1;
  function buildMap() {
    if (!map || !map.offsetWidth) return;
    var docH = document.documentElement.scrollHeight;
    mapScale = map.clientWidth / window.innerWidth;
    mapPage.textContent = '';
    $$('[data-tone]').forEach(function (s) {
      if (s.closest('[hidden]') || !s.offsetHeight || s.parentElement.closest('[data-tone]')) return;
      var i = document.createElement('i'); i.dataset.t = s.dataset.tone;
      i.style.top = ((s.getBoundingClientRect().top + window.scrollY) * mapScale) + 'px';
      i.style.height = (s.offsetHeight * mapScale) + 'px';
      mapPage.appendChild(i);
    });
    /* Überschriften als feine Striche, damit man Text erkennt */
    $$('h1, h2, .hero__p, .todo .mono').forEach(function (h) {
      if (h.closest('[hidden]')) return;
      var r = h.getBoundingClientRect(); if (!r.width) return;
      var b = document.createElement('b');
      b.style.top = ((r.top + window.scrollY) * mapScale) + 'px';
      b.style.width = Math.max(8, r.width * mapScale * 0.9) + 'px';
      b.style.color = h.closest('[data-tone="ink"]') ? '#f1eee7' : '#232323';
      mapPage.appendChild(b);
    });
    mapPage.style.height = (docH * mapScale) + 'px';
    mapView.style.height = (window.innerHeight * mapScale) + 'px';
    placeMap();
  }
  function placeMap() {
    if (!map || !map.offsetWidth) return;
    var y = window.scrollY * mapScale, vh = window.innerHeight * mapScale, H = map.clientHeight;
    var total = parseFloat(mapPage.style.height) || 0;
    var shift = total > H ? Math.min(Math.max(0, y + vh / 2 - H / 2), total - H) : 0;
    mapPage.style.transform = 'translateY(' + (-shift) + 'px)';
    mapView.style.transform = 'translateY(' + (y - shift) + 'px)';
  }
  if (map) map.addEventListener('click', function (e) {
    var r = map.getBoundingClientRect();
    var total = parseFloat(mapPage.style.height) || 0;
    var m = /translateY\((-?[\d.]+)px\)/.exec(mapPage.style.transform); var shift = m ? -parseFloat(m[1]) : 0;
    var y = ((e.clientY - r.top + shift) / mapScale) - window.innerHeight / 2;
    y = Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight));
    halt.weg(y);
    if (lenis) lenis.scrollTo(y, { duration: Math.min(2.4, 1.1 + Math.abs(y - window.scrollY) / 3200), easing: glide }); else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    void total;
  });

  function onScroll() { placeMap(); }
  window.addEventListener('scroll', function () { if (!lenis) onScroll(); }, { passive: true });
  var rT = 0;
  window.addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(buildMap, 120); });

  /* ---------- Startbereich: Zeile tippt sich, Überschrift steigt auf ---------- */
  var kicker = $('[data-type]');
  if (kicker && motion) {
    var txt = kicker.textContent; kicker.setAttribute('aria-label', txt); kicker.textContent = '';
    txt.split('').forEach(function (c) { var s = document.createElement('span'); s.className = 'ch'; s.setAttribute('aria-hidden', 'true'); s.textContent = c; kicker.appendChild(s); });
  }
  var heroPlayed = false;
  function playHero() {
    if (heroPlayed) return; heroPlayed = true;
    setTimeout(warmUp, 2100);
    var tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.fromTo('.dock', { y: -14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0)
      .fromTo('.map', { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0.1)
      .set('.hero__k', { opacity: 1 }, 0.15)
      .to('.hero__k .ch', { opacity: 1, duration: 0.01, stagger: 0.018, ease: 'none' }, 0.2)
      .fromTo('.hero__h .ln > span', { yPercent: 105 }, { yPercent: 0, duration: 1.1 }, 0.45)
      .fromTo('.hero__p', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.9 }, 0.75)
      .fromTo('.hero__btns', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.9 }, 0.9);
  }
  function startLenis() {
    if (!motion || lenis || !window.Lenis) return;
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95, virtualScroll: halt.rad });   /* 24.12.: etwas weicher */
    lenis.on('scroll', function () { ST.update(); onScroll(); });
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- 04 Kassenbon: druckt von selbst, Scrollen druckt schneller ----------
     Sobald der Bon zu sehen ist, läuft er Zeile für Zeile aus dem Drucker.
     Scrollen nach unten schiebt zusätzlich nach, rückwärts wird nie gedruckt.
     Zeigt die Maus auf eine Zeile, stehen oben auf dem Bon ihre Phase und ihr Schritt. */
  (function receipt() {
    var bon = $('.bon');
    if (!bon) return;
    var paper = $('.bon__paper', bon), rows = $$('.bn', bon).filter(function (r) { return !r.classList.contains('bn--now'); });
    var reelT = $('[data-reel="t"]', bon), reelO = $('[data-reel="o"]', bon);
    var phEl = $('[data-phase]', bon), stEl = $('[data-phstep]', bon), nowRow = $('.bn--now', bon);
    var mq = window.matchMedia ? matchMedia('(min-width: 1024px)') : { matches: false };
    var TOTAL = $$('[data-step]', bon).length, DUR = 10;   /* Sekunden für den ganzen Bon ohne Scrollen */
    var tops = [], H = 1, row = 21, desk = false, lastIdx = -2, cur = null;
    var q = 0, run = false, raf = 0, lastT = 0, lastY = window.scrollY, hov = -1, shown = '';
    /* Phase und Schritt jeder Zeile */
    var phase = [], step = [], p = '';
    rows.forEach(function (r, i) {
      if (r.classList.contains('bn--ph')) p = r.firstElementChild.textContent;
      phase[i] = r.closest('.bn__box') ? '' : p;
      step[i] = parseInt(r.getAttribute('data-step'), 10) || 0;
    });
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function setCount(n) { reelT.style.setProperty('--v', Math.floor(n / 10)); reelO.style.setProperty('--v', n); }
    function setNow(ph, n, live) {
      var txt = (ph || 'DRUCKT') + '|' + n + '|' + live;
      if (txt === shown) return; shown = txt;
      phEl.textContent = ph || (q >= 1 ? 'ALLE PHASEN' : 'DRUCKT …');
      stEl.textContent = 'SCHRITT ' + pad(n) + '/' + TOTAL;
      nowRow.classList.toggle('is-hov', !live);
    }
    if (reduce) { setCount(TOTAL); setNow('ALLE PHASEN', TOTAL, true); return; }
    bon.classList.add('is-run');

    function measure() {
      desk = mq.matches;
      if (desk) {
        var lines = rows.length + 5;                         /* der ganze Bon passt zwischen Navigation und Drucker */
        row = Math.max(16, Math.min(30, (window.innerHeight - 200) / lines));
      } else row = window.innerWidth < 420 ? 19 : 21;
      bon.style.setProperty('--row', row.toFixed(2) + 'px');
      bon.style.removeProperty('--q');
      H = paper.offsetHeight || 1;
      var pt = paper.getBoundingClientRect().top;
      tops = rows.map(function (r) { return r.getBoundingClientRect().bottom - pt; });
      lastIdx = -2; render();
    }
    /* Wo steht man? 1 = Bon ist da und darf drucken, 0 = noch nicht, -1 = weit davor (zurücksetzen) */
    function zone() {
      var r = bon.getBoundingClientRect(), vh = window.innerHeight;
      if (desk) { var y = -r.top; return y >= vh * 1.08 ? 1 : (y < vh * 0.5 ? -1 : 0); }
      var pr = paper.getBoundingClientRect();
      return pr.top < vh * 0.85 && r.bottom > 0 ? 1 : (r.top > vh ? -1 : 0);
    }
    function render() {
      bon.style.setProperty('--q', q.toFixed(4));
      var edge = q * H + row * 0.35, n = 0, idx = -1;
      for (var i = 0; i < rows.length; i++) {
        if (tops[i] <= edge) { if (step[i]) n++; if (!rows[i].classList.contains('bn--gap')) idx = i; }
      }
      var x = q * rows.length / 3;
      bon.style.setProperty('--sw', (1 - Math.abs((x % 2) - 1)).toFixed(3));
      bon.style.setProperty('--hv', q > 0 && q < 1 ? 1 : 0);
      if (q >= 1) idx = -1;
      if (hov >= 0 && tops[hov] <= edge) idx = hov;
      if (idx !== lastIdx) {
        if (cur) cur.classList.remove('is-cur');
        cur = idx >= 0 ? rows[idx] : null;
        if (cur) cur.classList.add('is-cur');
        lastIdx = idx;
      }
      if (hov >= 0) { setCount(step[hov] || n); setNow(phase[hov] || 'AUFSTELLUNG', step[hov] || n, false); }
      else { setCount(n); setNow(q >= 1 ? 'ALLE PHASEN' : (idx >= 0 ? phase[idx] : ''), n, true); }
    }
    function tick(now) {
      raf = 0;
      var dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
      if (run && q < 1) { q = Math.min(1, q + dt / DUR); render(); }
      if (run && q < 1 && !document.hidden) raf = requestAnimationFrame(tick); else lastT = 0;
    }
    function check() {
      var z = zone(), y = window.scrollY, dy = y - lastY; lastY = y;
      if (z === -1 && q > 0) { q = 0; hov = -1; render(); }
      var was = run; run = z === 1;
      /* Scrollen schiebt nach; Sprünge (Anker, Übersicht) zählen nicht */
      if (was && run && dy > 0 && q < 1) { q = Math.min(1, q + Math.min(0.12, dy / (window.innerHeight * 1.1))); render(); }
      if (run && q < 1 && !raf) raf = requestAnimationFrame(tick);
    }
    var sT = 0;
    window.addEventListener('scroll', function () { if (!sT) sT = requestAnimationFrame(function () { sT = 0; check(); }); }, { passive: true });
    document.addEventListener('visibilitychange', check);

    /* Maus auf einer Zeile: Phase und Schritt oben anzeigen */
    rows.forEach(function (r, i) {
      if (r.classList.contains('bn--gap')) return;
      r.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; hov = i; render(); });
    });
    paper.addEventListener('pointerleave', function () { if (hov < 0) return; hov = -1; render(); });

    var rz = 0;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(measure, 150); });
    measure(); check();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  })();  /* ---------- 05 Leistungen: Buchstabenfeld, Hammer aus Zeichen, ausgefranste Kanten ----------
     Das Hammer-Modell aus dem Intro wird klein und unsichtbar gerendert.
     Seine Helligkeit entscheidet, wie hell jedes Zeichen im Raster leuchtet.
     Maus: Die Figur weicht um den Zeiger aus. Klick: Alle Zeichen würfeln kurz durcheinander. */
  (function letters() {
    var sec = $('.svc');
    if (!sec) return;
    var stick = $('.svc__stick', sec), cv = $('.svc__c', sec), tip = $('.svc__tip', sec), sqs = $$('.svc__sq', sec), sq = sqs[0];
    var seams = $$('.seam', document), counts = $$('[data-count]', sec);
    var ctx = cv.getContext('2d');
    var mq = window.matchMedia ? matchMedia('(min-width: 1024px)') : { matches: false };
    var NIGHT = '#1b1b1b', PAPER = '#f1eee7', INK = '#232323', CODE = '#020c06', WHITE = '#ffffff';   /* Leistungen (23.12.): grüner Ziffernraum wie die Spirale */
    /* Leistungen (Vorschlag B, gewählt 21.12.): Feld und Hammer gedimmt, damit die Texte führen */
    var DIM = 1, FIGA = 0.8;
    sec.classList.add('svc--b');
    /* Die Leistung in der Lesezeile ist hell, die anderen treten zurück */
    if ('IntersectionObserver' in window && !reduce) {
      var items = $$('.svc__i', sec);
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) items.forEach(function (x) { x.classList.toggle('is-on', x === e.target); }); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      items.forEach(function (it) { io.observe(it); });
    }

    /* Vier Leistungen rund um die Website: erscheinen allein durchs Scrollen. Danach Geeks, dann Apps */
    var want = 0, tint = 0, lt = $('.lt', sec), lis = $$('.lt__i', sec), geek = $('.lt__g', sec), app = $('.ap', sec), auf = -1;
    if (!reduce) sec.classList.add('lt--an');
    var txt = $('.svc__txt', sec), LEER = 6, wann = 0, nach = 0;
    function lage() {
      var ih = window.innerHeight, r = lt.getBoundingClientRect(), i = Math.max(0, Math.min(lis.length - 1, Math.floor(-r.top / Math.max(1, r.height - ih) * lis.length)));
      if (reduce) i = 0; else {
        var tr = txt.getBoundingClientRect(), p = Math.max(0, Math.min(1, (-tr.top / Math.max(1, tr.height - ih) - 0.1) / 0.74));
        txt.classList.toggle('is-da', p > 0.78);
        if (r.top > ih * 0.4) i = -1;
      }
      /* Schwungvolles Scrollen überspringt keine Leistung: jede steht mindestens kurz da */
      if (!reduce && i > auf && r.bottom > ih) { if (performance.now() - wann < 420) { clearTimeout(nach); nach = setTimeout(lage, 430); i = auf; } else if (i > auf + 1) { i = auf + 1; clearTimeout(nach); nach = setTimeout(lage, 430); } }
      if (i !== auf) { auf = i; wann = performance.now(); lis.forEach(function (li, j) { li.classList.toggle('is-on', j === i); li.classList.toggle('is-da', j <= i); }); }
      if (!reduce) lt.classList.toggle('is-da', i >= 0);
      var ap = app.getBoundingClientRect().top < ih * 0.5, ge = !ap && geek.getBoundingClientRect().top < ih * 0.5;
      want = ap ? 5 : ge ? 4 : !reduce && r.top > ih * 0.04 ? LEER : i; tint = ap ? 1 : 0; sq = sqs[ap ? 2 : ge ? 1 : 0];   /* der Hammer entsteht erst, wenn „Neue Website“ schon dasteht */
    }
    window.addEventListener('resize', lage);
    lage();

    /* Der Text, aus dem alles besteht: die Inhalte dieser Seite */
    var TEXT = [$('.svc__h', sec).textContent, $('.svc__p', sec).textContent]
      .concat($$('.svc__i', sec).map(function (li) { return li.textContent; }))
      .concat($$('.bn', document).map(function (r) { return r.firstElementChild ? r.firstElementChild.textContent : ''; }))
      .join(' · ').replace(/\s+/g, ' ').toUpperCase() + ' · ';
    var NOISE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#*+=/<>:;.-';
    var GLYPHS = {}, glyphList = [];
    (TEXT + NOISE).split('').forEach(function (ch) { if (!(ch in GLYPHS)) { GLYPHS[ch] = glyphList.length; glyphList.push(ch); } });

    var W = 0, H = 0, dpr = 1, fs = 10, cw = 6, chh = 12, cols = 0, rows = 0;
    var atlas = null, aw = 0, ah = 0;
    var fieldCh, fieldA, figCh, lum, seed, rate, fieldW, sp;
    var gat = null, gw = 0, gh = 0, gox = 0, goy = 0, bgGrad = null;
    var fig = { x0: 0, y0: 0, c: 0, r: 0 };               /* Figurbereich in Zellen */
    var mouse = { x: -1e4, y: -1e4, k: 0, tk: 0 }, burst = -1e4, visible = false, raf = 0, lastR = 0, t0 = performance.now();

    function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

    /* Zeichen einmal vorzeichnen (weiß), danach nur stempeln */
    function buildAtlas() {
      var s = Math.ceil(fs * dpr);
      aw = Math.ceil(cw * dpr); ah = Math.ceil(chh * dpr);
      atlas = document.createElement('canvas');
      atlas.width = aw * glyphList.length; atlas.height = ah * 2;
      var x = atlas.getContext('2d');
      x.font = '400 ' + s + 'px "Geist Mono", ui-monospace, monospace';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = '#fff';
      glyphList.forEach(function (ch, i) { x.fillText(ch, i * aw + aw / 2, ah / 2 + s * 0.05); });
      x.fillStyle = INK;
      glyphList.forEach(function (ch, i) { x.fillText(ch, i * aw + aw / 2, ah + ah / 2 + s * 0.05); });
    }

    /* Grüne Ziffern 0 und 1 mit Leuchten, wie im Tunnel. Zeile 0: grün, Zeile 1: heißer Kern */
    function buildGreen() {
      var s = Math.round(fs * dpr * 1.04), pad = Math.ceil(fs * dpr * 0.42);
      gw = aw + pad * 2; gh = ah + pad * 2; gox = pad; goy = pad;
      gat = document.createElement('canvas'); gat.width = gw * 2; gat.height = gh * 2;
      var x = gat.getContext('2d');
      x.font = '500 ' + s + 'px "Geist Mono", ui-monospace, monospace';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      ['0', '1'].forEach(function (ch, i) {
        var cx = i * gw + gw / 2, cy = gh / 2 + s * 0.05;
        x.shadowColor = 'rgba(0,255,90,0.9)'; x.shadowBlur = pad * 0.9;
        x.fillStyle = '#1fe85c'; x.fillText(ch, cx, cy);
        x.shadowBlur = pad; x.fillStyle = '#29ff69'; x.fillText(ch, cx, cy + gh); x.fillText(ch, cx, cy + gh);
        x.shadowBlur = 0; x.fillStyle = '#d2ffe0'; x.fillText(ch, cx, cy + gh);
      });
      var fr = figRect(), d = Math.hypot(W, H) * dpr;
      var gx = mq.matches ? (fr.x + fr.w * 0.5) * dpr : W * 0.5 * dpr, gy = H * (mq.matches ? 0.5 : 0.62) * dpr;
      bgGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, d * (mq.matches ? 0.55 : 0.7));
      bgGrad.addColorStop(0, '#07291a'); bgGrad.addColorStop(0.42, '#041709'); bgGrad.addColorStop(1, CODE);
    }
    function flip(i, t) { return hash(i + Math.floor(t * rate[i] + seed[i] * 10)) > 0.5 ? 1 : 0; }
    function ggl(x, d, row, alpha, px, py) {
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = alpha;
      x.drawImage(gat, d * gw, row * gh, gw, gh, px - gox, py - goy, gw, gh);
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    }

    function layout() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = stick.clientWidth; H = stick.clientHeight;
      fs = Math.max(mq.matches ? 8.5 : 7.2, Math.min(11, W / 140));
      cw = fs * 0.62; chh = fs * 1.28;
      cols = Math.ceil(W / cw); rows = Math.ceil(H / chh);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var n = cols * rows;
      fieldCh = new Uint16Array(n); fieldA = new Float32Array(n); figCh = new Uint16Array(n); lum = new Float32Array(n); seed = new Float32Array(n);
      rate = new Float32Array(n); fieldW = new Float32Array(n); sp = new Float32Array(n);
      for (var i = 0; i < n; i++) {
        var r = Math.floor(i / cols), c = i % cols;
        /* Feld: der Text läuft zeilenweise, jede Zeile an anderer Stelle */
        fieldCh[i] = GLYPHS[TEXT[(c + r * 37) % TEXT.length]];
        figCh[i] = GLYPHS[TEXT[(c + r * cols) % TEXT.length]];
        seed[i] = hash(i);
        /* Feld: etwa jede zweite Zelle eine Ziffer. Hinter dem Text ruhiger, zum Hammer hin dichter */
        var u = c / cols, wgt = mq.matches ? 0.34 + 0.66 * Math.min(1, Math.max(0, (u - 0.3) / 0.36)) : 0.55;
        fieldW[i] = wgt; rate[i] = 0.02 + hash(i * 3.1) * 0.16; sp[i] = hash(i * 5.3);
        fieldA[i] = (seed[i] < 0.48 ? 0 : 0.05 + hash(i + 7) * 0.11) * wgt * DIM;
      }
      buildAtlas(); buildGreen();
      drawSeams();
      if (gl) gl.grid();
      sizeFigure();
      render(true);
    }

    /* Figurbereich: Desktop rechts im stehenden Hintergrund, Handy im Quadrat unter der Liste */
    var gl = null;
    /* 4×4-Rastermatrix: Schwellen 0,06 … 0,9 */
    var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (b) { return 0.06 + b / 15 * 0.84; });
    function figRect() {
      if (mq.matches) return { x: W * 0.5, y: 0, w: W * 0.5, h: H };   /* rechte Hälfte, damit kein Text über dem Hammer liegt */
      var b = sq.getBoundingClientRect(), s = stick.getBoundingClientRect();
      return { x: b.left - s.left, y: b.top - s.top, w: b.width, h: b.height };
    }
    function sizeFigure() {
      var r = figRect();
      fig.c = Math.max(8, Math.round(r.w / cw)); fig.r = Math.max(8, Math.round(r.h / chh));
      if (gl) gl.size(fig.c * 2, fig.r * 2, (fig.c * cw) / (fig.r * chh));
    }
    function placeFigure() {
      var r = figRect();
      fig.x0 = Math.round(r.x / cw); fig.y0 = Math.round(r.y / chh);
    }

    /* ---------- Hammer und Ziffernfeld auf der Grafikkarte (26.12.) ----------
       Der Hammer wird klein gerendert, jede Zelle liest dort ihre Helligkeit ab.
       Volle Bildrate, und die Ziffern blenden weich ein und aus, statt zu springen. */
    function startGL() {
      if (gl || gl === false) return;
      gl = false;
      try {
        if (!window.THREE) {
          var src = document.getElementById('three-src');
          if (src && (src.nextSibling || document.readyState !== 'loading')) { var sc = document.createElement('script'); sc.textContent = src.textContent; document.head.appendChild(sc); src.remove(); }
        }
        var THREE = window.THREE;
        if (!THREE || !window.LeinsleHammerModel) { if (document.readyState === 'loading') { gl = null; document.addEventListener('DOMContentLoaded', startGL, { once: true }); } return; }   /* Bibliothek noch nicht geladen: später erneut */
        var canvas = document.createElement('canvas'); canvas.className = 'svc__c';
        var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false });
        if (!renderer.capabilities.isWebGL2) { renderer.dispose(); return; }
        renderer.setPixelRatio(1); renderer.autoClear = false;
        var scene = new THREE.Scene();
        var cam = new THREE.PerspectiveCamera(26, 1, 1, 400);
        cam.position.set(0, 0, 105);
        var key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(-40, 55, 70); scene.add(key);
        var rim = new THREE.DirectionalLight(0xffffff, 2.2); rim.position.set(70, 20, -30); scene.add(rim);
        scene.add(new THREE.AmbientLight(0xffffff, 0.14));
        var steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 0.25, roughness: 0.38 });
        var bright = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.15, roughness: 0.25 });
        var wood = new THREE.MeshStandardMaterial({ color: 0x8d7a66, metalness: 0, roughness: 0.62 });
        var model = window.LeinsleHammerModel(THREE, { steelDark: steel, steelBright: bright, wood: wood });
        model.position.x = -33; model.scale.set(1, 2.1, 2.1);   /* Kopf im Drehpunkt, etwas kräftiger, damit er neben den anderen Figuren gleich schwer wirkt */
        var spin = new THREE.Group(); spin.add(model);
        var tilt = new THREE.Group(); tilt.add(spin); tilt.rotation.z = Math.PI / 2 - 0.16; tilt.position.set(0, 2.6, 0); scene.add(tilt);

        /* Zu jeder Leistung ein eigenes Werkzeug. Alle werden wie der Hammer nur als Helligkeit gelesen */
        var grau = new THREE.MeshStandardMaterial({ color: 0x3b3b3b, metalness: 0.2, roughness: 0.6 }), glas = new THREE.MeshBasicMaterial({ color: 0x505050 }), weiss = new THREE.MeshBasicMaterial({ color: 0xf4f4f4 }), matt = new THREE.MeshBasicMaterial({ color: 0x8c8c8c });
        function teil(g, m, x, y, z, p) { var o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; }
        function platte(w, h, r, d) { var s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); var g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -d / 2); return g; }
        function neu() { var g = new THREE.Group(); g.visible = false; scene.add(g); return g; }
        /* Überarbeitung: Farbroller */
        var ro = neu(), roi = new THREE.Group(); ro.add(roi); teil(new THREE.CylinderGeometry(2.5, 2.5, 11.5, 40).rotateZ(Math.PI / 2), bright, -0.6, 4.4, 0, roi); [-6.5, 5.3].forEach(function (x) { teil(new THREE.CylinderGeometry(1.5, 1.5, 0.5, 24).rotateZ(Math.PI / 2), grau, x, 4.4, 0, roi); });
        var bg = new THREE.CurvePath(), pk = [[5.4, 4.4], [7.4, 4.4], [7.4, -0.2], [0, -0.2], [0, -2.6]].map(function (p) { return new THREE.Vector3(p[0], p[1], 0); }); for (var pi = 0; pi < 4; pi++) { bg.add(new THREE.LineCurve3(pk[pi], pk[pi + 1])); teil(new THREE.SphereGeometry(0.42, 14, 10), steel, pk[pi + 1].x, pk[pi + 1].y, 0, roi); teil(new THREE.TubeGeometry(new THREE.LineCurve3(pk[pi], pk[pi + 1]), 1, 0.42, 12), steel, 0, 0, 0, roi); }
        teil(new THREE.CylinderGeometry(0.85, 1.15, 6, 24), wood, 0, -5.4, 0, roi); teil(new THREE.SphereGeometry(1.15, 20, 14), wood, 0, -8.3, 0, roi); roi.position.y = 1.2; roi.scale.setScalar(0.92);
        /* SEO: Lupe */
        var lu = neu(), lui = new THREE.Group(); lu.add(lui); teil(new THREE.TorusGeometry(4.5, 0.8, 18, 64), bright, 0, 0, 0, lui); teil(new THREE.CircleGeometry(4.2, 48), glas, 0, 0, 0, lui); teil(new THREE.CylinderGeometry(0.6, 0.6, 1.6, 20), steel, 0, -5.7, 0, lui); teil(new THREE.CylinderGeometry(0.95, 1.15, 6.4, 24), wood, 0, -9.4, 0, lui); lui.rotation.z = 0.72; lui.position.set(-2.4, 2.6, 0);
        /* Betreuung: Schraubenschlüssel */
        var ws = neu(), wsi = new THREE.Group(); ws.add(wsi); (function () {
          var s = new THREE.Shape(), cy = 5.4, R = 3.3, an = Math.asin(1.15 / R); s.moveTo(-1.15, -6); s.lineTo(-1.15, cy - R * Math.cos(an)); s.absarc(0, cy, R, -Math.PI / 2 - an, Math.PI / 2 + 0.44 - Math.PI * 2, true); s.lineTo(-1.4, cy - 0.3); s.lineTo(0, cy - 1.2); s.lineTo(1.4, cy - 0.3); s.absarc(0, cy, R, Math.PI / 2 - 0.44, -Math.PI / 2 + an, true); s.lineTo(1.15, -6);
          var o = { depth: 1.1, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.2, bevelSegments: 3, curveSegments: 28 }; teil(new THREE.ExtrudeGeometry(s, o), steel, 0, 0, -0.55, wsi);
          var q = new THREE.Shape(), l = new THREE.Path(); q.absarc(0, -7, 2.5, 0, Math.PI * 2); l.absarc(0, -7, 1.2, 0, Math.PI * 2, true); q.holes.push(l); teil(new THREE.ExtrudeGeometry(q, o), bright, 0, 0, -0.55, wsi); })(); wsi.position.y = 0.5; wsi.scale.setScalar(0.92);
        /* Für die Geeks: </> */
        var co = neu(); [[-6.4, 1], [6.4, -1]].forEach(function (c) { [-1, 1].forEach(function (s) { teil(new THREE.BoxGeometry(5.6, 1.35, 1.6), bright, c[0] + c[1] * 1.6, s * 1.85, 0, co).rotation.z = s * c[1] * 0.86; }); }); teil(new THREE.BoxGeometry(1.35, 11, 1.6), steel, 0, 0, 0, co).rotation.z = -0.3;
        /* Apps: Handy mit Symbolen */
        var ha = neu(); teil(platte(8.4, 16.4, 1.5, 0.9), steel, 0, 0, 0, ha); teil(platte(7.5, 15.5, 1.1, 0.1), new THREE.MeshBasicMaterial({ color: 0x1c1c1c }), 0, 0, 0.62, ha); teil(platte(2.2, 0.55, 0.27, 0.05), matt, 0, 6.8, 0.8, ha);
        for (var hi = 0; hi < 12; hi++) teil(platte(1.55, 1.55, 0.4, 0.2), weiss, (hi % 3 - 1) * 2.2, 4.8 - Math.floor(hi / 3) * 2.3, 0.85, ha); teil(platte(6.2, 1.7, 0.6, 0.1), glas, 0, -5.9, 0.8, ha);
        var DING = [
          [tilt, 'HAMMER', function (t) { spin.rotation.x = 1.75 + Math.sin(t * 0.45) * 0.4; spin.rotation.y = 0; }],
          [ro, 'FARBROLLER', function (t) { ro.rotation.set(0.1, Math.sin(t * 0.5) * 0.45, -0.22 + Math.sin(t * 0.37) * 0.06); ro.position.y = Math.sin(t * 0.9) * 0.35; }],
          [lu, 'LUPE', function (t) { lu.rotation.set(Math.sin(t * 0.6) * 0.16, Math.sin(t * 0.45) * 0.4, 0); lu.position.set(Math.cos(t * 0.7) * 0.6, Math.sin(t * 0.7) * 0.6, 0); }],
          [ws, 'SCHRAUBENSCHLÜSSEL', function (t) { ws.rotation.set(0, Math.sin(t * 0.4) * 0.45, -0.55 + Math.sin(t * 0.8) * 0.16); }],
          [co, 'CODE', function (t) { co.rotation.set(Math.sin(t * 0.5) * 0.12, Math.sin(t * 0.42) * 0.5, 0); }],
          [ha, 'HANDY', function (t) { ha.rotation.set(0.05, Math.sin(t * 0.45) * 0.5 - 0.1, 0.08); }]];
        /* Alle Figuren füllen dasselbe Quadrat und stehen genau in der Mitte */
        DING.forEach(function (d) {
          d[2](0); d[0].visible = true; var hu = new THREE.Group(); scene.remove(d[0]); hu.add(d[0]); hu.updateMatrixWorld(true);
          var b = new THREE.Box3(), v = new THREE.Vector3();
          d[0].traverse(function (o) { if (!o.isMesh) return; var p = o.geometry.attributes.position; for (var k = 0; k < p.count; k++) b.expandByPoint(v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld)); });
          var g = b.getSize(new THREE.Vector3()), m = b.getCenter(new THREE.Vector3()), s = 14.5 / Math.max(g.x, g.y);
          hu.scale.setScalar(s); hu.position.copy(m).multiplyScalar(-s); scene.add(hu); d[0].visible = false;
        });
        DING.push([neu(), '', function () {}]);   /* noch keine Figur */
        var jetzt = want, vor = want, wk = 1, lt0 = 0;
        function zeig(i, t, ziel) { DING.forEach(function (d, j) { d[0].visible = j === i; }); DING[i][2](t); renderer.setRenderTarget(ziel); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); }

        var V2 = function () { return new THREE.Vector2(1, 1); };
        var U = { hm: { value: null }, h2: { value: null }, mk: { value: 1 }, tn: { value: 0 }, ed: { value: 0 }, at: { value: null }, res: { value: V2() }, cs: { value: V2() }, gs: { value: V2() }, pad: { value: 0 }, cols: { value: 1 }, fig: { value: new THREE.Vector4() },
          bay: { value: BAYER }, t: { value: 0 }, mo: { value: new THREE.Vector4() }, be: { value: 1 }, gc: { value: V2() }, gd: { value: new THREE.Vector2(1, 0.42) } };
        var out = new THREE.Scene(), oc = new THREE.Camera();
        var back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false,
          vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
          fragmentShader: 'uniform vec2 gc, gd, res; void main(){ float r = distance(vec2(gl_FragCoord.x, res.y - gl_FragCoord.y), gc) / gd.x; vec3 a = vec3(.0275, .161, .102), b = vec3(.0157, .0902, .0353), c = vec3(.0078, .047, .0235);' +
            'vec3 o = r < gd.y ? mix(a, b, r / gd.y) : mix(b, c, min(1., (r - gd.y) / (1. - gd.y))); o += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.55) - .5) / 220.; gl_FragColor = vec4(o, 1.); }' }));
        back.frustumCulled = false; back.renderOrder = 0; out.add(back);
        var gm = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
          vertexShader: ['attribute vec4 aS; attribute float aP; uniform sampler2D hm, h2; uniform float mk, ed; float hell(vec4 m){ return min(1., pow(dot(m.rgb, vec3(.3, .59, .11)), 1.45) * 1.15) * smoothstep(.1, .5, m.a); } uniform vec2 res, cs, gs; uniform float pad, cols, t, be, bay[16]; uniform vec4 fig, mo; varying vec2 vU, vE; varying vec3 vD;',
            'float h1(float n){ return fract(sin(n * 127.1 + 311.7) * 43758.5453); }',
            'void main(){ float id = float(gl_InstanceID), c = mod(id, cols), r = floor(id / cols), v = 0., blitz = 0.; vec2 f = (vec2(c, r) + .5 - fig.xy) / fig.zw;',
            '  if (f.x > 0. && f.x < 1. && f.y > 0. && f.y < 1.) { vec2 hu = vec2(f.x, 1. - f.y); v = hell(texture2D(hm, hu)); if (mk < 1.) { float w2 = hell(texture2D(h2, hu)), tt = aS.x * .5 + f.y * .4; blitz = (1. - smoothstep(0., .09, abs(mk - tt))) * smoothstep(.02, .2, max(v, w2)); v = mk > tt ? v : w2; } v *= mix(1., smoothstep(1., .84, f.y), ed); }',
            '  float b = bay[int(mod(r, 4.)) * 4 + int(mod(c, 4.))], w = smoothstep(b - .045, b + .045, v) * smoothstep(.01, .04, v);',
            '  float q = t * aS.w * .8 + aS.x * 10., fl = floor(q), sd = aS.x * 917.; vec3 d = vec3(step(.5, h1(sd + fl - 1.)), step(.5, h1(sd + fl)), smoothstep(0., .3 * aS.w, q - fl));',
            '  float p = fract(t * .045 + aP), sp = p < .012 && aS.y > 0. ? smoothstep(0., .001, p) * (1. - p / .012) : 0.;',      /* vereinzelt leuchtet eine Ziffer auf und verglimmt */
            '  float dd = distance((vec2(c, r) + .5) * cs, mo.xy) / mo.w, fa = (.32 + .68 * v) * ' + FIGA.toFixed(2) + ' * (dd < 1. ? 1. - mo.z * (1. - dd * dd * dd) : 1.);',
            '  float a = mix(aS.y + sp * .34 * aS.z, fa, w), hot = mix(sp, smoothstep(.5, .7, v), w);',
            '  if (be < 1. && aS.x > be) { float n = step(.5, h1(sd + floor(t * 22.))); d = vec3(n, n, 1.); hot = step(.02, v); a = max(a, mix(.24, .95, hot) * (1. - be)); }',
            '  if (blitz > .01) { float n = step(.5, h1(sd + floor(t * 24.))); d = vec3(n, n, 1.); a = max(a, blitz * .8); hot = max(hot, blitz); }',
            '  if (a < .012) { gl_Position = vec4(2., 2., 2., 1.); return; }',
            '  vU = vec2(uv.x, 1. - uv.y); vD = d; vE = vec2(min(a, 1.), clamp(hot, 0., 1.)); vec2 o = vec2(c, r) * cs - pad + vU * gs;',
            '  gl_Position = vec4(o.x / res.x * 2. - 1., 1. - o.y / res.y * 2., 0., 1.); }'].join('\n'),
          fragmentShader: ['uniform sampler2D at; uniform float tn; varying vec2 vU, vE; varying vec3 vD;',
            'vec3 g(float d, float r){ vec4 c = texture2D(at, vec2((vU.x + d) * .5, 1. - (vU.y + r) * .5)); return c.rgb * c.a; }',
            'void main(){ float al = vE.x, h = vE.y; vec3 a = mix(g(vD.x, 0.), g(vD.y, 0.), vD.z); if (h > .01) a = mix(a, mix(g(vD.x, 1.), g(vD.y, 1.), vD.z), min(h, 1.)); a = mix(a, vec3(dot(a, vec3(.25, .7, .15))) * vec3(1., .955, .87), tn); gl_FragColor = vec4(a * al, 1.); }'].join('\n') });
        var cells = null, plane = new THREE.PlaneGeometry(1, 1), rt = null, rt2 = null, stale = true, tw = 0, th = 0;
        gl = {
          grid: function () {                       /* neue Größe: Raster, Zeichenvorlage und Verlauf übernehmen */
            renderer.setSize(cv.width, cv.height, false);
            var n = cols * rows, S = new Float32Array(n * 4);
            for (var i = 0; i < n; i++) { S[i * 4] = seed[i]; S[i * 4 + 1] = fieldA[i]; S[i * 4 + 2] = fieldW[i]; S[i * 4 + 3] = rate[i]; }
            var g = new THREE.InstancedBufferGeometry(); g.index = plane.index; g.attributes.position = plane.attributes.position; g.attributes.uv = plane.attributes.uv; g.instanceCount = n;
            g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(sp), 1));
            if (cells) { cells.geometry.dispose(); cells.geometry = g; } else { cells = new THREE.Mesh(g, gm); cells.frustumCulled = false; cells.renderOrder = 1; out.add(cells); }
            if (U.at.value) U.at.value.dispose();
            var tx = new THREE.CanvasTexture(gat); tx.generateMipmaps = false; tx.minFilter = tx.magFilter = THREE.LinearFilter; U.at.value = tx;
            U.res.value.set(cv.width, cv.height); U.cs.value.set(cw * dpr, chh * dpr); U.gs.value.set(gw, gh); U.pad.value = gox; U.cols.value = cols;
            var fr = figRect(), dk = mq.matches; U.gc.value.set(dk ? (fr.x + fr.w * 0.5) * dpr : W * 0.5 * dpr, H * (dk ? 0.5 : 0.62) * dpr); U.gd.value.set(Math.hypot(W, H) * dpr * (dk ? 0.55 : 0.7), 0.42);
          },
          size: function (w, h, aspect) {
            tw = w; th = h; stale = true;
            if (rt) { rt.dispose(); rt2.dispose(); } rt2 = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); U.h2.value = rt2.texture; U.ed.value = mq.matches ? 0 : 1;
            rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); U.hm.value = rt.texture;
            cam.aspect = aspect;
            cam.position.z = aspect < 0.9 ? 40 / Math.max(0.55, aspect) : 38;   /* Hammer füllt den Bereich: Abstand nach Seitenverhältnis */
            cam.updateProjectionMatrix();
          },
          draw: function (t, now) {
            var dt = Math.min(0.4, Math.max(0, t - lt0)); lt0 = t;
            if (reduce) { jetzt = want; wk = 1; U.tn.value = tint; }
            if (wk < 1) wk = Math.min(1, wk + dt * (want === jetzt ? 1.15 : 2.6)); else if (want !== jetzt) { vor = jetzt; jetzt = want; wk = 0; stale = true; }
            U.mk.value = wk < 1 ? wk * wk * (3 - 2 * wk) : 1; U.tn.value += (tint - U.tn.value) * (1 - Math.exp(-dt * 3.5));
            zeig(jetzt, t, rt); if (wk < 1) zeig(vor, t, rt2);
            if (stale) { stale = false; this.count(); }
            U.t.value = t; U.fig.value.set(fig.x0, fig.y0, fig.c, fig.r); U.mo.value.set(mouse.x * dpr, mouse.y * dpr, mouse.k, Math.min(W, H) * 0.11 * dpr); U.be.value = Math.min(1, (now - burst) / 1100);
            renderer.clear(); renderer.render(out, oc);
          },
          count: function () {                      /* leuchtende Zeichen einmal zählen; die Zahl steht danach ruhig */
            var buf = new Uint8Array(tw * th * 4), n = 0; renderer.readRenderTargetPixels(rt, 0, 0, tw, th, buf);
            for (var y = 0; y < fig.r; y++) for (var x = 0; x < fig.c; x++) {
              if (fig.x0 + x >= cols || fig.y0 + y >= rows && mq.matches) continue;
              var s = 0; for (var k = 0; k < 4; k++) { var o = ((th - 1 - (y * 2 + (k >> 1))) * tw + x * 2 + (k & 1)) * 4; s += buf[o] * 0.3 + buf[o + 1] * 0.59 + buf[o + 2] * 0.11; }
              if (Math.min(1, Math.pow(s / 1020, 1.45) * 1.15) > BAYER[((fig.y0 + y) & 3) * 4 + ((fig.x0 + x) & 3)]) n++;
            }
            var txt = n.toLocaleString('de-DE'); counts.forEach(function (el) { el.textContent = txt; }); $$('[data-was]', sec).forEach(function (el) { el.textContent = DING[jetzt][1]; });
          }
        };
        canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = false; canvas.remove(); cv.style.display = ''; render(); });
        gl.grid(); sizeFigure(); placeFigure();
        stick.insertBefore(canvas, cv); cv.style.display = 'none';
      } catch (e) { gl = false; cv.style.display = ''; if (window.console) console.warn('Leistungen ohne 3D:', e); }
    }

    /* ---------- Zeichnen ---------- */
    function render(force) {
      var now = performance.now(), t = reduce ? 6 : (now - t0) / 1000;
      placeFigure();
      if (gl === null && visible && document.readyState !== 'loading') startGL();
      var md = Math.min(0.05, (now - (lastR || now)) / 1000); lastR = now; mouse.k += (mouse.tk - mouse.k) * (1 - Math.exp(-md * 9));
      if (gl) { gl.draw(reduce ? 1.4 : t, now); return; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = bgGrad || CODE; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.globalCompositeOperation = 'lighter';
      var R = Math.min(W, H) * 0.11, mx = mouse.x / cw, my = mouse.y / chh;
      var be = (now - burst) / 1100;
      var n = cols * rows, i, c, r, a, g, v, dx, dy, row, p, sw = cw * dpr, sh = chh * dpr;
      for (i = 0; i < n; i++) {
        v = lum[i];
        c = i % cols; r = (i - c) / cols; row = 0;
        if (v > 0.02 && v > BAYER[(r & 3) * 4 + (c & 3)]) {
          a = (0.32 + 0.68 * v) * FIGA; g = flip(i, t * 0.6); row = v > 0.6 ? 1 : 0;
          if (mouse.k > 0.01) {
            dx = (c - mx) * cw; dy = (r - my) * chh;
            var d = Math.sqrt(dx * dx + dy * dy) / R;
            if (d < 1) a *= 1 - mouse.k * (1 - d * d * d);
          }
        } else {
          a = fieldA[i];
          if (a === 0 && be >= 1) continue;
          g = flip(i, t);
          if (!reduce && a > 0) { p = (t * 0.045 + sp[i]) % 1; if (p < 0.01) { a += (1 - p / 0.01) * 0.3 * fieldW[i]; row = 1; } }   /* vereinzelt leuchtet eine Ziffer auf und verglimmt */
        }
        if (be < 1 && seed[i] > be) {                      /* Klick: kurz würfeln */
          g = Math.random() < 0.5 ? 0 : 1; row = v > 0.02 ? 1 : 0;
          a = Math.max(a, (v > 0.02 ? 0.95 : 0.24) * (1 - be));
        }
        if (a < 0.015) continue;
        ctx.globalAlpha = a > 1 ? 1 : a;
        ctx.drawImage(gat, g * gw, row * gh, gw, gh, c * sw - gox, r * sh - goy, gw, gh);
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }

    function frame(now) {
      raf = 0;
      if (gl || now - lastR > 31) render();                 /* ohne Grafikkarte reichen rund 30 Bilder pro Sekunde */
      if (visible && !document.hidden && !reduce) raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf && visible && !document.hidden && !reduce) raf = requestAnimationFrame(frame); }

    /* ---------- Ausgefranste Kanten oben (Papier → Nacht) und unten (Nacht → Papier) ---------- */
    function noise1(x, s) {
      var i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
      return hash(i * 1.37 + s) * (1 - u) + hash((i + 1) * 1.37 + s) * u;
    }
    /* Die Kante ist fast gerade. Darüber liegt ein schmales Band aus Wortfetzen:
       dunkle Blöcke mit hellen Buchstaben, dunkler Text auf Papier, darüber vereinzelte Zeichen.
       Darunter ein, zwei Zeilen hellerer Text, dann das ruhige Feld. */
    function drawSeams() {
      seams.forEach(function (cvs, si) {
        var w = cvs.clientWidth, h = cvs.clientHeight;
        if (!w || !h) return;
        cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
        var x = cvs.getContext('2d'), code = true, bin = true, LIGHT = PAPER;   /* oben Start, unten Preise: beide Papier (25.12.) */   /* alle Kanten aus grünen Ziffern (23.12.) */
        var sc = Math.ceil(w / cw), sr = Math.ceil(h / chh), top = cvs.classList.contains('seam--top');
        var edge = (top ? Math.round(sr * 0.66) : 2);     /* erste dunkle Zeile (oben) bzw. letzte (unten) */
        var cwp = Math.ceil(cw * dpr), chp = Math.ceil(chh * dpr), rnd = 9 + si * 77;
        function rand() { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; }
        function glyph(gi, light, alpha, px, py) {
          x.globalAlpha = alpha;
          x.drawImage(atlas, gi * aw, light ? 0 : ah, aw, ah, px, py, aw, ah);
          x.globalAlpha = 1;
        }
        for (var r = 0; r < sr; r++) {
          /* d > 0: Zeilen auf der Papierseite (Abstand zur Kante), d <= 0: Nachtseite */
          var d = top ? edge - r : r - edge;
          var py = r * chh * dpr;
          if (code && d <= 0) x.clearRect(0, py, cvs.width, chp + 1); else { x.fillStyle = d > 0 ? LIGHT : NIGHT;
          x.fillRect(0, py, cvs.width, chp + 1); }
          var pBlock = d > 0 ? (d <= 3 ? 0.34 / d : 0) : 0;
          var pText = d > 0 ? (d <= 3 ? 0.3 : d <= 6 ? 0.1 / (d - 2) : d <= 11 ? 0.012 : 0) : (d >= -1 ? 0.22 : 0);
          if (!top && (r + 1) * chh > h) pText = 0;             /* keine angeschnittene letzte Zeile */
          var pPaper = d === 0 || d === -1 ? 0.012 : 0;
          var c = 0;
          while (c < sc) {
            var u = rand(), len;
            var px = c * cw * dpr;
            if (u < pBlock) {                                 /* dunkler Block, helle Buchstaben */
              len = 2 + Math.floor(rand() * 12);
              for (var k = 0; k < len && c < sc; k++, c++) {
                px = c * cw * dpr;
                x.fillStyle = code ? CODE : NIGHT; x.fillRect(px, py, cwp, chp);
                if (rand() > 0.22) { if (bin) ggl(x, rand() < 0.5 ? 0 : 1, 1, 0.85, px, py); else glyph(GLYPHS[TEXT[(c * 3 + r * 41 + si) % TEXT.length]], true, 0.92, px, py); }
              }
            } else if (u < pBlock + pText) {                   /* Wortfetzen ohne Hintergrund */
              len = d > 6 ? 1 : 2 + Math.floor(rand() * (d > 3 ? 4 : 10));
              var light = d <= 0, al = d <= 0 ? 0.5 + rand() * 0.4 : d <= 3 ? 0.55 + rand() * 0.35 : 0.3 + rand() * 0.25;
              for (k = 0; k < len && c < sc; k++, c++) {
                if (rand() > 0.18) { if (bin && light) ggl(x, rand() < 0.5 ? 0 : 1, 0, al, c * cw * dpr, py); else glyph(bin ? GLYPHS[rand() < 0.5 ? '0' : '1'] : GLYPHS[TEXT[(c + r * 29 + si * 7) % TEXT.length]], light, al, c * cw * dpr, py); }
              }
            } else if (u < pBlock + pText + pPaper) {           /* helles Kästchen im Dunkeln */
              len = 3 + Math.floor(rand() * 5);
              for (k = 0; k < len && c < sc; k++, c++) {
                px = c * cw * dpr;
                x.fillStyle = LIGHT; x.fillRect(px, py, cwp, chp);
                glyph(bin ? GLYPHS[rand() < 0.5 ? '0' : '1'] : GLYPHS[TEXT[(c + r * 13) % TEXT.length]], false, 1, px, py);
              }
            } else {
              /* leer; auf der Nachtseite das ruhige Feld fortsetzen */
              if (d <= 0 && !code) {
                var fi = (((r + (top ? 0 : 3)) % rows) * cols + (c % cols));
                if (fieldA[fi] > 0.02) { if (bin) ggl(x, hash(fi) < 0.5 ? 0 : 1, 0, fieldA[fi] * 0.8, px, py); else glyph(fieldCh[fi], true, fieldA[fi], px, py); }
              }
              c += 1 + (d > 0 && d <= 3 ? Math.floor(rand() * 3) : 0);
            }
          }
        }
      });
    }
    /* ---------- Wörter der Beschreibungen leuchten beim Lesen auf ---------- */
    var words = [];
    $$('.svc__d', sec).forEach(function (p) {
      var parts = p.textContent.split(/(\s+)/);
      p.textContent = '';
      parts.forEach(function (w) {
        if (/^\s+$/.test(w) || !w) { p.appendChild(document.createTextNode(w)); return; }
        var s = document.createElement('span'); s.className = 'w'; s.textContent = w; p.appendChild(s); words.push(s);
      });
    });
    function lightWords() {
      var line = window.innerHeight * 0.78;
      for (var i = 0; i < words.length; i++) {
        var on = reduce || words[i].getBoundingClientRect().top < line;
        if (on !== words[i].classList.contains('on')) words[i].classList.toggle('on', on);
      }
    }

    /* ---------- Bedienung ---------- */
    stick.addEventListener('pointermove', function (e) {
      var b = stick.getBoundingClientRect();
      mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; mouse.tk = e.pointerType === 'mouse' ? 1 : 0;
      if (tip && e.pointerType === 'mouse') { tip.style.transform = 'translate(' + (mouse.x + 18) + 'px,' + (mouse.y - 10) + 'px)'; sec.classList.add('has-tip'); }
    });
    stick.addEventListener('pointerleave', function () { mouse.tk = 0; sec.classList.remove('has-tip'); });
    stick.addEventListener('click', function () { if (!reduce) { burst = performance.now(); wake(); } });

    var sRaf = 0;
    window.addEventListener('scroll', function () {
      if (sRaf) return;
      sRaf = requestAnimationFrame(function () { sRaf = 0; lage(); lightWords(); if (visible && (reduce || !raf)) render(); });
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[en.length - 1].isIntersecting;
        if (visible) { startGL(); if (gl) sizeFigure(); render(); wake(); }
      }, { rootMargin: '200px 0px' }).observe(sec);
    } else { visible = true; startGL(); }
    var rz = 0;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (stick.clientWidth !== W || stick.clientHeight !== H) layout(); }, 160);   /* Handy: Adressleiste löst nichts neu aus */ });
    document.addEventListener('visibilitychange', wake);
    layout(); lage(); lightWords();
    warm.push(function () { if (!gl) { startGL(); render(); } });
    document.addEventListener('DOMContentLoaded', function () { if (visible) { startGL(); if (gl) sizeFigure(); render(); wake(); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  })();

    /* ---------- 09 Kontakt: das Thema landet im Betreff der E-Mail ---------- */
  (function contact() {
    var mails = $$('[data-mail]'), subj = $('[data-subj]');
    if (!mails.length) return;
    /* Enter-Taste: auch mit der Tastatur sichtbar durchgedrückt */
    var key = $('.kt__key');
    if (key) key.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      key.classList.add('is-down');
      setTimeout(function () { key.classList.remove('is-down'); }, 140);
    });
    $$('input[name="kt-topic"]').forEach(function (r) {
      r.addEventListener('change', function () {
        if (!r.checked) return;
        mails.forEach(function (m) { m.href = 'mailto:advertising.leinsle@gmail.com?subject=' + encodeURIComponent('Anfrage: ' + r.value); });
        if (subj) { subj.textContent = r.value; subj.classList.remove('is-new'); void subj.offsetWidth; if (!reduce) subj.classList.add('is-new'); }
      });
    });
  })();

  /* ---------- 09 Kontakt: „Schreiben Sie mir.“ aus grünen Nullen und Einsen ----------
     Die echte Überschrift bleibt im Dokument (Screenreader, ohne Skript grün gesetzt).
     Ihre Buchstabenform wird gerastert, jede Zelle in der Form wird eine Ziffer.
     Beim ersten Erscheinen bauen sich die Ziffern von links nach rechts auf. */
  (function contactDigits() {
    var h = $('.kt__h');
    if (!h || !window.HTMLCanvasElement) return;
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    if (!ctx) return;
    cv.setAttribute('aria-hidden', 'true'); h.appendChild(cv);
    var cells = [], W = 0, H = 0, fs = 8, prog = 0, started = false, raf = 0, t0 = 0, DUR = 1200;
    function build() {
      var r = h.getBoundingClientRect();
      W = Math.ceil(r.width); H = Math.ceil(r.height);
      if (!W || !H) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      var cs = getComputedStyle(h), size = parseFloat(cs.fontSize);
      var m = document.createElement('canvas'); m.width = W; m.height = H;
      var mc = m.getContext('2d');
      mc.font = cs.fontWeight + ' ' + size + 'px ' + cs.fontFamily; mc.textBaseline = 'alphabetic';
      $$('.kt__l', h).forEach(function (l) {
        var lr = l.getBoundingClientRect(), tm = mc.measureText(l.textContent);
        var a = tm.fontBoundingBoxAscent || size * .93, d = tm.fontBoundingBoxDescent || size * .22;
        mc.fillText(l.textContent, lr.left - r.left, lr.top - r.top + (lr.height - (a + d)) / 2 + a);
      });
      var px = mc.getImageData(0, 0, W, H).data;
      fs = Math.max(4.6, size * .041);
      var cw = fs * .643, ch = fs * .905, seed = 11;
      function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      cells = [];
      for (var y = 0; y < H; y += ch) for (var x = 0; x < W; x += cw) {
        var sx = Math.round(x + cw * .46), sy = Math.round(y + ch * .53);
        if (sx >= W || sy >= H || px[(sy * W + sx) * 4 + 3] <= 120) continue;
        var q = rnd();
        cells.push({ x: x, y: y, d: q < .5 ? '0' : '1',
          c: rnd() < .08 ? '#16a34a' : (rnd() < .35 ? '#0f6b33' : '#0b5a2a'),   /* 24.12.: dunkles Grün */
          t: x / W * .6 + rnd() * .4 });
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      h.classList.add('is-drawn');
      draw();
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.font = '600 ' + fs + 'px "Geist Mono", ui-monospace, monospace'; ctx.textBaseline = 'top';
      for (var i = 0; i < cells.length; i++) {
        var c = cells[i];
        if (c.t > prog) continue;
        ctx.fillStyle = prog < 1 && prog - c.t < .07 ? '#16a34a' : c.c;   /* helle Kante, wo gerade geschrieben wird */
        ctx.fillText(c.d, c.x, c.y);
      }
    }
    function tick(now) {
      if (!t0) t0 = now;
      prog = Math.min(1, (now - t0) / DUR);
      draw();
      raf = prog < 1 ? requestAnimationFrame(tick) : 0;
    }
    function start() {
      if (started) return;
      started = true;
      if (reduce || document.hidden) { prog = 1; draw(); return; }
      raf = requestAnimationFrame(tick);
    }
    if (reduce || !('IntersectionObserver' in window)) prog = 1, started = true;
    else new IntersectionObserver(function (en, ob) {
      if (en[en.length - 1].isIntersecting) { start(); ob.disconnect(); }
    }, { threshold: .25 }).observe(h);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; prog = 1; draw(); }
    });
    var rz = 0, lastW = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rz);
      rz = setTimeout(function () { if (window.innerWidth !== lastW) { lastW = window.innerWidth; build(); } }, 160);
    });
    lastW = window.innerWidth;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build); else build();
    build();
  })();
  /* ---------- 07 Arbeit: jede Ansicht erst aus Zeichen, beim Zeigen das echte Bild ----------
     Das Bild wird in ein grobes Raster verkleinert; jede Zelle wird ein Zeichen,
     so hell wie die Stelle im Bild. Beim ersten Erscheinen baut es sich zeilenweise auf. */
  (function work() {
    var sec = $('.wk');
    if (!sec) return;
    var cards = $$('.wk__c', sec), tip = $('.wk__tip', sec);
    var mq = window.matchMedia ? matchMedia('(min-width: 1024px)') : { matches: false };
    var CH = 'MAHLWERKCAFEKARTEESPRESSOFILTERRESERVIERUNGTISCHFRISCHGEMAHLEN0123456789';
    var NIGHT = '#020c06';   /* 23.12.: Bilder erst aus grünen Nullen und Einsen, wie die Spirale */
    cards.forEach(function (card, ci) {
      var box = $('.wk__m', card), img = $('img', box), cv = $('canvas', box), ctx = cv.getContext('2d');
      var shown = 0, target = 1, started = false, lumG = null, gc = 0, gr = 0, fs = 7, cw = 4.4, chh = 8, dpr = 1;
      function sample() {
        var w = box.clientWidth, h = box.clientHeight;
        if (!w || !img.naturalWidth) return false;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        fs = w < 500 ? 5 : 5.6; cw = fs * 0.62; chh = fs * 1.22;
        gc = Math.ceil(w / cw); gr = Math.ceil(h / chh);
        var s = document.createElement('canvas'); s.width = gc; s.height = gr;
        var x = s.getContext('2d'); x.drawImage(img, 0, 0, gc, gr);
        var d = x.getImageData(0, 0, gc, gr).data;
        lumG = new Float32Array(gc * gr);
        var lo = 1, hi = 0, i;
        for (i = 0; i < gc * gr; i++) { var l = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; lumG[i] = l; if (l < lo) lo = l; if (l > hi) hi = l; }
        for (i = 0; i < gc * gr; i++) lumG[i] = (lumG[i] - lo) / Math.max(0.2, hi - lo);   /* Kontrast auf den ganzen Umfang strecken */
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        return true;
      }
      var drawn = 0;                                   /* 24.12.: schon gezeichnete Zeilen, nur neue kommen dazu */
      function draw(p) {
        if (!lumG) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var lim = Math.ceil(gr * p);
        if (lim < drawn || !drawn) { ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, cv.width, cv.height); drawn = 0; }
        ctx.font = '400 ' + fs + 'px "Geist Mono", ui-monospace, monospace';
        ctx.textBaseline = 'top';
        for (var r = drawn; r < lim; r++) {
          for (var c = 0; c < gc; c++) {
            var v = lumG[r * gc + c];
            if (v < 0.05) continue;
            ctx.globalAlpha = 0.1 + 0.88 * Math.pow(v, 1.9);
            ctx.fillStyle = v > 0.78 ? '#c9ffd8' : '#29ff69';
            ctx.fillText(((c * 7 + r * 13 + ci * 5) * 2654435761 >>> 7) & 1 ? '1' : '0', c * cw, r * chh);
          }
        }
        ctx.globalAlpha = 1;
        drawn = lim;
      }
      function build() { if (sample()) { drawn = 0; draw(started || reduce ? 1 : 0); } }
      function grow() {                                  /* Aufbau von oben nach unten */
        if (started || reduce || !lumG) return;
        started = true;
        var t0 = performance.now();
        (function step(now) {
          var p = Math.min(1, (now - t0) / 900);
          draw(1 - Math.pow(1 - p, 3));
          if (p < 1) requestAnimationFrame(step);
        })(t0);
      }
      if (img.complete) build(); else img.addEventListener('load', function () { build(); if (card._seen) grow(); });
      card._grow = grow; card._build = build;
      /* Desktop: Zeigen deckt das Bild auf. Handy: die Ansicht in der Bildschirmmitte. */
      card.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && mq.matches) { card.classList.add('is-on'); sec.classList.add('has-tip'); } });
      card.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { card.classList.remove('is-on'); sec.classList.remove('has-tip'); } });
      card.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var tw = tip.offsetWidth, th = tip.offsetHeight;
        var x = Math.min(innerWidth - tw - 12, e.clientX + 18), y = Math.min(innerHeight - th - 12, e.clientY + 18);
        tip.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
    });
    if ('IntersectionObserver' in window) {
      var seen = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) { e.target._seen = true; e.target._grow(); seen.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -15% 0px' });
      cards.forEach(function (c) { seen.observe(c); });
      /* 24.12.: Handy – nur die Karte, die der Bildschirmmitte am nächsten ist, zeigt das echte Bild */
      var midRaf = 0;
      var pickMid = function () {
        midRaf = 0;
        if (mq.matches) return;
        var cy = window.innerHeight / 2, best = null, bd = 1e9;
        cards.forEach(function (c) {
          var r = c.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - cy);
          if (r.bottom > cy * 0.6 && r.top < cy * 1.4 && d < bd) { bd = d; best = c; }
        });
        cards.forEach(function (c) { c.classList.toggle('is-on', c === best); });
      };
      window.addEventListener('scroll', function () { if (!midRaf) midRaf = requestAnimationFrame(pickMid); }, { passive: true });
    } else cards.forEach(function (c) { c._grow(); });
    var rt = 0;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { cards.forEach(function (c) { c._build(); }); }, 150); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { cards.forEach(function (c) { c._build(); }); });
  })();
  /* ---------- Sanftes Erscheinen beim Scrollen (24.12.) ----------
     Text und Karten steigen einmal leicht auf, wenn sie ins Bild kommen.
     Ohne Skript oder bei „Bewegung reduzieren“ steht alles sofort da. */
  function reveals() {
    if (!motion || !ST.batch) return;
    [['.wk__txt > *', 24], ['.wk__c', 40], ['.kt__top, .kt__mail, .kt__tel, .kt__keyw', 24]].forEach(function (g) {
      if (!$$(g[0]).length) return;
      gsap.set(g[0], { opacity: 0, y: g[1] });
      ST.batch(g[0], {
        start: 'top 92%', once: true,
        onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: true, clearProps: 'transform' }); }
      });
    });
  }
  reveals();
route();
  if (motion) {
    gsap.set('.hero__h .ln > span', { yPercent: 105 });
    gsap.set('.dock, .map, .hero__k, .hero__p, .hero__btns', { opacity: 0 });
    if (introRunning) {
      window.addEventListener('intro:reveal', playHero, { once: true });
      window.addEventListener('intro:done', function () { playHero(); startLenis(); ST.refresh(); buildMap(); }, { once: true });
    } else { startLenis(); requestAnimationFrame(playHero); }
    var refresh = function () { ST.refresh(); buildMap(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener('load', refresh);
  } else {
    window.addEventListener('load', buildMap);
  }
  buildMap();
})();
