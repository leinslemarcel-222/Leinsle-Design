/* ===== Für die Geeks, Teil 2: Bühne, Texte und Steuerung =====
   Code und Grafik laufen auf derselben Uhr: STEPS legt fest, wann eine Zeile leuchtet und was die Welt dann tut. */
(function () {
  'use strict';
  var open = document.querySelector('.gk-open'); if (!open) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 1024px)'), side = matchMedia('(min-width: 1024px), (orientation: landscape) and (max-height: 560px)');
  var STEPS = [[.9, 1.8, 2.7, 3.8], [.9, 1.7, 2.5, 3.3, 4.1, 5.2], [.8, 1.9, 3.3], [.7, 1.9, 2.6, 3.3], [.5, 2.6, 4.4], [.7, 2.4, 3.7]];
  /* Zeile: [Schritt, Code]; -1 = von Anfang an da */
  var S = [
    ['HTML', 'Zuerst steht nur da, was es ist.', [[0, '<a class="[[btn]]" href="[[/hallo]]">'], [1, '  [[Hallo Welt]]'], [2, '  <i class="[[btn__dot]]"></i>'], [3, '</a>']],
      'HTML beschreibt den Inhalt, nicht das Aussehen. Der Browser liest die Datei und baut daraus einen Baum aus Elementen, das DOM. Ohne alles Weitere bleibt ein Link blau und unterstrichen, wie früher.'],
    ['CSS', 'Dann bekommt es sein Aussehen.', [[-1, '[[.btn]] {'], [0, '  background: [[#ff6a1a]];'], [1, '  color: [[#232323]];'], [2, '  padding: [[0 20px]];'], [3, '  border-radius: [[99px]];'], [4, '  font: [[600 16px "Geist"]];'], [5, '}']],
      'CSS legt Farben, Abstände und Schrift fest. Der Browser berechnet daraus Größe und Platz jedes Elements und malt es Schicht für Schicht. Auf dem Handy gelten andere Regeln als am Computer.'],
    ['JavaScript', 'Jetzt reagiert es.', [[0, 'const knopf = document.querySelector([[\'.btn\']]);'], [-1, ''], [1, 'knopf.addEventListener([[\'click\']], () => {'], [2, '  knopf.textContent = [[\'Zu spät\']];'], [1, '});']],
      'JavaScript läuft im Browser mit und wartet auf Ereignisse: Klick, Scrollen, Taste. Für eine flüssige Bewegung rechnet es das Bild ständig neu, meist 60‑mal pro Sekunde.'],
    ['React', 'Einmal bauen, überall einsetzen.', [[0, 'function [[Taste]]({ form, an }) {'], [0, '  return <button data-an={an}>{form}</button>;'], [0, '}'], [-1, ''], [1, '<[[Taste]] form="[[Play]]" />'], [2, '<[[Taste]] form="[[Pause]]" />'], [3, '<[[Taste]] form="[[Stopp]]" />']],
      'React zerlegt eine Seite in Bausteine. Ändern sich die Daten, vergleicht es alt und neu und tauscht nur aus, was anders ist. Das lohnt sich bei Shops und Apps. Diese Website kommt ohne aus.'],
    ['Three.js', 'Und er wird räumlich.', [[0, 'const form = new THREE.[[ExtrudeGeometry]](umriss);'], [1, 'const lack = new THREE.[[MeshPhysicalMaterial]]();'], [1, 'scene.add(new THREE.[[Mesh]](form, lack));'], [-1, ''], [2, 'scene.add(new THREE.[[PointLight]]());']],
      'Three.js spricht über WebGL mit der Grafikkarte. Der Knopf besteht aus Dreiecken. Kleine Programme, die Shader, berechnen für jeden Pixel Licht und Farbe. So sind auch der Computer, die Kasse und der Hammer gebaut.'],
    ['Online', 'Fertig. Jetzt kann ihn jeder drücken.', [[0, 'GET [[/]] HTTP/2'], [0, 'Host: [[leinsle.site]]'], [-1, ''], [1, 'HTTP/2 [[200]]'], [2, 'content-type: [[text/html]]']],
      'Die Dateien liegen auf einem Server. Ihr Browser fragt sie an, bekommt sie verschlüsselt über HTTPS und baut daraus die Seite. Je weniger er laden muss, desto schneller steht sie da.']
  ];
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\[\[/g, '<b>').replace(/\]\]/g, '</b>'); }
  var el = document.createElement('div');
  el.className = 'gk'; el.hidden = true; el.tabIndex = -1;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Für die Geeks: So funktioniert eine Website'); el.setAttribute('data-lenis-prevent', '');
  el.innerHTML = '<canvas class="gk__cv" aria-hidden="true"></canvas><div class="gk__sh" aria-hidden="true"></div><div class="gk__drag" aria-hidden="true"></div>' +
    [0, 1, 2].map(function () { return '<button type="button" class="gk__hit" hidden></button>'; }).join('') +
    S.map(function (s, i) {
      return '<section class="gk__txt" aria-hidden="true"><h2 class="gk__n"><span>' + s[0] + '</span></h2><p class="gk__lead"><span>' + s[1] + '</span></p><pre class="gk__code"><code>' +
        s[2].map(function (l, j) { return '<span class="gk__l" data-k="' + l[0] + '" style="--j:' + j + '">' + (esc(l[1]) || ' ') + '\n</span>'; }).join('') + '</code></pre><p class="gk__more">' + s[3] + '</p></section>';
    }).join('') +
    '<div class="gk__top mono"><p><i aria-hidden="true"></i>FÜR DIE GEEKS</p><button type="button" class="gk__x" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M20 4 4 20"/></svg></button></div>' +
    '<nav class="gk__nav" aria-label="Stationen">' + S.map(function (s) { return '<button type="button" aria-label="' + s[0] + '"><span>' + s[0] + '</span><i aria-hidden="true"></i></button>'; }).join('') + '</nav>';
  document.body.appendChild(el);
  function q(s) { return el.querySelector(s); } function qa(s) { return [].slice.call(el.querySelectorAll(s)); }
  var cv = q('.gk__cv'), txt = qa('.gk__txt'), nav = qa('.gk__nav button'), hit = qa('.gk__hit'), dragEl = q('.gk__drag'), wrap = document.querySelector('.wrap');
  var lines = txt.map(function (t) { return [].slice.call(t.querySelectorAll('.gk__l')).map(function (l) { return { el: l, k: +l.dataset.k, on: null, html: l.innerHTML }; }); });
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* Eine Zeile entziffert sich in dem Moment, in dem sie etwas auslöst */
  function decode(l) {
    if (reduce) return;
    l.el.innerHTML = l.html; var w = document.createTreeWalker(l.el, 4), n, a = [], len = 0; while ((n = w.nextNode())) { a.push([n, n.data, len]); len += n.data.length; }
    var t0 = performance.now(), id = l.id = (l.id || 0) + 1;
    (function f() {
      if (l.id !== id) return; var p = (performance.now() - t0) / 420, tick = Math.floor(performance.now() / 40);
      a.forEach(function (x) { x[0].data = p >= 1 ? x[1] : x[1].split('').map(function (ch, i) { return /\s/.test(ch) || (x[2] + i) / len < p * 1.3 - .3 ? ch : hash(x[2] + i + tick) < .5 ? '0' : '1'; }).join(''); });
      if (p < 1) requestAnimationFrame(f);
    })();
  }
  function paint(i, st) {
    var step = -1; STEPS[i].forEach(function (t, k) { if (st >= t) step = k; });
    var end = st > STEPS[i][STEPS[i].length - 1] + 1.3;
    lines[i].forEach(function (l) {
      var v = l.k < 0 ? 1 : l.k > step ? 0 : l.k === step && !end ? 2 : 1; if (v === l.on) return;
      if (v === 2) decode(l); l.on = v; l.el.className = 'gk__l' + (v === 2 ? ' is-now' : v ? ' is-done' : '');
    });
    nav[i].style.setProperty('--p', clamp(st / (STEPS[i][STEPS[i].length - 1] + .4), 0, 1).toFixed(3));
  }
  /* Wer eine Taste drückt, ändert auch den Code links */
  function reline(i, j, code) { var l = lines[i][j]; l.html = esc(code) + '\n'; decode(l); if (reduce) l.el.innerHTML = l.html; l.el.classList.add('is-flash'); clearTimeout(l.t); l.t = setTimeout(function () { l.el.classList.remove('is-flash'); }, 1300); }
  function change(i, d) { if (i === 2) reline(2, 3, "  knopf.textContent = [['" + d + "']];"); else if (i === 3) reline(3, 4 + d.i, '<[[Taste]] form="[[' + ['Play', 'Pause', 'Stopp'][d.i] + ']]"' + (d.on ? ' [[an]]' : '') + ' />'); else if (i === 5) reline(5, 3, 'HTTP/2 [[200]]'); }
  function fresh(i) { lines[i].forEach(function (l, j) { l.on = null; l.id = (l.id || 0) + 1; l.html = (esc(S[i][2][j][1]) || ' ') + '\n'; l.el.innerHTML = l.html; }); }

  /* ---------- Welt ---------- */
  var world = null, tried = false, ready = false;
  function build() {
    if (tried) return; tried = true;
    try {
      if (!window.THREE) { var src = document.getElementById('three-src'); if (src) { var sc = document.createElement('script'); sc.textContent = src.textContent; document.head.appendChild(sc); src.remove(); } }
      world = window.GeeksWelt(cv, { mobile: !wide.matches, reduce: reduce, steps: STEPS, change: change, box: function () {
        return side.matches ? { cx: .725, cy: .5, w: .5, h: .76 } : (function () { var h = el.clientHeight || 700, f = Math.max(200, h - 418); return { cx: .5, cy: (64 + f / 2) / h, w: .94, h: f / h }; })();
      } });
    } catch (e) { world = null; el.classList.add('is-flach'); if (window.console) console.warn('Geeks:', e); }
    ready = true;
  }
  var fonts = document.fonts ? Promise.all([document.fonts.load('500 40px "Geist Mono"', '01A'), document.fonts.load('600 40px "Geist Mono"', '01A'), document.fonts.load('600 40px "Geist"', 'Hü')]).catch(function () {}) : Promise.resolve();
  function prep() { return fonts.then(build); }
  open.addEventListener('pointerenter', prep); open.addEventListener('focus', prep);

  /* ---------- Ablauf ---------- */
  var on = false, raf = 0, last = 0, clock = 0, s = -1, v = 0, target = 0, t0 = 0, cur = -1, st = [0, 0, 0, 0, 0, 0], go = [], seen = [], m = { x: 0, y: 0, tx: 0, ty: 0 }, pull = 0, slow = 0, frames = 0, q1 = 1;
  var FLY = 2.7;
  function to(i) { target = clamp(i, 0, 5); if (target === cur && Math.abs(s - cur) < .02) return; pull = 0; if (reduce) { s = target; v = 0; } }
  function station(i) {
    if (i === cur) return; if (cur >= 0) { txt[cur].classList.remove('is-on'); txt[cur].setAttribute('aria-hidden', 'true'); nav[cur].classList.remove('on'); nav[cur].removeAttribute('aria-current'); }
    cur = i; if (i < 0) return;
    txt[i].classList.add('is-on'); txt[i].removeAttribute('aria-hidden'); nav[i].classList.add('on'); nav[i].setAttribute('aria-current', 'step');
    if (!go[i]) { go[i] = true; st[i] = seen[i] || reduce ? 99 : 0; seen[i] = true; paint(i, st[i]); }
    dragEl.style.pointerEvents = i === 4 ? 'auto' : 'none';
  }
  function hits() {
    var k = world && cur >= 0 && Math.abs(s - cur) < .06 ? world.keys(cur) : [], ok = cur === 5 ? st[5] > STEPS[5][2] + .6 : cur === 3 ? st[3] > 4.4 : cur === 1 ? st[1] > 6.6 : st[2] > STEPS[2][2] + .3;
    if (!ok) k = [];
    hit.forEach(function (b, i) {
      var o = k[i]; if (b.hidden === !!o) b.hidden = !o; if (!o) return;
      var r = world.rect(o); b.style.transform = 'translate(' + r[0].toFixed(1) + 'px,' + r[1].toFixed(1) + 'px)'; b.style.width = r[2].toFixed(1) + 'px'; b.style.height = r[3].toFixed(1) + 'px';
      var n = cur === 1 ? 'Hübsch' : cur === 2 ? 'Nicht drücken' : cur === 5 ? '200 OK' : ['Play', 'Pause', 'Stopp'][i]; if (b.getAttribute('aria-label') !== n) b.setAttribute('aria-label', n);
    });
  }
  function loop(now) {
    raf = on ? requestAnimationFrame(loop) : 0; var raw = (now - last) / 1000, dt = clamp(raw, .001, .05); last = now; clock += dt;
    var old = s, t = clock - t0, rush = 0;
    if (t < FLY && !reduce) { var x = clamp(t / FLY, 0, 1); var y = clamp((x - .3) / .7, 0, 1); s = -1 + y * y * (3 - 2 * y); rush = Math.pow(1 - x, 1.6) * Math.min(1, t * 3 + .35); v = 0; }
    else if (reduce) s = target;
    else { var g = target + pull; for (var h = 0; h < 2; h++) { v += (22 * (g - s) - 9.4 * v) * dt / 2; s += v * dt / 2; } if (Math.abs(g - s) < .0004 && Math.abs(v) < .002) { s = g; v = 0; } }
    var i = Math.round(s); if (i >= 0 && i === target && Math.abs(s - i) < .3) station(i); else if (cur >= 0 && Math.abs(s - cur) > .16) station(-1);
    for (var j = 0; j < 6; j++) { if (go[j]) { if (Math.abs(s - j) > .85) { go[j] = false; } else if (Math.abs(s - j) < .3) st[j] += dt; } }
    if (cur >= 0) paint(cur, st[cur]);
    m.x += (m.tx - m.x) * (1 - Math.exp(-dt * 5)); m.y += (m.ty - m.y) * (1 - Math.exp(-dt * 5));
    if (world) {
      world.mouse(reduce ? 0 : m.x, reduce ? 0 : m.y); world.render(reduce ? 3 : clock, dt, s, st, rush, (s - old) / dt); hits();
      if (raw < .2) { slow += raw; if (++frames === 50) { var av = slow / 50; if (av > .026 && q1 > .5) { q1 -= .22; world.quality(q1); } slow = frames = 0; } }
    }
  }
  function size() { if (world) world.size(el.clientWidth, el.clientHeight); }

  var after = null, pageY = 0, oldSR = 'auto';
  function origin() { var r = open.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; el.style.setProperty('--ox', x + 'px'); el.style.setProperty('--oy', y + 'px'); el.style.setProperty('--or', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 'px'); }
  function show() {
    if (on) return; on = true; origin(); pageY = window.scrollY; oldSR = history.scrollRestoration; history.scrollRestoration = 'manual';
    history.pushState({ geeks: 1 }, ''); history.scrollRestoration = 'manual';
    el.hidden = false; s = reduce ? 0 : -1; v = 0; target = 0; pull = 0; cur = -1; go = []; seen = []; st = [0, 0, 0, 0, 0, 0];
    txt.forEach(function (x) { x.classList.remove('is-on'); }); nav.forEach(function (b) { b.classList.remove('on'); b.style.setProperty('--p', 0); });
    S.forEach(function (x, i) { fresh(i); });
    void el.offsetWidth; el.classList.add('is-in'); if (wrap) wrap.inert = true; el.focus({ preventScroll: true });
    prep().then(function () { if (!on) return; size(); requestAnimationFrame(function (n) { if (!on) return; last = n; t0 = clock; el.classList.add('is-da'); raf = requestAnimationFrame(loop); }); });
  }
  function hide(then) {
    if (!on) return; on = false; window.scrollTo(0, pageY); if (!then) origin();
    el.classList.remove('is-in', 'is-da'); if (wrap) wrap.inert = false;
    setTimeout(function () { if (!on) { cancelAnimationFrame(raf); el.hidden = true; } }, reduce ? 0 : 620);
    if (then) then(); else requestAnimationFrame(function () { window.scrollTo(0, pageY); open.focus({ preventScroll: true }); });
    try { history.scrollRestoration = oldSR; } catch (e) {}
  }
  function close(then) { after = then || null; if (history.state && history.state.geeks) history.back(); else { hide(after); after = null; } }
  addEventListener('popstate', function () { if (on) { var a = after; after = null; hide(a); } });
  open.addEventListener('click', show); q('.gk__x').addEventListener('click', function () { close(); });
  nav.forEach(function (b, i) { b.addEventListener('click', function () { if (i === cur && !reduce) { st[i] = 0; fresh(i); } else to(i); }); });
  hit.forEach(function (b, i) {
    b.addEventListener('pointerdown', function () { if (world && cur > 0) world.press(cur, i); });
    b.addEventListener('click', function (e) {
      if (e.detail === 0 && world) world.press(cur, i);
    });
  });

  /* ---------- Rad, Finger, Tasten: ein Schwung, eine Station ---------- */
  var acc = 0, armed = true, lw = 0, la = 0, stepT = 0;
  el.addEventListener('wheel', function (e) {
    e.preventDefault(); if (e.ctrlKey) return; var n = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), a = Math.abs(d);
    if (n - lw > 170) { acc = 0; armed = true; } else if (!armed && n - stepT > 480 && (a > la * 1.6 + 8 || (n - stepT > 1000 && a > 40))) { armed = true; acc = 0; }
    lw = n; la = a; if (!armed || clock - t0 < FLY * .9) return; acc += d;
    if (Math.abs(acc) > 36) { armed = false; stepT = n; to(target + (acc > 0 ? 1 : -1)); acc = 0; }
  }, { passive: false });
  var tp = null;
  el.addEventListener('touchstart', function (e) { if (e.touches.length > 1) { tp = null; return; } var c = e.touches[0]; e.stopPropagation(); tp = { x: c.clientX, y: c.clientY, t: performance.now(), l: c.clientY, vy: 0, dir: 0, spin: cur === 4 && e.target === dragEl }; }, { passive: true });
  el.addEventListener('touchmove', function (e) {
    if (!tp) return; var c = e.touches[0], dx = c.clientX - tp.x, dy = c.clientY - tp.y, n = performance.now();
    if (!tp.dir) { if (Math.hypot(dx, dy) < 9) return; tp.dir = Math.abs(dx) > Math.abs(dy) * 1.1 ? 1 : 2; }
    e.stopPropagation(); if (tp.dir === 1) return; e.preventDefault(); tp.vy = tp.vy * .6 + (c.clientY - tp.l) / Math.max(4, n - tp.t) * .4; tp.l = c.clientY; tp.t = n;
    var p = -dy / el.clientHeight * 1.1, edge = (target === 0 && p < 0) || (target === 5 && p > 0); pull = reduce ? 0 : clamp(p, -.6, .6) * (edge ? .15 : .8);
  }, { passive: false });
  function touchEnd(e) { if (!tp) return; var dy = tp.l - tp.y, f = dy + tp.vy * 160, d = tp.dir; tp = null; pull = 0; if (d === 2 && Math.abs(f) > 56) to(target + (f < 0 ? 1 : -1)); }
  el.addEventListener('touchend', touchEnd); el.addEventListener('touchcancel', function () { tp = null; pull = 0; });
  el.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; m.tx = e.clientX / innerWidth * 2 - 1; m.ty = e.clientY / innerHeight * 2 - 1; });
  var dp = null;
  dragEl.addEventListener('pointerdown', function (e) { if (!world) return; dp = { x: e.clientX, y: e.clientY, t: performance.now() }; world.drag.on = true; world.drag.vx = 0; dragEl.setPointerCapture(e.pointerId); });
  dragEl.addEventListener('pointermove', function (e) { if (!dp) return; var n = performance.now(), dx = (e.clientX - dp.x) * .009, d = world.drag; d.x += dx; if (e.pointerType !== 'touch') d.y = clamp(d.y + (e.clientY - dp.y) * .006, -.9, .9); d.vx = d.vx * .5 + dx / Math.max(.004, (n - dp.t) / 1000) * .5; dp = { x: e.clientX, y: e.clientY, t: n }; });
  function dragEnd() { if (dp) { if (performance.now() - dp.t > 90) world.drag.vx = 0; dp = null; world.drag.on = false; } }
  dragEl.addEventListener('pointerup', dragEnd); dragEl.addEventListener('pointercancel', dragEnd);
  el.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'Escape') { e.preventDefault(); close(); }
    else if (k === 'ArrowDown' || k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && e.target === el)) { e.preventDefault(); to(target + 1); }
    else if (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); to(target - 1); }
    else if (k === 'Home') to(0); else if (k === 'End') to(5);
    else if (k === 'Tab') {
      var f = qa('button').filter(function (b) { return !b.hidden; }), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === el)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
  addEventListener('resize', function () { if (on) size(); });
  document.addEventListener('visibilitychange', function () { if (!on) return; if (document.hidden) cancelAnimationFrame(raf); else { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); } });
})();