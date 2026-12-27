/* Slogan im Footer (25.12., Variante A): Die Wörter starten in groben Pixeln und werden glatt.
   Nur „alte“ bleibt pixelig und wird erst unter der Maus modern. Ohne Skript steht der normale Text da. */
function pixelSatz(p, nurAlte) {
  if (!p || !document.fonts || !('IntersectionObserver' in window)) return;
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STEPS = [0.21, 0.165, 0.125, 0.088, 0.06, 0.04], OLD = 0.088, words = [];

  function pixel(sp, old, delay) {
    var txt = sp.textContent, cv = document.createElement('canvas'), cur = 0, timer = 0;
    cv.setAttribute('aria-hidden', 'true'); sp.appendChild(cv);
    function draw(cell) {
      cur = cell;
      sp.classList.toggle('is-px', !!cell);
      if (!cell) return;
      var cs = getComputedStyle(sp), fs = parseFloat(cs.fontSize), w = sp.offsetWidth, h = sp.offsetHeight;
      if (!w || !h) return;
      /* Text klein vorzeichnen (S × S Messpunkte je Zelle), dann jede Zelle ganz oder gar nicht füllen */
      var d = Math.min(window.devicePixelRatio || 1, 2), px = Math.max(2, Math.round(cell * fs)), S = 4;
      var cols = Math.ceil(w / px) + 1, rows = Math.ceil(h / px) + 1, k = S / px;
      var o = document.createElement('canvas'); o.width = cols * S; o.height = rows * S;
      var x = o.getContext('2d', { willReadFrequently: true });
      x.font = cs.fontWeight + ' ' + fs * k + 'px Geist';
      if ('letterSpacing' in x) x.letterSpacing = (parseFloat(cs.letterSpacing) || 0) * k + 'px';
      var m = x.measureText(txt), A = m.fontBoundingBoxAscent, D = m.fontBoundingBoxDescent;
      x.fillText(txt, 0, (h * k - (A + D)) / 2 + A);
      var a = x.getImageData(0, 0, o.width, o.height).data;
      cv.width = cols * px * d; cv.height = rows * px * d; cv.style.width = cols * px + 'px'; cv.style.height = rows * px + 'px';
      var g = cv.getContext('2d'); g.scale(d, d); g.fillStyle = getComputedStyle(p).color;
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var s = 0;
        for (var i = 0; i < S * S; i++) s += a[((r * S + (i / S | 0)) * o.width + c * S + i % S) * 4 + 3];
        if (s / (255 * S * S) > 0.44) g.fillRect(c * px, r * px, px + 0.3, px + 0.3);
      }
    }
    function to(list, first) { clearTimeout(timer); var i = 0; (function next() { draw(list[i++]); if (i < list.length) timer = setTimeout(next, i === 1 && first ? first : 110); })(); }
    if (old) {
      sp.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') to([0.05, 0]); });
      sp.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') to([0.05, OLD]); });
    }
    draw(RM ? (old && !nurAlte ? OLD : 0) : STEPS[nurAlte ? 1 : 0]);
    return { start: function () { to(nurAlte ? STEPS.slice(1).concat(0) : old ? STEPS.slice(0, 4) : STEPS.concat(0), nurAlte ? 700 : delay + 260); }, redraw: function () { draw(cur); } };
  }

  document.fonts.load((nurAlte ? 400 : 600) + ' 60px Geist').then(function () {
    var n = 0;
    Array.prototype.slice.call(p.childNodes).forEach(function (t) {
      if (t.nodeType !== 3) return;
      var f = document.createDocumentFragment();
      t.nodeValue.split(/(\s+|,)/).forEach(function (w) {
        if (!w) return;
        if (/^(\s+|,)$/.test(w)) { f.appendChild(document.createTextNode(w)); return; }
        if (nurAlte && w !== 'alte') { f.appendChild(document.createTextNode(w)); return; }
        var sp = document.createElement('span'); sp.className = 'px'; sp.textContent = w; f.appendChild(sp); words.push([sp, w === 'alte', n++]);
      });
      p.replaceChild(f, t);
    });
    var all = words.map(function (w) { return pixel(w[0], w[1], w[2] * 90); }), wide = p.clientWidth;
    if (!RM) { var io = new IntersectionObserver(function (en) { if (en[en.length - 1].isIntersecting) { io.disconnect(); all.forEach(function (a) { a.start(); }); } }, { threshold: 0.6 }); io.observe(p); }
    window.addEventListener('resize', function () { if (p.clientWidth !== wide) { wide = p.clientWidth; all.forEach(function (a) { a.redraw(); }); } });
  });
}
pixelSatz(document.querySelector('.fw__w p'));
if (document.documentElement.classList.contains('handy')) pixelSatz(document.querySelector('#svc-h'), true);
