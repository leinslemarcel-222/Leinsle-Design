/* Musik: fünf echte Aufnahmen, frei nutzbar unter CC BY, Namen und Quellen stehen in huellen.js.
   Sie laufen wie eine Platte: Dreht sich der Teller langsamer, wird auch die Musik langsamer und tiefer. */
window.Ton = (function () {
  var SR = 44100, namen = ['Soul', 'Dub', 'Jazz', 'Kraut', 'Ambient'], buf = [], holt = [], ctx = null, aus, src = null, srcBuf = null, g = null, akt = 2, an = false, rate = 0, mess, daten, rausch;
  /* Datei, Anfang und Ende der Schleife in Sekunden, Überblendung, gemessene Lautheit */
  var STUECK = [['soul', 1.6263, 52.9829, 0.12, 0.183], ['dub', 0.9578, 54.6725, 0.06, 0.104], ['jazz', 1.2172, 49.718, 0.6, 0.121], ['kraut', 2.8834, 58.3793, 0.12, 0.122], ['ambient', 2.7238, 58.8878, 2.6, 0.102]];

  function lade(i) {
    if (holt[i]) return holt[i];
    var s = STUECK[i];
    holt[i] = fetch('/leerrille/musik/' + s[0] + '.mp3').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (a) { return new OfflineAudioContext(2, 1, SR).decodeAudioData(a); }).then(function (b) {
      var von = Math.round(s[1] * SR), n = Math.min(b.length - von, Math.round((s[2] - s[1]) * SR)), x = Math.round(s[3] * SR), v = 0.125 / s[4], o = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR });
      for (var q = 0; q < 2; q++) {
        var d = b.getChannelData(Math.min(q, b.numberOfChannels - 1)), z = o.getChannelData(q), j, w;
        for (j = 0; j < n; j++) z[j] = d[von + j] * v;
        /* Das Ende geht in die Takte vor dem Anfang über, so hört man die Naht nicht */
        for (j = 0; j < x; j++) { w = j / x * Math.PI / 2; z[n - x + j] = z[n - x + j] * Math.cos(w) + d[von - x + j] * v * Math.sin(w); }
      }
      buf[i] = o; return i;
    }).catch(function (e) { holt[i] = null; console.warn('Stück fehlt', s[0], e); });
    return holt[i];
  }
  /* Beim Öffnen kommt nur das erste Stück, der Rest erst, wenn jemand den Ton einschaltet */
  function rest() { [0, 1, 2, 3, 4].reduce(function (p, i) { return p.then(function () { return lade(i); }); }, lade(akt)); }

  function lauf() {
    if (!ctx || !an || !buf[akt]) return;
    var t = ctx.currentTime; if (src) { var a = src; g.gain.setTargetAtTime(0, t, 0.05); setTimeout(function () { a.stop(); }, 400); }
    src = ctx.createBufferSource(); src.buffer = srcBuf = buf[akt]; src.loop = true; src.playbackRate.value = Math.max(0.001, rate);
    g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, t + 0.05, 0.06); src.connect(g); g.connect(aus); src.start(t, 0);
  }
  function knistern() {
    var n = SR * 5, b = ctx.createBuffer(2, n, SR), s = ctx.createBufferSource(); rausch = ctx.createGain();
    for (var q = 0; q < 2; q++) { var d = b.getChannelData(q), i; for (i = 0; i < n; i++) d[i] = (Math.random() - 0.5) * 0.004; for (i = 0; i < 34; i++) { var p = Math.random() * n | 0, h = Math.random() * 0.16; for (var j = 0; j < 26 && p + j < n; j++) d[p + j] += h * (Math.random() - 0.5) * Math.exp(-j / 7); } }
    s.buffer = b; s.loop = true; rausch.gain.value = 0; s.connect(rausch); rausch.connect(aus); s.start();
  }
  lade(akt);
  return {
    namen: namen, lade: lade, buf: buf, get an() { return an; }, get akt() { return akt; },
    schalte: function (z) {
      an = z;
      if (z && !ctx) {
        ctx = new AudioContext(); aus = ctx.createGain(); aus.gain.value = 0; mess = ctx.createAnalyser(); mess.fftSize = 256; daten = new Uint8Array(128);
        var k = ctx.createDynamicsCompressor(); k.threshold.value = -6; k.knee.value = 4; k.ratio.value = 12; k.attack.value = 0.003; k.release.value = 0.12;
        aus.connect(mess); mess.connect(k); k.connect(ctx.destination); knistern(); rest();
      }
      if (!ctx) return; if (z) { ctx.resume(); lauf(); } aus.gain.setTargetAtTime(z ? 1 : 0, ctx.currentTime, 0.08);
    },
    waehle: function (i) { lade(i); if (i === akt) return; akt = i; if (buf[i]) lauf(); else if (g) { g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); srcBuf = null; } },
    tempo: function (r) {
      rate = Math.max(0.001, Math.min(3, Math.abs(r))); if (!ctx || !an) return; if (buf[akt] && srcBuf !== buf[akt]) lauf(); if (!src) return;
      src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.02); rausch.gain.setTargetAtTime(Math.min(1, rate) * 0.8, ctx.currentTime, 0.05);
    },
    pegel: function (o) { if (!mess || !an) return 0; if (!o) mess.getByteFrequencyData(daten); return daten[[1, 5, 16, 44][o]] / 255; },
    /* Auslenkung beider Wände für die Fahrt durch die Rille: zwei Sekunden aus der laufenden Aufnahme */
    welle: function (i) {
      var N = 2048, o = new Uint8Array(N * 4), b = buf[i]; if (!b) return null;
      for (var q = 0; q < 2; q++) {
        var d = b.getChannelData(q), v = new Float32Array(N), m = 0.001, j, p, w;
        for (j = 0; j < N; j++) { var s = 0; for (w = 0; w < 90; w++) s += d[(j * 42 + w) % d.length]; v[j] = s; }
        for (p = 0; p < 2; p++) for (j = 1; j < N - 1; j++) v[j] = (v[j - 1] + v[j] * 2 + v[j + 1]) / 4;
        for (j = 0; j < N; j++) m = Math.max(m, Math.abs(v[j]));
        for (j = 0; j < N; j++) { var x = v[j] / m; o[j * 4 + q] = 128 + Math.sign(x) * Math.pow(Math.abs(x), 0.7) * Math.min(1, j / 60, (N - 1 - j) / 60) * 126; o[j * 4 + 3] = 255; }
      }
      return o;
    }
  };
})();
