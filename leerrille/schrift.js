/* Die Hausschrift, eigens für den Laden gezeichnet. Jeder Buchstabe ist ein Weg, den eine Nadel fahren könnte.
   Gerillt: vier Linien nebeneinander. Voll: derselbe Weg als ein Strich.
   Maße: Grundlinie 0, kleine Buchstaben 150, große 215, Strich 44. y zeigt nach oben. */
window.Schrift = (function () {
  var O = 'M0 75A53 53 0 1 1 106 75A53 53 0 1 1 0 75Z', BO = 'M0 75A53 53 0 0 0 106 75V0', PU = ['M26 178V212', 'M80 178V212'], B = 44;
  /* [Wege, linker Rand, rechter Rand] */
  var G = {
    a: [[O, 'M106 0V150'], -22, 128], b: [[O, 'M0 0V215'], -22, 128], c: [['M98 128H53A53 53 0 0 1 53 22H98'], -22, 98], d: [[O, 'M106 0V215'], -22, 128],
    e: [['M0 75H106A53 53 0 0 1 0 75A53 53 0 0 1 53 22H100'], -22, 128], f: [['M0 0V151A42 42 0 0 0 42 193H62', 'M-34 128H56'], -34, 62], g: [[O, 'M106 150V-10A53 53 0 0 1 53 -63H8'.replace('0 0 1', '0 0 0')], -22, 128],
    h: [['M0 0V215', BO], -22, 128], i: [['M0 0V150', 'M0 178V215'], -22, 22], k: [['M0 0V215', 'M0 75H44A53 53 0 0 1 97 128V150', 'M44 75A53 53 0 0 0 97 22V0'], -22, 119], l: [['M0 0V215'], -22, 22],
    m: [['M0 0V150', 'M0 82A46 46 0 0 0 92 82V0', 'M92 82A46 46 0 0 0 184 82V0'], -22, 206], n: [['M0 0V150', BO], -22, 128], o: [[O], -22, 128], r: [['M0 0V150', 'M0 75A53 53 0 0 0 53 128H72'], -22, 72],
    s: [['M100 128H26.5A26.5 26.5 0 0 1 26.5 75H62A26.5 26.5 0 0 0 62 22H-14'], -22, 110], t: [['M0 200V64A42 42 0 0 1 42 22H60', 'M-34 128H56'], -34, 60], u: [['M106 0V150', 'M0 150V75A53 53 0 0 1 106 75'], -22, 128],
    w: [['M0 150V68A46 46 0 0 1 92 68V150', 'M92 68A46 46 0 0 1 184 68V150'], -22, 206], z: [['M0 128H94L4 22H100'], -8, 104],
    'ä': [[O, 'M106 0V150'].concat(PU), -22, 128], 'ö': [[O].concat(PU), -22, 128], 'ü': [['M106 0V150', 'M0 150V75A53 53 0 0 1 106 75'].concat(PU), -22, 128],
    A: [['M0 0V140A53 53 0 0 0 106 140V0', 'M0 75H106'], -22, 128], B: [['M0 0V193H54A43 43 0 0 0 54 107H0', 'M54 107H60A42.5 42.5 0 0 0 60 22H0'], -22, 124], D: [['M0 22V193H44A62 62 0 0 0 106 131V84A62 62 0 0 0 44 22Z'], -22, 128],
    E: [['M100 193H42A42 42 0 0 1 0 151V64A42 42 0 0 1 42 22H100', 'M0 107H88'], -22, 100], H: [['M0 0V215', 'M106 0V215', 'M0 107H106'], -22, 128], J: [['M74 215V70A48 48 0 0 0 26 22H-10'], -10, 96], K: [['M0 0V215', 'M0 107H44A53 53 0 0 1 97 160V215', 'M44 107A53 53 0 0 0 97 54V0'], -22, 119],
    L: [['M0 215V64A42 42 0 0 1 42 22H96'], -22, 96], M: [['M0 0V215', 'M0 147A46 46 0 0 0 92 147V0', 'M92 147A46 46 0 0 0 184 147V0'], -22, 206], N: [['M0 0V215', 'M0 140A53 53 0 0 0 106 140V0'], -22, 128], R: [['M0 0V193H55A43 43 0 0 0 55 107H0', 'M55 107A42 42 0 0 0 97 65V0'], -22, 120],
    S: [['M108 193H43A43 43 0 0 1 43 107H57A42.5 42.5 0 0 0 57 22H-12'], -22, 122], T: [['M-58 193H58', 'M0 193V0'], -58, 58], U: [['M0 215V75A53 53 0 0 1 106 75V215'], -22, 128], V: [['M0 215V128L56 40L112 128V215'], -22, 134], W: [['M0 215V68A46 46 0 0 1 92 68V215', 'M92 68A46 46 0 0 1 184 68V215'], -22, 206],
    '0': [['M0 75A53 53 0 0 1 106 75V140A53 53 0 0 1 0 140Z'], -22, 128], '1': [['M-46 193H0V0'], -46, 22], '2': [['M-8 193H55A43 43 0 0 0 55 107H42A42 42 0 0 1 0 65V22H104'], -22, 120], '3': [['M-4 193H54A43 43 0 0 0 54 107H18', 'M54 107H58A42.5 42.5 0 0 0 58 22H-8'], -8, 122], '4': [['M0 215V70H128', 'M82 160V0'], -22, 128],
    '5': [['M102 193H0V107H57A42.5 42.5 0 0 0 57 22H-14'], -22, 122], '6': [[O, 'M94 193H53A53 53 0 0 1 0 140V75'], -22, 128], '7': [['M-4 193H54A42 42 0 0 0 96 151V0'], -4, 118], '8': [['M8 150A43 43 0 1 1 94 150A43 43 0 1 1 8 150Z', 'M4 69A47 47 0 1 1 98 69A47 47 0 1 1 4 69Z'], -18, 120], '9': [['M0 140A53 53 0 1 1 106 140A53 53 0 1 1 0 140Z', 'M12 22H53A53 53 0 0 1 106 75V140'], -22, 128],
    F: [['M100 193H42A42 42 0 0 1 0 151V0', 'M0 107H88'], -22, 100], Z: [['M-2 193H100L2 22H106'], -10, 112], y: [['M106 150V-10A53 53 0 0 0 53 -63H8', 'M0 150V75A53 53 0 0 1 106 75'], -22, 128], "'": [['M0 150V215'], -22, 22],
    '.': [['M0 0V44'], -22, 22], ',': [['M0 44V-34'], -22, 22]
  };
  function satz(t) { var x = 0, L = []; t.split('').forEach(function (c) { var g = G[c]; if (!g) { x += 62; return; } L.push([x - g[1], g[0]]); x += g[2] - g[1] + 15; }); return { b: Math.max(1, x - 15), L: L }; }
  /* Strichbreiten der vier Linien: l ist die Dicke einer Linie */
  function breiten(l) { var g = (B - 4 * l) / 3; return [B, B - 2 * l, B - 2 * l - 2 * g, g]; }
  function wort(t, voll) {
    var s = satz(t), w = voll ? [B] : breiten(6.4), o = '<svg class="g" aria-hidden="true" viewBox="0 -215 ' + s.b + ' 215" style="width:' + (s.b / 250).toFixed(3) + 'em">';
    w.forEach(function (b, i) { o += '<g class="' + (i % 2 ? 'aus' : 'an_') + '" stroke-width="' + b.toFixed(2) + '">'; s.L.forEach(function (q, n) { q[1].forEach(function (d) { o += '<path pathLength="1" style="--i:' + n + '" transform="translate(' + q[0] + ' 0) scale(1 -1)" d="' + d + '"/>'; }); }); o += '</g>'; });
    return o + '</svg>';
  }
  return {
    zeile: function (t, voll) { return t.split(' ').map(function (w) { return wort(w, voll); }).join(' '); },
    breiten: breiten, breite: function (t) { return satz(t).b; },
    /* Auf eine Zeichenfläche: h ist die Höhe der Großbuchstaben, Mittelpunkt bei 0/0 */
    male: function (x, t, h, voll, grund) {
      var s = satz(t), k = h / 215, tinte = x.strokeStyle, w = voll ? [B] : breiten(6.4); x.save(); x.scale(k, -k); x.translate(-s.b / 2, -107); x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 4;
      w.forEach(function (b, i) { x.lineWidth = b; x.strokeStyle = i % 2 ? grund : tinte; s.L.forEach(function (q) { x.save(); x.translate(q[0], 0); q[1].forEach(function (d) { x.stroke(new Path2D(d)); }); x.restore(); }); }); x.restore();
    }
  };
})();
