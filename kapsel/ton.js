/* Geräusche des Automaten, im Browser erzeugt. Man hört sie nur, wenn man selbst etwas anfasst. */
window.Ton = (function () {
  var c = null, r, aus;
  function an() { if (c) { if (c.state === 'suspended') c.resume(); return true; } try { c = new AudioContext(); } catch (e) { return false; } r = c.createBuffer(1, c.sampleRate, c.sampleRate); var d = r.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; aus = c.createGain(); aus.gain.value = 0.5; aus.connect(c.destination); return true; }
  function stoss(f, q, laut, ab, wann) { var s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + (wann || 0); s.buffer = r; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.0001, t + ab); s.connect(b); b.connect(g); g.connect(aus); s.start(t, Math.random() * 0.8, ab + 0.02); }
  function ton(f0, f1, laut, ab, wann, art) { var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (wann || 0); o.type = art || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + ab); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + ab); o.connect(g); g.connect(aus); o.start(t); o.stop(t + ab + 0.02); }
  function mach(f) { return function (x) { if (an()) f(x); }; }
  return {
    rast: mach(function () { stoss(2300, 3, 0.55, 0.035); ton(190, 120, 0.16, 0.05); }),
    klack: mach(function () { stoss(1300, 1.6, 0.9, 0.06); ton(150, 70, 0.4, 0.12); }),
    roll: mach(function () { for (var i = 0; i < 7; i++) { stoss(900 + Math.random() * 900, 5, 0.42 * (1 - i / 9), 0.05, i * 0.07 + Math.random() * 0.03); } }),
    dreh: mach(function () { for (var i = 0; i < 9; i++) stoss(3200, 5, 0.12, 0.02, i * 0.045); }),
    plopp: mach(function () { ton(260, 820, 0.5, 0.11); stoss(1700, 1, 0.35, 0.05); }),
    huepf: mach(function (h) { ton(340 * (h || 1), 620 * (h || 1), 0.22, 0.12); })
  };
})();
