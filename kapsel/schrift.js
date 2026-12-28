/* Kapselschrift, eigens gezeichnet. Jeder Buchstabe ist eine dicke Linie mit runden Enden und hat wie eine Kapsel zwei Hälften.
   Maße: Grundlinie 0, Strich 50, die Linie selbst läuft zwischen 30 und 130 (klein) oder 200 (groß). y zeigt nach oben, die Naht liegt bei 80. */
window.Schrift = (function () {
  var O = 'M0 80A50 50 0 1 1 100 80A50 50 0 1 1 0 80Z', BO = 'M0 80A50 50 0 0 0 100 80V30', P = 'M0 30V200H58A48 48 0 0 0 58 104H0';
  /* [Wege, linker Rand, rechter Rand] */
  var G = {
    a: [[O, 'M100 130V30'], -30, 130], b: [[O, 'M0 200V30'], -30, 130], c: [['M86 115A50 50 0 1 1 86 45'], -30, 112], d: [[O, 'M100 200V30'], -30, 130], e: [['M95.3 101.1A50 50 0 1 1 70 34.2', ['M8 72L95.3 101.1', 24]], -30, 124],
    f: [['M0 30V160A40 40 0 0 0 40 200H50', 'M-26 130H46'], -50, 76], g: [[O, 'M100 130V5A45 45 0 0 0 55 -40H22'], -30, 130], h: [['M0 200V30', BO], -30, 130], i: [['M0 130V30', 'M0 212V212.1'], -32, 32], k: [['M0 200V30', 'M84 130L16 78L88 30'], -30, 118],
    l: [['M0 200V30'], -30, 30], m: [['M0 130V30', 'M0 88A42 42 0 0 0 84 88V30', 'M84 88A42 42 0 0 0 168 88V30'], -30, 198], n: [['M0 130V30', BO], -30, 130], o: [[O], -30, 130], p: [[O, 'M0 130V-40'], -30, 130], r: [['M0 130V30', 'M0 80A50 50 0 0 0 50 130H58'], -30, 86],
    s: [['M84 130H31A25 25 0 0 1 31 80H55A25 25 0 0 0 55 30H0'], -30, 114], t: [['M0 188V70A40 40 0 0 1 40 30H50', 'M-26 130H46'], -52, 78], u: [['M0 130V80A50 50 0 0 1 100 80', 'M100 130V30'], -30, 130], w: [['M0 130V72A42 42 0 0 1 84 72V130', 'M84 72A42 42 0 0 1 168 72V130'], -30, 198], z: [['M0 130H86L0 30H90'], -30, 120],
    A: [['M0 30L62 200L124 30', 'M24 84H100'], -30, 154], B: [['M0 30V200H56A42 42 0 0 0 56 116H0', 'M56 116H62A43 43 0 0 0 62 30H0'], -30, 135], D: [['M0 30V200H40A85 85 0 0 0 40 30Z'], -30, 155], E: [['M96 200H0V30H96', 'M0 115H84'], -30, 126], F: [['M96 200H0V30', 'M0 115H80'], -30, 122],
    H: [['M0 200V30', 'M112 200V30', 'M0 115H112'], -30, 142], K: [['M0 200V30', 'M98 200L8 108L102 30'], -30, 132], P: [[P], -30, 136], R: [[P, 'M50 104L104 30'], -30, 134], S: [['M110 200H46A42.5 42.5 0 0 1 46 115H70A42.5 42.5 0 0 0 70 30H2'], -28, 142], T: [['M0 200H128', 'M64 200V30'], -30, 158], Z: [['M0 200H110L0 30H116'], -30, 146],
    G: [['M142 178A85 85 0 1 1 170 108H104'], -30, 200], L: [['M0 200V30H88'], -30, 114], v: [['M0 130L46 30L92 130'], -30, 122],
    'ä': [[O, 'M100 130V30', 'M18 200V200.1', 'M82 200V200.1'], -30, 130], 'ü': [['M0 130V80A50 50 0 0 1 100 80', 'M100 130V30', 'M18 200V200.1', 'M82 200V200.1'], -30, 130],
    '.': [['M0 30V30.1'], -30, 30], ',': [['M6 30L-8 -6'], -38, 36], '?': [['M0 156A46 46 0 1 0 69 116Q47 102 47 88', 'M47 22V22.1'], -30, 124]
  };
  /* Paare, die sonst zu weit stehen */
  var EH = 5, LEER = 66, PAAR = { To: -34, Tr: -30, Ke: -8, Fi: -6, Pi: -4, 'r.': -8, 'ra': -6, 'fe': -8, 'ta': -10, 'te': -10, 'ts': -8 };
  function lage(t) { var x = 0, L = []; t.split('').forEach(function (c, i) { if (c === ' ') { x += LEER; return; } var g = G[c]; if (!g) throw new Error('Buchstabe fehlt: ' + c); x += PAAR[t[i - 1] + c] || 0; L.push({ c: c, w: g[0], x: x - g[1], l: x, b: g[2] - g[1] }); x += g[2] - g[1] + EH; }); return { teile: L, breite: x - EH }; }
  /* Für Text: 1em sind 250 Einheiten. Jede Hälfte ist ein eigenes Bild, damit der Buchstabe aufgehen kann */
  var OBEN = 246, HOCH = 318;
  function zeile(t, s) {
    var n = s || 0; return t.split(' ').map(function (w) {
      return '<span class="wo">' + lage(w).teile.map(function (q, i, a) {
        var g = G[q.c], b = g[2] - g[1], v = i ? q.l - a[i - 1].l - a[i - 1].b : 0, m = '<svg viewBox="' + (g[1] - 4) + ' ' + -OBEN + ' ' + (b + 8) + ' ' + HOCH + '" style="width:' + (b + 8) / 250 + 'em" aria-hidden="true"><g transform="scale(1 -1)">' + g[0].map(function (d) { return d[1].length === undefined ? '<path d="' + d[0] + '" style="stroke-width:' + d[1] + '"/>' : '<path d="' + d + '"/>'; }).join('') + '</g></svg>';
        return '<span class="bu" style="--i:' + (n++) + ';margin-left:' + ((v - 8) / 250).toFixed(3) + 'em;width:' + (b + 8) / 250 + 'em"><span class="ho">' + m + '</span><span class="hu">' + m + '</span></span>';
      }).join('') + '</span>';
    }).join(' ');
  }
  return { G: G, lage: lage, zeile: zeile };
})();
