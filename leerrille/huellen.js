/* Die fünf Platten der Woche. Musik, Namen und Titel sind echt und frei nutzbar (CC BY), die Hüllen sind hier gezeichnet. */
window.Huellen = (function () {
  var A = 'https://archive.org/details/', CC = 'https://creativecommons.org/licenses/by/';
  /* t Titel, z Titel in zwei Teilen, w Band, g Ring, m Motiv, q Quelle, l Lizenz */
  var P = [
    { t: 'Zug der Krautrock', z: ['Zug der', 'Krautrock'], w: 'Marilyn Roxie', g: 3, m: 0, wie: 'Aufgenommen 2009. Hält an keinem Bahnhof.', q: A + 'MarilynRoxie-ZugDerKrautrock2009', l: ['CC BY 3.0', CC + '3.0/'], fb: '#ffce1f', ft: '#0b0b0d' },
    { t: 'Funkula', z: ['Funk', 'ula'], w: 'Juanitos', g: 0, m: 1, wie: 'Eine Band aus Frankreich, seit 1991 unterwegs. Vom Album „Exotica“.', q: A + 'Exotica-5081', l: ['CC BY 2.0', CC + '2.0/fr/'], fb: '#0b5a3a', ft: '#fff6e4' },
    { t: 'Nangilima', z: ['Nangi', 'lima'], w: 'Doc & Lena Selyanina', g: 4, m: 2, wie: 'Klangflächen aus Finnland, Klavier aus Russland. Nicht beim Autofahren hören.', q: A + 'mt015', l: ['CC BY 3.0', CC + '3.0/'], fb: '#ff8fb8', ft: '#5c0716' },
    { t: 'Freddy\'s Blues', z: ['Freddy\'s', 'Blues'], w: 'Jazz Buskers', g: 2, m: 3, wie: 'Trompete, Klavier, Bass, Gesang. November 2025, geschrieben von Larry Heyl.', q: A + 'freddys-blues', l: ['CC BY', A + 'freddys-blues'], fb: '#1a1366', ft: '#ffce1f' },
    { t: 'Rollin\' Riddim', z: ['Rollin\'', 'Riddim'], w: 'To the Sensi Tree', g: 1, m: 4, wie: 'Live auf Tonband aufgenommen, an zwei Tagen im April 2010.', q: A + 'ToTheSensiTreeEp', l: ['CC BY 3.0', CC + '3.0/'], fb: '#ff5a26', ft: '#0b0b0d' }
  ];
  function rnd(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function kreis(x, a, b, r) { x.beginPath(); x.arc(a, b, r, 0, 7); }
  function motiv(i, x) {                                                          /* Fläche 1000 mal 1000 */
    var a, r, k; x.lineCap = 'butt';
    if (i === 0) {                                                                /* vier Ecken, aus Rillen gebaut */
      x.fillStyle = '#111013'; x.fillRect(0, 0, 1000, 1000); x.strokeStyle = '#ffce1f'; x.lineWidth = 17;
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (q) { x.save(); x.translate(500, 500); x.scale(q[0] ? 1 : -1, q[1] ? 1 : -1); for (k = 0; k < 12; k++) { r = 38 + k * 36; x.beginPath(); if (q[0] && q[1]) { x.moveTo(r, 14); x.arc(14, 14, r - 14, 0, Math.PI / 2); } else { x.moveTo(r, 14); x.lineTo(r, r); x.lineTo(14, r); } x.stroke(); } x.restore(); }); x.save(); x.translate(514, 514); x.lineWidth = 58; [0.3, 0.6, 0.9].forEach(function (w, n) { x.strokeStyle = '#111013'; x.beginPath(); x.arc(0, 0, 276, w - 0.025, w + 0.285); x.stroke(); x.strokeStyle = '#ff5a26'; x.beginPath(); x.arc(0, 0, 276, w, w + 0.26); x.stroke(); x.strokeStyle = '#fff6e4'; x.lineWidth = 20; for (var f = 0; f < 3; f++) { x.beginPath(); x.arc(0, 0, 282, w + 0.035 + f * 0.072, w + 0.08 + f * 0.072); x.stroke(); } x.lineWidth = 58; }); x.restore();
    }
    if (i === 1) {                                                                /* halbe Sonne, unten spiegelt sie sich */
      x.fillStyle = '#f3e6cb'; x.fillRect(0, 0, 1000, 1000); x.fillStyle = '#f0531f'; x.beginPath(); x.arc(500, 600, 330, Math.PI, 0); x.fill(); x.strokeStyle = '#f3e6cb';
      for (k = 0; k < 9; k++) { x.lineWidth = 3 + k * 2.2; x.beginPath(); x.moveTo(100, 600 - 18 - k * 3 - (8 - k) * 34); x.lineTo(900, 600 - 18 - k * 3 - (8 - k) * 34); x.stroke(); }
      x.save(); x.beginPath(); x.rect(0, 600, 1000, 400); x.clip(); for (k = 0; k < 15; k++) { var h = 13 - k * 0.45, y = 622 + k * 22, w = Math.sqrt(Math.max(0, 330 * 330 - Math.pow(y - 600, 2))) * (0.72 + 0.28 * Math.sin(k * 2.1)); x.fillStyle = '#0b5a3a'; x.fillRect(500 - w, y, w * 2, h); } x.restore();
    }
    if (i === 2) {                                                                /* Wasserlinien, die um einen Felsen laufen */
      x.fillStyle = '#d10f2c'; x.fillRect(0, 0, 1000, 1000); x.strokeStyle = '#ffe3ea';
      for (k = 0; k < 34; k++) { x.lineWidth = 3 + 9 * Math.pow(k / 33, 1.4); x.beginPath(); for (a = -10; a <= 1010; a += 6) { var d = Math.exp(-Math.pow((a - 560) / 190, 2)), e = Math.exp(-Math.pow((a - 250) / 120, 2)); var yy = 90 + k * 27 - d * 330 * Math.exp(-Math.pow((k - 20) / 9, 2)) - e * 120 * Math.exp(-Math.pow((k - 24) / 6, 2)); a < 0 ? x.moveTo(a, yy) : x.lineTo(a, yy); } x.stroke(); }
    }
    if (i === 3) {                                                                /* ein Haus, ein Fenster ist noch wach */
      x.fillStyle = '#120d47'; x.fillRect(0, 0, 1000, 1000); for (a = 0; a < 6; a++) for (r = 0; r < 6; r++) { var hell = a === 4 && r === 2; x.fillStyle = hell ? '#ffce1f' : '#1f1874'; x.fillRect(96 + a * 140, 96 + r * 140, 108, 108); x.fillStyle = hell ? '#fff3b8' : '#2a2290'; x.fillRect(96 + a * 140, 96 + r * 140, 108, hell ? 40 : 14 + ((a * 7 + r * 3) % 5) * 12); }
      x.fillStyle = '#120d47'; x.fillRect(706, 376, 6, 108); kreis(x, 680, 452, 17); x.fill(); x.fillRect(664, 462, 32, 24);
    }
    if (i === 4) {                                                                /* der Ton geht in den Keller */
      x.fillStyle = '#e9e2d3'; x.fillRect(0, 0, 1000, 1000); for (k = 0; k < 8; k++) { r = 210 * Math.pow(0.8, k); var cy = 40 + 210 * (1 - Math.pow(0.8, k)) / 0.2 * 1.12 + r * 0.6; for (a = r; a > 2; a -= 15) { x.fillStyle = Math.round((r - a) / 15) % 2 ? '#e9e2d3' : (k === 7 ? '#ff5a26' : '#111013'); kreis(x, 500 + Math.sin(k * 0.9) * 150, cy, a); x.fill(); } }
    }
  }
  /* Gebraucht, aber geliebt: Abrieb vom Rand der Platte, helle Kanten, Aufkleber */
  function spuren(p, x) {
    var i = p.m, z = rnd(31 + i * 17), k, a, r; x.lineCap = 'round';
    for (k = 0; k < 420; k++) { a = z() * 6.283; r = 468 + (z() - 0.5) * 15; x.strokeStyle = 'rgba(255,250,240,' + (0.03 + z() * 0.10).toFixed(3) + ')'; x.lineWidth = 0.7 + z() * 2; x.beginPath(); x.arc(500, 500, r, a, a + 0.02 + z() * 0.16); x.stroke(); }
    for (k = 0; k < 260; k++) { var s = z() * 1000, t = z() * z() * 9, w = z() * 26 + 3; x.fillStyle = 'rgba(248,240,226,' + (0.15 + z() * 0.5).toFixed(3) + ')'; [[s, t - 6, w, 5], [s, 1001 - t, w, 5], [t - 6, s, 5, w], [1001 - t, s, 5, w]].forEach(function (q) { if (z() > 0.6) x.fillRect(q[0], q[1], q[2], q[3]); }); }
    if (i === 4) { x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 3; x.beginPath(); x.moveTo(1000, 846); x.lineTo(930, 905); x.lineTo(872, 1000); x.stroke(); x.fillStyle = 'rgba(0,0,0,.07)'; x.beginPath(); x.moveTo(1000, 846); x.lineTo(930, 905); x.lineTo(872, 1000); x.lineTo(1000, 1000); x.fill(); }
    /* Aufkleber: in welches Fach die Platte gehört */
    var o = [[868, 868], [150, 850], [866, 850], [150, 850], [160, 850]][i], n = Ton.namen[p.g], hell = i === 4 || i === 1; x.save(); x.translate(o[0], o[1]); x.rotate((z() - 0.5) * 0.5); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 12; x.shadowOffsetY = 4; x.fillStyle = hell ? '#fffdf5' : '#ff5a26'; kreis(x, 0, 0, 78); x.fill(); x.shadowColor = 'transparent';
    x.strokeStyle = hell ? '#e2331b' : '#fffdf5'; Schrift.male(x, n, Math.min(42, 120 * 215 / Schrift.breite(n)), true); x.restore();
  }
  /* Gedruckte Hülle: oben Titel und Band, darunter das Motiv */
  var TI = [['#111013', '#ffce1f'], ['#f3e6cb', '#0b5a3a'], ['#d10f2c', '#ffe3ea'], ['#120d47', '#ffce1f'], ['#e9e2d3', '#111013']];
  function druck(p, x) {
    var m = p.m, h = 56; x.fillStyle = TI[m][0]; x.fillRect(0, 0, 1000, 1000); x.save(); x.beginPath(); x.rect(76, 150, 848, 800); x.clip(); if (m === 4) { x.translate(135, 184); x.scale(0.73, 0.73); } else { x.translate(76, 140); x.scale(0.848, 0.848); } motiv(m, x); x.restore();
    x.strokeStyle = TI[m][1]; x.save(); x.translate(76 + Schrift.breite(p.t) / 215 * h / 2, 90); Schrift.male(x, p.t, h, true); x.restore();
    x.fillStyle = TI[m][1]; x.textAlign = 'right'; x.textBaseline = 'alphabetic'; x.font = '600 27px A'; x.fillText(p.w, 924, 117); x.textAlign = 'left';
  }  return { liste: P, zu: function (g) { return P.filter(function (p) { return p.g === g; })[0]; }, mal: function (i, x, S) { x.save(); x.scale(S / 1000, S / 1000); druck(P[i], x); spuren(P[i], x); x.restore(); } };
})();
