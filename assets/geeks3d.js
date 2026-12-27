/* ===== Für die Geeks, Teil 1: die 3D-Welt =====
   Eine Szene für alles. Tausende Nullen und Einsen formen sich von Station zu Station um,
   dazwischen fliegt man hindurch. Jede Station ist eine Funktion der Zeit seit der Ankunft (st),
   ihre Schritte liegen auf denselben Zeitpunkten wie die markierten Codezeilen. */
window.GeeksWelt = function (canvas, opt) {
  'use strict';
  var T = window.THREE, mobile = opt.mobile, reduce = opt.reduce, STEPS = opt.steps;
  var rn = new T.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!rn.capabilities.isWebGL2) { rn.dispose(); throw new Error('WebGL2 fehlt'); }
  rn.autoClear = false; rn.localClippingEnabled = true; rn.outputEncoding = T.LinearEncoding;
  var scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .3, 160);
  var W = 1, H = 1, dpr = 1, q = 1;

  /* ---------- Kleine Helfer ---------- */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function seg(t, a, b) { var x = clamp((t - a) / (b - a), 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }
  function out(t, a, b) { var x = clamp((t - a) / (b - a), 0, 1); return 1 - Math.pow(1 - x, 4); }
  function back(t, a, b) { var x = clamp((t - a) / (b - a), 0, 1) - 1; return 1 + 2.2 * x * x * x + 1.2 * x * x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function lin(h) { return new T.Color(h).convertSRGBToLinear(); }
  var MONO = '"Geist Mono", ui-monospace, monospace', GREEN = 0x3dff7a, ORANGE = 0xff6a1a;

  /* ---------- Licht: eigenes kleines Fotostudio als Spiegelbild ---------- */
  (function () {
    var s = new T.Scene(), g = new T.PlaneGeometry(1, 1);
    function box(c, k, x, y, z, w, h) { var m = new T.Mesh(g, new T.MeshBasicMaterial({ color: lin(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.scale.set(w, h, 1); m.lookAt(0, 0, 0); s.add(m); }
    s.background = lin(0x06140b);
    box(0xfff6e8, 4.2, -5, 9, 5, 9, 3); box(0xffffff, 1.6, 8, 3, 6, 1.6, 8); box(0x2bff6a, 1.5, -10, -1, -3, 3, 10); box(0xff8a45, 1.6, 9, -5, -4, 5, 3); box(0xffffff, .22, 0, 0, 12, 14, 8);
    var p = new T.PMREMGenerator(rn); scene.environment = p.fromScene(s, .03).texture; p.dispose();
  })();
  var sun = new T.DirectionalLight(0xfff3e2, .74); sun.position.set(-6, 9, 12); scene.add(sun);
  var rim = new T.PointLight(0x35ff78, 1.6, 40, 1.4); rim.position.set(-8, -3, -4); scene.add(rim);
  scene.fog = new T.Fog(0x010804, 34, 78);

  /* ---------- Beschriftungen ---------- */
  function Label(w, h, text, o) {
    o = o || {}; var c = document.createElement('canvas'), k = o.k || 128; c.width = Math.round(w * k); c.height = Math.round(h * k);
    var x = c.getContext('2d'), tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8;
    var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false }));
    m.last = null;
    m.set = function (t, col, font) {
      var id = t + (col || '') + (font || ''); if (id === m.last) return; m.last = id;
      x.clearRect(0, 0, c.width, c.height); x.font = font || o.font; x.fillStyle = col || o.color || '#fff'; x.textAlign = o.align || 'center'; x.textBaseline = 'middle';
      var ax = o.align === 'left' ? 4 : c.width / 2; x.fillText(t, ax, c.height * .53);
      if (o.line) { var mw = x.measureText(t).width; x.fillRect(ax - mw / 2, c.height * .53 + o.line, mw, Math.max(3, o.line * .11)); }
      tx.needsUpdate = true;
    };
    m.set(text); return m;
  }
  function scramble(t, p, seed) { return t.split('').map(function (ch, i) { return i / t.length < p * 1.3 - .3 ? ch : hash(i * 7 + seed) < .5 ? '0' : '1'; }).join(''); }

  /* ---------- Flächen: abgerundete Rechtecke direkt im Shader, darum immer gestochen scharf ---------- */
  function Plate(o) {
    var m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: { hs: { value: new T.Vector2(o.w / 2, o.h / 2) }, r: { value: o.r || 0 }, fc: { value: lin(o.fill || 0) }, fa: { value: o.fa || 0 }, sc: { value: lin(o.stroke || GREEN) }, sa: { value: o.sa === undefined ? 1 : o.sa }, sw: { value: o.sw || .03 }, da: { value: o.dash || 0 }, co: { value: o.corner || 0 }, al: { value: 1 }, gl: { value: o.glow || 0 }, tt: { value: 0 } },
      vertexShader: 'uniform vec2 hs; varying vec2 p; void main(){ p = position.xy*(hs+.6); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,0.,1.); }',
      fragmentShader: 'uniform vec2 hs; uniform float r,fa,sa,sw,da,co,al,gl,tt; uniform vec3 fc,sc; varying vec2 p;' +
        'void main(){ vec2 d=abs(p)-hs+r; float s=length(max(d,0.))+min(max(d.x,d.y),0.)-r; float w=fwidth(s)*.9;' +
        'float f=(1.-smoothstep(-w,w,s))*fa; float l=(1.-smoothstep(sw-w,sw+w,abs(s)))*sa;' +
        'if(da>0.){ float u=abs(p.x)-hs.x>abs(p.y)-hs.y?p.y:p.x; l*=smoothstep(.42,.5,abs(fract(u*da+tt)-.5)*2.); }' +
        'if(co>0.){ l*=step(hs.x-co,abs(p.x))*step(hs.y-co,abs(p.y)); }' +
        'float g=exp(-max(s,0.)*7.)*step(0.,s)*gl; float a=clamp(f+l+g,0.,1.); if(a*al<.003) discard;' +
        'gl_FragColor=vec4((fc*f*(1.-l)+sc*(l*1.5+g))/max(a,.001),a*al); }'
    }));
    m.u = m.material.uniforms; return m;
  }
  /* ---------- Leitungen mit wandernden Impulsen ---------- */
  function Wire(pts, rad, col) {
    var c = pts.length === 4 ? new T.CubicBezierCurve3(pts[0], pts[1], pts[2], pts[3]) : new T.CatmullRomCurve3(pts);
    var m = new T.Mesh(new T.TubeGeometry(c, 64, rad || .022, 6, false), new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { dr: { value: 1 }, pu: { value: -1 }, al: { value: 1 }, ba: { value: .32 }, ln: { value: .16 }, cc: { value: lin(col || GREEN) }, pc: { value: lin(0xd8ffe4) } },
      vertexShader: 'varying float u; void main(){ u=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float dr,pu,al,ba,ln; uniform vec3 cc,pc; varying float u; void main(){ if(u>dr) discard; float h=exp(-pow((u-pu)/ln,2.)*5.)*step(-.5,pu); float tip=exp(-pow((u-dr)/.05,2.))*step(dr,.995); gl_FragColor=vec4(cc*ba+pc*(h*3.2+tip*2.5),al); }'
    }));
    m.curve = c; m.u = m.material.uniforms; return m;
  }
  function V(x, y, z) { return new T.Vector3(x, y, z || 0); }

  /* ---------- Der Knopf als echte Taste ---------- */
  function rbox(w, h, d, r, b, cs) {
    w -= 2 * b; h -= 2 * b; r = Math.max(.01, r - b); var s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    var g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: cs > 8 ? 6 : 2, curveSegments: cs || 14 }); g.translate(0, 0, b); return g;
  }
  /* feine Kunststoffkörnung */
  var grit = (function () { var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d'), d = x.createImageData(256, 256); for (var i = 0; i < 65536; i++) { var v = 110 + hash(i * 1.91) * 70 + hash(Math.floor(i / 2) * 3.3) * 50; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.42, .42); t.anisotropy = 4; return t; })();
  var gLed = new T.SphereGeometry(.14, 24, 16), mLed = new T.MeshBasicMaterial({ color: lin(0xff5f12).multiplyScalar(1.7), fog: false });
  var SANS = '"Geist", system-ui, sans-serif';
  function mat(c, rough, coat, o) { var m = new T.MeshPhysicalMaterial({ color: lin(c), roughness: rough, clearcoat: coat, clearcoatRoughness: .25, bumpMap: grit, bumpScale: coat > .8 ? 0 : .004, envMapIntensity: 1.35 }); for (var k in o || {}) m[k] = o[k]; return m; }
  function dent(t) { return t < 0 || reduce ? 0 : t < .07 ? t / .07 : Math.exp(-(t - .07) * 7) * Math.cos((t - .07) * 9); }
  function swapText(l, from, to, t, now) { if (reduce || t < 0 || t > 1.15) l.set(to); else if (t < .12) l.set(from); else l.set(scramble(to, clamp((t - .12) / .95, 0, 1), Math.floor(now * 22))); }
  function disc(rad, d, b, teeth, amp, seg) {
    var s = new T.Shape(), c = seg || (teeth ? teeth * 6 : 96); for (var i = 0; i < c; i++) { var a = i / c * 6.28319, r = rad - b + (teeth ? amp * Math.sign(Math.sin(a * teeth)) * Math.pow(Math.abs(Math.sin(a * teeth)), .5) : 0); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath();
    var g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: seg ? 2 : 5 }); g.translate(0, 0, b); return g;
  }

  /* CSS: lackierte Pille */
  function Pille() {
    var g = new T.Group(), cap = new T.Group(), lab = Label(6, 1.7, 'Hübsch', { font: '600 146px ' + SANS, color: '#232323' });
    var base = new T.Mesh(rbox(8.4, 3.42, .7, 1.71, .12, 28), mat(0x24211d, .5, .3)), gap = Plate({ w: 7.7, h: 2.72, r: 1.36, stroke: 0x010101, sa: 0, glow: .8 });
    gap.position.z = .715; lab.position.z = 1.107; cap.add(new T.Mesh(rbox(7.7, 2.72, 1.1, 1.36, .3, 28), mat(0xff5a10, .22, 1, { envMapIntensity: 1.1 })), lab); g.add(base, gap, cap);
    g.ext = [4.2, 1.7]; g.press = -9; g.tick = function (now) { var t = now - g.press; cap.position.z = .5 - .45 * dent(t); swapText(lab, 'Hübsch', 'Hübsch', t, now); }; return g;
  }
  /* JavaScript: der Schalter, den man nicht drücken soll */
  function Alarm() {
    var g = new T.Group(), cap = new T.Group(), P = [['NICHT', 'DRÜCKEN'], ['ZU', 'SPÄT'], ['LASS', 'DAS'], ['NA', 'TOLL']];
    g.add(new T.Mesh(rbox(8.5, 4, .7, .42, .1, 12), mat(0x151615, .78, 0, { envMapIntensity: .9 })));
    var prof = new T.SplineCurve([[1.02, -.7], [1.02, .12], [1.3, .2], [1.58, .34], [1.6, .56], [1.42, .86], [1, 1.08], [.5, 1.18], [.001, 1.2]].map(function (p) { return new T.Vector2(p[0], p[1]); })).getPoints(60);
    var lg = new T.LatheGeometry(prof, 72); lg.rotateX(Math.PI / 2); cap.add(new T.Mesh(lg, mat(0xd81a08, .34, .7, { side: T.DoubleSide, envMapIntensity: .62 }))); cap.position.x = -2.25; g.add(cap);
    var col = new T.Mesh(disc(1.72, .42, .08), mat(0x9a958a, .42, 0, { metalness: .85, envMapIntensity: .85 })); col.position.set(-2.25, 0, .6); g.add(col);
    var gap = Plate({ w: 3.44, h: 3.44, r: 1.72, stroke: 0x010101, sa: 0, glow: .8 }); gap.position.set(-2.25, 0, .715); g.add(gap);
    var o = { font: '600 118px ' + MONO, color: '#f1eee7', align: 'left' }, a = Label(4.4, 1.1, 'NICHT', o), b = Label(4.4, 1.1, 'DRÜCKEN', o); a.position.set(1.98, .56, .712); b.position.set(1.98, -.56, .712); g.add(a, b);
    [[-3.85, 1.6], [3.85, 1.6], [-3.85, -1.6], [3.85, -1.6]].forEach(function (p) { var s = new T.Mesh(disc(.14, .1, .03, 0, 0, 20), col.material); s.position.set(p[0], p[1], .67); g.add(s); });
    g.ext = [4.2, 1.95]; g.press = -9; g.i = 0; g.old = 0;
    g.hit = function () { g.old = g.i; g.i = g.i % 3 + 1; g.press = now; var t = P[g.i].join(' ').toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
    g.tick = function (now) { var t = now - g.press; cap.position.z = .95 - .5 * dent(t); swapText(a, P[g.old][0], P[g.i][0], t, now); swapText(b, P[g.old][1], P[g.i][1], t, now); }; return g;
  }
  /* React: Tasten vom Kassettenrekorder, alle aus demselben Bauplan */
  var gT0 = rbox(3.3, 3.3, .7, .5, .1, 12), gT1 = rbox(2.8, 2.8, .95, .36, .16, 12), mT0 = mat(0x2a2b29, .5, .3), mT1 = mat(0xebe6da, .4, .4);
  function Taste(i) {
    var g = new T.Group(), cap = new T.Group(), s = [], c0 = lin(0x232323), c1 = lin(0xff5f12).multiplyScalar(1.5), m = new T.MeshBasicMaterial({ color: c0.clone(), fog: false });
    function sh(p) { var q = new T.Shape(); p.forEach(function (v, k) { q[k ? 'lineTo' : 'moveTo'](v[0], v[1]); }); s.push(new T.Mesh(new T.ShapeGeometry(q), m)); }
    if (i === 0) sh([[-.46, -.62], [.68, 0], [-.46, .62]]); else if (i === 1) { sh([[-.52, -.6], [-.16, -.6], [-.16, .6], [-.52, .6]]); sh([[.16, -.6], [.52, -.6], [.52, .6], [.16, .6]]); } else sh([[-.54, -.54], [.54, -.54], [.54, .54], [-.54, .54]]);
    var gap = Plate({ w: 2.8, h: 2.8, r: .36, stroke: 0x010101, sa: 0, glow: .85 }); gap.position.z = .715; cap.add(new T.Mesh(gT1, mT1)); s.forEach(function (x) { x.position.z = .957; cap.add(x); }); g.add(new T.Mesh(gT0, mT0), gap, cap);
    g.ext = [1.6, 1.6]; g.press = -9; g.on = false; g.k = 0;
    g.tick = function (now, dt) { g.k += ((g.on ? 1 : 0) - g.k) * (reduce ? 1 : 1 - Math.exp(-dt * 14)); cap.position.z = .55 - .3 * g.k - .22 * dent(now - g.press); m.color.copy(c0).lerp(c1, g.k); }; return g;
  }
  /* Three.js: gefräster Drehregler */
  function Regler() {
    var g = new T.Group(), knob = new T.Group(), mb = mat(0x232422, .5, .3), mk = mat(0xcfc8ba, .33, .15, { metalness: .8, envMapIntensity: 2.2 }), v = [], ix = [];
    for (var i = 0; i < 60; i++) { var a = i / 60 * 6.28319, l = i % 5 ? .16 : .34, h = i % 5 ? .014 : .028, c = Math.cos(a), s = Math.sin(a), r0 = 3.42 - l, k = v.length / 3; [[r0, -h], [3.42, -h], [3.42, h], [r0, h]].forEach(function (p) { v.push(p[0] * c - p[1] * s, p[0] * s + p[1] * c, 0); }); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    var tg = new T.BufferGeometry(); tg.setAttribute('position', new T.Float32BufferAttribute(v, 3)); tg.setIndex(ix); var tm = new T.MeshBasicMaterial({ color: lin(0xf1eee7) }), ticks = new T.Mesh(tg, tm); ticks.position.z = .612;
    var gap = Plate({ w: 5.4, h: 5.4, r: 2.7, stroke: 0x010101, sa: 0, glow: .85 }); gap.position.z = .615;
    var top = new T.Mesh(disc(2.12, .2, .06), mat(0xe9e3d6, .4, .4)); top.position.z = 2.02; var led = new T.Mesh(gLed, mLed.clone()); led.position.set(0, 2.38, 1.5); led.scale.set(.8, .8, .5);
    knob.add(new T.Mesh(disc(2.7, 1.5, .1, 44, .055), mk), led); knob.position.z = .6;
    var lab = Label(4, 1.7, '360°', { font: '600 150px ' + MONO, color: '#232323' }), bk = Label(4, 1.2, 'HINTEN', { font: '500 86px ' + MONO, color: '#8b8674' }); lab.position.set(.1, 0, 2.23); bk.position.z = -.012; bk.rotation.y = Math.PI;
    g.add(new T.Mesh(disc(3.6, .6, .1), mb), ticks, gap, knob, top, lab, bk); g.knob = knob; g.gap = gap; g.mats = [mb, mk, top.material]; g.all = g.mats.concat([tm, led.material, lab.material, bk.material]); return g;
  }
  /* Online: Leuchtschild mit der Antwort des Servers */
  function Schild() {
    var g = new T.Group(), cap = new T.Group(), face = mat(0x0d2a17, .3, .8), hold = 0; face.emissive = lin(0x4dff86);
    var lab = Label(6.6, 1.7, '200 OK', { font: '600 158px ' + MONO, color: '#04190b' }), halo = Plate({ w: 7.6, h: 2.7, r: .34, sa: 0, glow: .9 }); halo.position.z = .72; lab.position.z = .797;
    cap.add(new T.Mesh(rbox(7.6, 2.7, .79, .34, .12, 12), face), lab); g.add(new T.Mesh(rbox(8.5, 3.6, .7, .5, .1, 12), mat(0x242624, .5, .35)), halo, cap); g.ext = [4.2, 1.75]; g.press = -9; g.born = 0;
    g.tick = function (now, st, t0) {
      var t = now - g.press, a = st - t0, on = a < 0 ? 0 : a < .7 && !reduce ? (hash(Math.floor(a * 26)) < a * 1.35 ? 1 : .1) : 1; if (t >= 0 && t < .4 && !reduce) on *= hash(Math.floor(t * 24) + 3) < .35 + t ? 1 : .2;
      cap.position.z = .5 - .4 * dent(t); face.emissiveIntensity = .04 + on * .86; halo.u.al.value = on * .75; lab.set('200 OK', on > .5 ? '#04190b' : '#1d5a34');
    }; return g;
  }
  /* ---------- Ziffernmeer: ein Punkt pro Ziffer, umgeformt auf der Grafikkarte ---------- */
  var N = mobile ? 5200 : 11500, L = 96, shapes = [];
  function fill(f) { var a = new Float32Array(N * 4); for (var i = 0; i < N; i++) { var v = f(i); a[i * 4] = v[0]; a[i * 4 + 1] = v[1]; a[i * 4 + 2] = v[2]; a[i * 4 + 3] = v[3]; } shapes.push(new T.BufferAttribute(a, 4)); }
  /* w = Art * 2 + Helligkeit: 0 fest, 1 Wellenfeld, 2 Kugel, 3 Tunnel */
  function tunnel(i, r0, r1, br) { var arm = i % 7, k = hash(i * 1.7), z = k * L, a = arm / 7 * 6.2832 + k * L * .13 + (hash(i * 3.1) - .5) * .5, r = lerp(r0, r1, Math.pow(hash(i * 5.3), .8)); return [Math.cos(a) * r, Math.sin(a) * r, z, 6 + br * (.35 + .65 * hash(i * 9.1))]; }
  var nt = Math.floor(N * .4);
  fill(function (i) { return tunnel(i, 3.6, 13, 1); });
  /* HTML: die Datei als Textseite, Zeile für Zeile */
  fill(function (i) { if (i < nt) return tunnel(i, 9, 19, .5); var n = i - nt, row = n % 34, ind = Math.floor(hash(row * 2.3) * 5) * 1.1, len = 6 + hash(row * 8.7) * 15, x = hash(i * 1.3); return [-10 + ind + Math.floor(x * len / .3) * .3, 7.6 - row * .46, -9, .035 + .11 * hash(i)]; });
  /* CSS: Pixelraster */
  fill(function (i) { if (i < nt) return tunnel(i, 9, 19, .45); var n = i - nt, c = mobile ? 54 : 92, x = n % c, y = Math.floor(n / c); return [(x - c / 2) * .27, (y - (N - nt) / c / 2) * .27, -7, .03 + .15 * Math.pow(hash(i), 3)]; });
  /* JavaScript: Feld, durch das der Klick als Welle läuft */
  fill(function (i) { if (i < nt * .45) return tunnel(i, 11, 20, .35); var n = i - Math.floor(nt * .45), c = mobile ? 70 : 108, x = n % c, y = Math.floor(n / c), rows = (N - nt * .45) / c; return [(x - c / 2) * (mobile ? .4 : .31), -3.1, (y - rows * .62) * .42, 2 + .16 + .16 * hash(i)]; });
  /* React: Raum aus gleichen Bausteinen */
  fill(function (i) { if (i < nt) return tunnel(i, 10, 20, .4); var n = i - nt, e = Math.ceil(Math.pow(N - nt, 1 / 3)); return [(n % e - e / 2) * 1.35, (Math.floor(n / e) % e - e / 2) * 1.35, -4 - Math.floor(n / e / e) * 1.7, .07 + .3 * Math.pow(hash(i), 4)]; });
  /* Three.js: Boden mit Koordinatenlinien */
  fill(function (i) { if (i < nt) return tunnel(i, 10, 20, .4); var n = i - nt, l = n % 34, t = hash(i * 2.9), v = (l % 17 - 8) * 1.7; t = Math.round((t - .5) * 27.2 / .24) * .24; return l < 17 ? [v, -3.7, t - 3, .05 + .15 * hash(i)] : [t, -3.7, v - 3, .05 + .15 * hash(i)]; });
  /* Online: Kugel aus Längen- und Breitenkreisen */
  fill(function (i) { if (i < nt * .7) return tunnel(i, 11, 20, .4); var y, a, k = hash(i * 4.4); if (i % 5 < 3) { y = Math.sin((Math.floor(k * 15) - 7) / 7.6 * 1.5708); a = hash(i * 6.1) * 6.2832; } else { a = Math.floor(k * 20) / 20 * 6.2832; y = hash(i * 7.7) * 2 - 1; } var r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r, 4 + .13 + .36 * hash(i)]; });

  var atlas = (function () {
    var c = document.createElement('canvas'); c.width = 256; c.height = 256; var x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    ['0', '1'].forEach(function (d, i) {
      x.font = '600 92px ' + MONO; x.filter = 'none'; x.fillText(d, 64 + i * 128, 68);
      x.filter = 'blur(9px)'; x.save(); x.beginPath(); x.rect(i * 128, 128, 128, 128); x.clip(); x.fillText(d, 64 + i * 128, 196); x.fillText(d, 64 + i * 128, 196); x.restore();
    });
    var t = new T.CanvasTexture(c); t.minFilter = T.LinearMipmapLinearFilter; return t;
  })();
  var pg = new T.BufferGeometry(), rnd = new Float32Array(N * 3); for (var ri = 0; ri < N * 3; ri++) rnd[ri] = hash(ri * 1.37 + 5);
  pg.setAttribute('position', shapes[0]); pg.setAttribute('a', shapes[0]); pg.setAttribute('b', shapes[1]); pg.setAttribute('r', new T.BufferAttribute(rnd, 3));
  var pm = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { m: { value: 0 }, t: { value: 0 }, fly: { value: 0 }, rot: { value: 0 }, px: { value: 1 }, foc: { value: 24 }, gr: { value: 0 }, wv: { value: [9, 9, 9, 9] }, gain: { value: 1 }, map: { value: atlas }, c1: { value: lin(0x17c653) }, c2: { value: lin(0xc9ffd9) } },
    vertexShader: 'attribute vec4 a,b; attribute vec3 r; uniform float m,t,fly,rot,px,foc,gr,gain; uniform float wv[4]; varying float br,co,di,ho;' +
      'vec2 ro(vec2 p,float k){ float c=cos(k),s=sin(k); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }' +
      'vec4 place(vec4 q,out float hot){ float k=floor(q.w*.5); float w=q.w-k*2.; vec3 p=q.xyz; hot=0.;' +
      ' if(k>2.5){ p.z=mod(q.z+fly,' + L.toFixed(1) + ')-' + (L - 26).toFixed(1) + '; p.xy=ro(p.xy,rot+p.z*.012); }' +
      ' else if(k>1.5){ p.xz=ro(p.xz,gr); float f=p.z; p=p*4.9+vec3(0.,.55,-3.4); w*=.22+.95*smoothstep(-.35,.95,f); }' +
      ' else if(k>.5){ float d=length(p.xz-vec2(0.,1.2)), h=0.; for(int i=0;i<4;i++){ float g=wv[i]; h+=exp(-g*.75)*exp(-pow(d-g*7.5,2.)*.22)*cos((d-g*7.5)*1.5)*step(g,6.); } p.y+=h*1.5+sin(p.x*.5+t*.8)*.09+sin(p.z*.6-t*.6)*.09; hot=max(h,0.); w+=max(h,0.)*.75; }' +
      ' return vec4(p,w); }' +
      'void main(){ float ha,hb; vec4 A=place(a,ha),B=place(b,hb); float x=clamp(m*1.45-r.x*.45,0.,1.); x=x*x*(3.-2.*x); float s=sin(3.14159*x);' +
      ' vec3 p=mix(A.xyz,B.xyz,x); p.xy=ro(p.xy,s*(.9+r.y*1.1)); p.xy*=1.+s*.35; p.z+=s*(r.z-.35)*16.; br=mix(A.w,B.w,x)*(1.+s*1.1)*gain; ho=mix(ha,hb,x);' +
      ' vec4 v=modelViewMatrix*vec4(p,1.); float z=-v.z; gl_Position=projectionMatrix*v; co=clamp(abs(z-foc)/22.-.18,0.,1.); if(z<foc) co=clamp((foc-z)/12.-.2,0.,1.);' +
      ' br*=exp(-max(z-24.,0.)*.022)*smoothstep(.6,5.,z)*mix(1.,.55,co); float fl=floor(t*(.5+r.y*2.)+r.x*37.); di=step(.5,fract(sin(fl*12.9898+r.z*78.233)*43758.5453));' +
      ' gl_PointSize=min(px*(.27+.17*r.y)*(1.+co*.7)*(1.+ho*.5)/max(z,.1),px*.16); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 c1,c2; varying float br,co,di,ho; void main(){ vec2 u=vec2(gl_PointCoord.x*.5+di*.5,1.-gl_PointCoord.y*.5); float a=mix(texture2D(map,u).a,texture2D(map,u-vec2(0.,.5)).a,co); if(a*br<.004) discard; gl_FragColor=vec4(mix(c1,c2,clamp(br*.55-.15+ho,0.,1.))*a*br*1.7,1.); }'
  });
  var pts = new T.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = -5; scene.add(pts);

  /* ---------- Die Stationen ---------- */
  var G = [], up = [], now = 0, waves = [-99, -99, -99, -99], wi = 0, mx = 0, my = 0, drag = { x: 0, y: 0, vx: 0 };
  for (var gi = 0; gi < 6; gi++) { G.push(new T.Group()); scene.add(G[gi]); }
  function wave() { waves[wi++ % 4] = now; }

  /* 1 · HTML: aus der Datei wird ein Baum */
  (function () {
    var g = G[0], S = STEPS[0], F = '500 52px ' + MONO;
    var nd = [['document', 0, 4.35, -1.2, 3.1], ['html', 0, 2.65, -.8, 1.9], ['head', -2.9, .95, -1.6, 1.9], ['body', 1.2, .95, -.2, 1.9], ['a', 1.2, -.85, .5, 1.25], ['', -1.05, -2.95, 1.3, 5], ['i', 3.75, -2.95, .9, 1.1]].map(function (d, i) {
      var o = new T.Group(); o.position.set(d[1], d[2], d[3]); o.w = d[4];
      o.p = Plate({ w: d[4], h: i === 5 ? 1.5 : .82, r: i === 5 ? .14 : .41, fill: 0x04180c, fa: .92, stroke: GREEN, sa: .75, sw: .017, glow: 0 }); o.add(o.p);
      if (d[0]) { o.l = Label(d[4], .82, d[0], { font: F, color: '#d9ffe6' }); o.l.position.z = .02; o.add(o.l); }
      g.add(o); return o;
    });
    var link = Label(4.8, 1.4, 'Hallo Welt', { font: '400 112px "Times New Roman", Times, serif', color: '#9e9eff', line: 42 }); link.position.z = .03; nd[5].add(link);
    var dot = new T.Mesh(gLed, mLed); dot.position.set(1.02, 0, .05); nd[6].add(dot);
    function edge(a, b) { var p = nd[a].position, r = nd[b].position, A = V(p.x, p.y - .42, p.z), B = V(r.x, r.y + (b === 5 ? .76 : .42), r.z), m = (A.y - B.y) * .55, w = Wire([A, V(A.x, A.y - m, A.z), V(B.x, B.y + m, B.z), B], .02); g.add(w); return w; }
    var ed = [edge(0, 1), edge(1, 2), edge(1, 3), edge(3, 4), edge(4, 5), edge(4, 6)];
    var at = [.0, .18, .42, .42, S[0], S[1], S[2]], ea = [.1, .32, .32, S[0] - .35, S[1] - .35, S[2] - .35], hot = [-9, -9, -9, -9, S[0], S[1], S[2]];
    up[0] = function (st, d, a) {
      nd.forEach(function (o, i) {
        var k = back(st, at[i], at[i] + .75), h = Math.exp(-Math.max(0, st - hot[i]) * 1.5) * (st >= hot[i] && hot[i] > 0 ? 1 : 0), end = seg(st, S[3], S[3] + .8);
        o.scale.setScalar(Math.max(.001, k)); o.position.z = [-1.2, -.8, -1.6, -.2, .5, 1.3, .9][i] + Math.sin(now * .7 + i * 1.7) * .1;
        var on = i > 3 ? 1 : .55; o.p.u.al.value = a; o.p.u.sa.value = on * .7 + h; o.p.u.gl.value = h * .8 + (i === 5 ? end * .28 : 0);
        if (o.l) o.l.material.opacity = a * (i > 3 ? 1 : lerp(.95, .55, seg(st, S[0], S[0] + .6)));
      });
      link.material.opacity = a; ed.forEach(function (w, i) { w.u.dr.value = seg(st, ea[i], ea[i] + .55); w.u.al.value = a; var c = st > S[3] ? ((st - S[3]) * .55 - [0, .3, .3, .6, .9, .9][i]) % 2.4 : -1; w.u.pu.value = c > -.2 && c < 1.2 && i !== 1 ? c : -1; });
      g.rotation.set(-.04 + my * .08, -.32 + mx * .22 + Math.sin(now * .3) * .05, 0);
    };
  })();

  /* 2 · CSS: Schicht für Schicht, dann wird daraus eine echte Taste */
  var K1;
  (function () {
    var g = G[1], S = STEPS[1], r = new T.Group(); g.add(r);
    var grid = Plate({ w: 9.6, h: 4.5, r: .2, sa: .5, sw: .012, dash: 3.2 }), bg = Plate({ w: 6, h: 1.2, fill: 0xff6a1a, fa: 1, sa: 0 }), cont = Plate({ w: 4.1, h: 1.3, stroke: 0x5c1c00, sa: 0, sw: .014 }), pad = Plate({ w: 7.7, h: 2.72, stroke: 0xf1eee7, sa: 0, sw: .016, dash: 4 });
    var o = { align: 'center' }, lf = '400 140px "Times New Roman", Times, serif';
    var t0 = Label(5.4, 1.7, 'Hübsch', { font: lf, color: '#9e9eff', line: 46 }), t1 = Label(5.4, 1.7, 'Hübsch', { font: lf, color: '#232323', line: 46 }), t2 = Label(6, 1.7, 'Hübsch', { font: '600 146px ' + SANS, color: '#232323' });
    r.add(grid, bg, pad, cont, t0, t1, t2); [grid, bg, pad, cont, t0, t1, t2].forEach(function (m, i) { m.renderOrder = i + 1; });
    var tags = [['background', 1], ['padding', 0], ['font', 0]].map(function (q) { var l = Label(3, .5, q[0], { font: '400 48px ' + MONO, color: '#b4f3c8', align: 'left' }); if (mobile) l.scale.setScalar(1.5); r.add(l); return l; });
    var lead = [0, 1, 2].map(function () { var m = new T.Mesh(new T.BoxGeometry(1, .012, .012), new T.MeshBasicMaterial({ color: lin(0x5fc583), transparent: true })); r.add(m); return m; });
    K1 = Pille(); r.add(K1);
    up[1] = function (st, d, a) {
      var c = seg(st, S[5], S[5] + 1.05), ex = seg(st, -.2, .9) * (1 - c), pd = out(st, S[2], S[2] + .9), ra = seg(st, S[3], S[3] + .8), fo = seg(st, S[4], S[4] + .5), co = seg(st, S[1], S[1] + .5), b = out(st, S[0], S[0] + .8), solid = seg(st, S[5] + .55, S[5] + 1.5);
      r.rotation.set(lerp(-.03, -.42, ex) - .12 * solid + my * .12, lerp(-.02, .68, ex) - .42 * solid + mx * .3 + Math.sin(now * .5) * .04, lerp(0, .06, ex)); r.scale.setScalar(lerp(1, .93, ex));
      grid.position.z = -2.1 * ex; grid.u.al.value = a * ex; grid.u.tt.value = now * .12;
      bg.position.z = -.45 * ex; bg.u.al.value = a * b * (solid > .02 ? 0 : 1); bg.u.hs.value.set(lerp(2.2, 3.85, pd) * lerp(.02, 1, b), lerp(.62, 1.36, pd)); bg.u.r.value = 1.36 * ra;
      cont.position.z = .3 * ex; cont.u.sa.value = .8 * pd * (1 - c); cont.u.al.value = a;
      pad.position.z = 1.1 * ex; pad.u.sa.value = .95 * pd * (1 - c); pad.u.hs.value.set(lerp(2.2, 3.85, pd), lerp(.62, 1.36, pd)); pad.u.r.value = 1.36 * ra; pad.u.al.value = a;
      [t0, t1, t2].forEach(function (m) { m.position.z = .3 * ex + .02; m.visible = solid < .02; });
      t0.material.opacity = a * (1 - co); t1.material.opacity = a * co * (1 - fo); t2.material.opacity = a * fo;
      [[-.45, b, 2.6, -1.36], [1.1, pd, 3.4, 1.36], [.3, fo, 2.4, .5]].forEach(function (q, i) { var z = q[0] * ex, k = q[1] * (1 - c), yy = [-3.15, 2.3, -.0][i], xx = [1.2, -3.8, 4.95][i]; tags[i].position.set(xx + (mobile ? 2.2 : 1.55), yy, z); tags[i].material.opacity = a * k * ex; lead[i].visible = k * ex > .01; lead[i].material.opacity = a * k * ex * .8; if (i === 2) { lead[i].position.set(3.8, 0, z); lead[i].scale.set(2.2, 1, 1); lead[i].rotation.z = 0; } else { lead[i].position.set(xx - .15, i ? 1.85 : -2.3, z); lead[i].scale.set(i ? .95 : 1.8, 1, 1); lead[i].rotation.z = Math.PI / 2; } });
      K1.visible = solid > .02; K1.scale.set(1, 1, Math.max(.02, solid)); K1.position.z = -.9 * solid; K1.tick(now);
    };
  })();

  /* 3 · JavaScript: der Klick läuft als Welle durch das Ziffernfeld */
  var K2;
  (function () {
    var g = G[2], S = STEPS[2]; K2 = Alarm(); g.add(K2);
    var ret = Plate({ w: 9.6, h: 5.1, r: .1, corner: 1, sw: .03, sa: 1 }); ret.position.z = .9; K2.add(ret);
    var ring = [0, 1].map(function () { var p = Plate({ w: 3.44, h: 3.44, r: 1.72, sw: .026 }); p.position.x = -2.25; K2.add(p); return p; });
    var cur = (function () { var c = document.createElement('canvas'); c.width = 256; c.height = 256; var x = c.getContext('2d'); x.lineJoin = 'miter'; x.beginPath(); [[40, 20], [40, 200], [82, 162], [112, 232], [146, 217], [117, 150], [176, 150]].forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 12; x.strokeStyle = '#0a0a0a'; x.stroke(); var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; var m = new T.Mesh(new T.PlaneGeometry(1.7, 1.7), new T.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, fog: false })); m.renderOrder = 20; g.add(m); return m; })();
    var done = false;
    up[2] = function (st, d, a) {
      var f = out(st, S[0], S[0] + .8), l = seg(st, S[1], S[1] + .4);
      if (st < S[2]) { done = false; K2.i = K2.old = 0; K2.press = -9; } else if (!done) { done = true; if (st < S[2] + .5 && !reduce) press(2, 0); else if (!K2.i) K2.i = K2.old = 1; }
      K2.position.set(0, .85 + Math.sin(now * .9) * .1, .6); K2.rotation.set(-.36 + my * .14, -.24 + mx * .3 + Math.sin(now * .45) * .04, .03); K2.scale.setScalar(.94); K2.tick(now);
      ret.scale.setScalar(lerp(1.7, 1, f)); ret.u.al.value = a * f * (1 - seg(st, S[2] - .1, S[2] + .35)); ret.u.sc.value.copy(lin(l > .5 ? ORANGE : GREEN));
      ring.forEach(function (p, i) { var c = ((now * .55 + i * .5) % 1), k = l * a * (st < S[2] ? 1 : 0); p.scale.setScalar(1 + c * .5); p.u.al.value = k * (1 - c) * .8; p.position.z = .75; });
      var m = seg(st, S[1] + .1, S[2] - .12), aw = seg(st, S[2] + .5, S[2] + 1.3); cur.position.set(lerp(7.5, -1.2, m) + aw * 1.4, lerp(-5, -.35, m) - aw * 1.5, 3); cur.material.opacity = a * seg(st, S[1] + .1, S[1] + .4) * (1 - aw); cur.scale.setScalar(1 - .14 * Math.exp(-Math.pow((st - S[2] - .04) * 14, 2)));
    };
  })();

  /* 4 · React: ein Bauplan, drei Tasten. Danach ändert sich nur, was anders ist */
  var K3 = [];
  (function () {
    var g = G[3], S = STEPS[3], P = [[-3.55, -.95, -.7], [.1, -1.3, .3], [3.75, -1.65, 1.3]], r = new T.Group(); g.add(r); r.position.y = .75;
    var bp = new T.Group(); bp.position.set(-.1, 3.5, -.6); r.add(bp); var pl = Plate({ w: 4.7, h: 1.45, r: .3, fill: 0x04180c, fa: .9, sw: .018, dash: 3.4 }), nm = Label(4.4, 1, '<Taste />', { font: '500 76px ' + MONO, color: '#eafff0' }); nm.position.z = .02; bp.add(pl, nm);
    var wires = P.map(function (p, i) { K3.push(Taste(i)); r.add(K3[i]); var A = V(-.1 + (i - 1) * .9, 2.75, -.6), B = V(p[0], p[1] + 1.65, p[2] + .3), m = (A.y - B.y) * .55, w = Wire([A, V(A.x, A.y - m, A.z), V(B.x, B.y + m, B.z), B], .024); r.add(w); return w; });
    var halo = P.map(function (p, i) { var h = Plate({ w: 3.3, h: 3.3, r: .5, stroke: ORANGE, sw: .03, glow: .9 }); h.position.z = .05; K3[i].add(h); return h; });
    var gh = []; for (var c = 1; c < 3; c++) P.forEach(function (p, i) { var h = Plate({ w: 3.3, h: 3.3, r: .5, sw: .014, sa: .6, fill: 0x04180c, fa: .35 }); h.position.set(p[0] + c * .1, p[1] - c * 3.75, p[2] - c * .5); h.c = c + i * .3; r.add(h); gh.push(h); });
    K3.hit = -9; K3.who = 0; var done = false;
    K3.change = function (i) { K3.who = i; K3.hit = now; K3[i].press = now; K3.forEach(function (k, j) { var on = j === i ? !k.on : false; if (on !== k.on) { k.on = on; if (opt.change) opt.change(3, { i: j, on: on }); } }); };
    up[3] = function (st, d, a, dt) {
      if (st < 5) { done = false; K3.forEach(function (k) { k.on = false; }); K3.hit = -9; } else if (!done) { done = true; if (st < 5.5 && !reduce) K3.change(0); }
      r.rotation.set(.1 + my * .1, -.36 + mx * .26 + Math.sin(now * .35) * .04, 0);
      var b = back(st, S[0], S[0] + .8); bp.scale.setScalar(Math.max(.001, b)); pl.u.al.value = a; pl.u.tt.value = now * .25; nm.material.opacity = a; pl.u.gl.value = Math.exp(-Math.max(0, st - S[0]) * 1.4) * .7 * b;
      K3.forEach(function (k, i) {
        var t = S[i + 1], e = out(st, t + .15, t + 1), h = Math.exp(-(now - K3.hit) * 1.3) * (K3.who === i ? 1 : 0);
        k.visible = e > .001; k.position.set(lerp(-.1, P[i][0], e), lerp(3.2, P[i][1], e) + Math.sin(now * .8 + i * 1.3) * .06, lerp(-.6, P[i][2], e) + h * .3); k.rotation.y = (1 - e) * 2.4; k.scale.setScalar(Math.max(.001, e)); k.tick(now, dt || .016);
        halo[i].u.al.value = Math.max(h, k.k * .38) * a; wires[i].u.dr.value = seg(st, t - .25, t + .4); wires[i].u.al.value = a; var c = st > 5 && K3.who === i ? (now - K3.hit) * 1.6 : -1; wires[i].u.pu.value = c >= 0 && c < 1.3 ? c : -1;
      });
      gh.forEach(function (h) { h.u.al.value = a * seg(st, S[3] + .4 + h.c * .16, S[3] + 1.1 + h.c * .16) * (.8 - h.c * .24); });
    };
  })();

  /* 5 · Three.js: Umriss, Tiefe, Material, Licht */
  var spin;
  (function () {
    var g = G[4], S = STEPS[4]; spin = new T.Group(); g.add(spin);
    var k = Regler(); spin.add(k); var wmat = new T.LineBasicMaterial({ color: lin(GREEN).multiplyScalar(1.1), transparent: true, fog: false }), w = new T.Group();
    [[disc(3.6, .6, .1, 0, 0, 48), 0], [disc(2.7, 1.5, .1, 0, 0, 44), .6], [disc(2.12, .2, .06, 0, 0, 36), 2.02]].forEach(function (q) { var l = new T.LineSegments(new T.EdgesGeometry(q[0], 4), wmat); l.position.z = q[1]; w.add(l); }); w.add(new T.LineSegments(new T.WireframeGeometry(new T.CylinderGeometry(2.7, 2.7, 1.5, 44, 3, true)), wmat)); w.children[3].rotation.x = Math.PI / 2; w.children[3].position.z = 1.35; w.add(new T.LineSegments(new T.WireframeGeometry(new T.CircleGeometry(2.1, 36)), wmat)); w.children[4].position.z = 2.22; spin.add(w);
    var cs = new T.Plane(), cw = new T.Plane(); k.all.forEach(function (m) { m.clippingPlanes = [cs]; }); wmat.clippingPlanes = [cw];
    var scan = Plate({ w: 3.4, h: 8, r: .05, stroke: 0xb8ffd0, sw: .02, fill: 0x2bff6a, fa: .1, glow: .5 }); scan.rotation.y = Math.PI / 2; spin.add(scan);
    var bulb = new T.Mesh(new T.SphereGeometry(.2, 20, 14), new T.MeshBasicMaterial({ color: lin(0xfff0dc).multiplyScalar(3), fog: false })), lamp = new T.PointLight(0xffe9cf, 0, 30, 1.2); bulb.add(lamp); g.add(bulb);
    function orb(o, v) { return v.set(Math.cos(o) * 5.7, Math.sin(o) * 2 + 1.3, Math.sin(o) * 4.4 + 1); }
    var orbit = Wire((function () { var a = []; for (var i = 0; i <= 40; i++) a.push(orb(i / 40 * 6.28319, V(0, 0, 0))); return a; })(), .012); g.add(orbit);
    var ax = [[0xff6a1a, 1, 0, 0], [0x3dff7a, 0, 1, 0], [0x7aa8ff, 0, 0, 1]].map(function (q) { var m = new T.Mesh(new T.CylinderGeometry(.018, .018, 1, 6), new T.MeshBasicMaterial({ color: lin(q[0]).multiplyScalar(1.6), transparent: true })), l = Label(.5, .5, q[1] ? 'x' : q[2] ? 'y' : 'z', { font: '500 50px ' + MONO, color: '#' + q[0].toString(16) }); m.d = V(q[1], q[2], q[3]); m.quaternion.setFromUnitVectors(V(0, 1, 0), m.d); spin.add(m, l); m.l = l; return m; });
    var n = V(0, 0, 0), p = V(0, 0, 0), qt = new T.Quaternion();
    up[4] = function (st, d, a, dt) {
      if (!drag.on) { drag.vx *= Math.exp(-dt * 2.2); drag.x += drag.vx * dt; var full = Math.round(drag.x / 6.28319) * 6.28319; drag.x += (full - drag.x) * (1 - Math.exp(-dt * 1.1)); } drag.y *= drag.on ? 1 : Math.exp(-dt * .9);
      spin.rotation.set(.3 + my * .12 + drag.y + Math.sin(now * .5) * .05, lerp(-.02, -.62, seg(st, S[0] + .5, S[0] + 1.9)) + mx * .3 + drag.x + Math.sin(now * .33) * .16, 0); spin.position.set(0, .1, 0);
      var dp = lerp(.012, 1, seg(st, S[0] + .75, S[0] + 1.9)), sc = seg(st, S[1], S[1] + 1.5), li = seg(st, S[2], S[2] + 1); w.scale.z = dp; k.scale.z = dp; spin.updateMatrixWorld(true);
      var x = lerp(-3.9, 3.9, sc); spin.getWorldQuaternion(qt); n.set(1, 0, 0).applyQuaternion(qt); p.set(x, 0, 0).applyMatrix4(spin.matrixWorld); cw.setFromNormalAndCoplanarPoint(n, p); n.negate(); cs.setFromNormalAndCoplanarPoint(n, p);
      wmat.opacity = a * seg(st, S[0], S[0] + .5); k.visible = sc > 0; k.gap.visible = sc > .98; k.knob.rotation.z = -.5 - now * .22; scan.position.x = x; scan.position.z = 1; scan.u.al.value = a * Math.sin(sc * Math.PI); w.visible = sc < .999;
      k.mats.forEach(function (m, i) { m.envMapIntensity = lerp(.14, i === 1 ? 2.2 : 1.3, li); }); sunK = li;
      orb(now * .7 + 2.2, bulb.position); bulb.scale.setScalar(Math.max(.001, li)); lamp.intensity = li * 1.1; orbit.u.al.value = a * li * .8;
      ax.forEach(function (m, i) { var e = out(st, S[0] - .1 + i * .08, S[0] + .7 + i * .08), l = [4.7, 4.5, 4][i] * e; m.scale.y = Math.max(.001, l); m.position.copy(m.d).multiplyScalar(l / 2); m.l.position.copy(m.d).multiplyScalar(l + .35); m.l.quaternion.copy(qt).invert(); var z = i === 2 ? 1 - sc : 1; m.material.opacity = a * .8 * z; m.l.material.opacity = a * e * z; });
    };
  })();
  var sunK = 1;
  /* 6 · Online: Anfrage hin, Antwort zurück, der Knopf ist da */
  var K5;
  (function () {
    var g = G[5], S = STEPS[5], w = new T.Group(), R = 4.9; w.position.set(0, .55, -3.4); g.add(w);
    function pt(la, lo) { la *= .01745; lo *= .01745; return V(Math.sin(lo) * Math.cos(la) * R, Math.sin(la) * R, Math.cos(lo) * Math.cos(la) * R); }
    var srv = pt(38, 24), cl = [pt(2, -38), pt(52, -44), pt(-24, 14), pt(10, 66), pt(66, 40), pt(-30, -52), pt(-14, 52)];
    var sd = new T.Mesh(new T.SphereGeometry(.15, 20, 14), mLed); sd.position.copy(srv); w.add(sd);
    var sr = Plate({ w: .9, h: .9, r: .45, stroke: ORANGE, sw: .02, glow: .4 }); sr.position.copy(srv).multiplyScalar(1.01); sr.lookAt(srv.clone().multiplyScalar(2)); w.add(sr);
    var nodes = [], arcs = cl.map(function (c, i) { var m = c.clone().add(srv).multiplyScalar(.5), h = 1 + c.distanceTo(srv) * .085; m.normalize().multiplyScalar(R * h); var a = Wire([c, c.clone().lerp(m, .75).normalize().multiplyScalar(R * h), srv.clone().lerp(m, .75).normalize().multiplyScalar(R * h), srv], .034); a.u.ln.value = .12; w.add(a); var b = new T.Mesh(new T.SphereGeometry(i ? .07 : .12, 14, 10), new T.MeshBasicMaterial({ color: lin(0xc9ffd9).multiplyScalar(2.4), fog: false })); b.position.copy(c); w.add(b); nodes.push(b); return a; });
    K5 = Schild(); g.add(K5);
    up[5] = function (st, d, a) {
      var rot = -.12 + Math.sin(now * .16) * .22 + mx * .25; pm.uniforms.gr.value = -rot; w.rotation.set(0, rot, 0);
      var on = seg(st, S[1] - .5, S[1] - .1); sd.scale.setScalar(.001 + back(st, .2, .7) * (1 + .25 * Math.sin(now * 4) * on)); var c = (now * .7) % 1; sr.scale.setScalar(.6 + c * 1.6); sr.u.al.value = a * on * (1 - c);
      arcs.forEach(function (w, i) { var t = i ? S[1] + .1 + i * .13 : S[0]; w.u.dr.value = i ? 1 : seg(st, t, t + 1.1); w.u.al.value = a * (i ? seg(st, t, t + .6) : 1); var p; if (st < S[1]) p = i ? -1 : clamp((st - t) / 1.3, -.2, 1.2); else { p = 1.2 - ((st - S[1]) * .62 + i * .37) % 1.7; var bo = now - K5.press; if (bo >= 0 && bo < 1.3 && !reduce) p = 1.2 - bo * 1.05; } w.u.pu.value = p > -.2 && p < 1.2 ? p : -1; w.u.ba.value = (i ? .42 : .7) + (reduce ? 0 : 1.1 * Math.exp(-Math.max(0, now - K5.press) * 2.2)); });
      nodes.forEach(function (n, i) { n.scale.setScalar(Math.max(.001, i ? back(st, S[1] + i * .13, S[1] + .6 + i * .13) : back(st, .1, .7))); });
      var e = out(st, S[2], S[2] + 1.2); K5.visible = e > .001; K5.position.set(0, lerp(.2, -2.7, e) + Math.sin(now * .8) * .07, lerp(-2, 3.6, e)); K5.rotation.set(-.16 + my * .16, -.2 + mx * .34 + (1 - e) * 1.6, 0); K5.scale.setScalar(Math.max(.001, .74 * e)); K5.tick(now, st, S[2] + .75);
    };
  })();

  /* ---------- Nachbearbeitung: Leuchten, Randabdunklung, feines Korn ---------- */
  var ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(); quad.frustumCulled = false; qs.add(quad);
  function rt(s) { return new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: s || 0, depthBuffer: !!s }); }
  var R0 = rt(mobile ? 2 : 4), A1 = rt(), B1 = rt(), A2 = rt(), B2 = rt(), VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
  function pass(fs, un) { return new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;' + fs, uniforms: un, depthTest: false, depthWrite: false }); }
  var pBright = pass('uniform sampler2D s; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.)*px; vec3 k=min(texture2D(s,u+o).rgb,vec3(6.)); float l=max(k.r,max(k.g,k.b)); c+=k*smoothstep(.85,2.1,l); } gl_FragColor=vec4(c*.25,1.); }', { s: { value: null }, px: { value: new T.Vector2() } });
  var pBlur = pass('uniform sampler2D s; uniform vec2 d; void main(){ vec3 c=texture2D(s,u).rgb*.2; c+=(texture2D(s,u+d*1.4).rgb+texture2D(s,u-d*1.4).rgb)*.18; c+=(texture2D(s,u+d*3.3).rgb+texture2D(s,u-d*3.3).rgb)*.12; c+=(texture2D(s,u+d*5.3).rgb+texture2D(s,u-d*5.3).rgb)*.07; c+=(texture2D(s,u+d*7.4).rgb+texture2D(s,u-d*7.4).rgb)*.03; gl_FragColor=vec4(c,1.); }', { s: { value: null }, d: { value: new T.Vector2() } });
  var pEnd = pass('uniform sampler2D s,b,g; uniform vec2 c; uniform float as,sp,t; vec3 sh(vec3 x){ return mix(x,.72+(1.-exp(-(x-.72)/.28))*.28,step(.72,x)); }' +
    'void main(){ vec2 v=u-c; float r=length(v*vec2(as,1.)); vec2 o=v*sp*.007; vec3 k=vec3(texture2D(s,u+o).r,texture2D(s,u).g,texture2D(s,u-o).b); vec3 bl=texture2D(b,u).rgb*.38+texture2D(g,u).rgb*.4;' +
    'k+=bl; k+=vec3(.0012,.012,.0046)*' + (mobile ? '.45' : '1.') + '*exp(-r*r*2.4); k*=1.-smoothstep(.45,1.5,r)*.45; k=sh(k); k=mix(12.92*k,1.055*pow(max(k,0.),vec3(1./2.4))-.055,step(.0031308,k)); k+=(fract(sin(dot(u*vec2(913.,717.)+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.022; gl_FragColor=vec4(k,1.); }',
    { s: { value: null }, b: { value: null }, g: { value: null }, c: { value: new T.Vector2(.5, .5) }, as: { value: 1 }, sp: { value: 0 }, t: { value: 0 } });
  function run(m, target) { quad.material = m; rn.setRenderTarget(target); rn.render(qs, ortho); }

  /* ---------- Ablauf ---------- */
  var box = { cx: .7, cy: .5, w: .5, h: .8 }, dist = 24, cur = [-2, -2], speed = 0, cp = V(0, 0, 0), look = V(0, 0, 0);
  function size(w, h) {
    W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 1.6) * q; rn.setPixelRatio(1); var a = Math.round(W * dpr), b = Math.round(H * dpr);
    rn.setSize(a, b, false); R0.setSize(a, b); A1.setSize(a >> 2, b >> 2); B1.setSize(a >> 2, b >> 2); A2.setSize(a >> 4, b >> 4); B2.setSize(a >> 4, b >> 4);
    cam.aspect = W / H; box = opt.box(); var need = mobile ? 10.4 : 11.4, hv = Math.max(need / box.h, (mobile ? 10.2 : 11) / box.w / cam.aspect); dist = hv / 2 / Math.tan(15 * Math.PI / 180);
    cam.setViewOffset(W, H, (.5 - box.cx) * W, (.5 - box.cy) * H, W, H); cam.updateProjectionMatrix();
    pm.uniforms.px.value = (mobile ? 1.4 : 1) * b / 2 / Math.tan(15 * Math.PI / 180); pEnd.uniforms.c.value.set(box.cx, 1 - box.cy); pEnd.uniforms.as.value = W / H;
  }
  /* s: -1 = Tunnel, 0…5 = Stationen; st = Zeit seit Ankunft; rush = Tempo des Hinflugs */
  function render(time, dt, s, st, rush, ds) {
    now = time; var i0 = clamp(Math.floor(s), -1, 4), m = clamp(s - i0, 0, 1);
    if (cur[0] !== i0) { cur[0] = i0; pg.setAttribute('a', shapes[i0 + 1]); pg.setAttribute('b', shapes[i0 + 2]); }
    speed += ((Math.abs(ds) * 1.1 + rush) - speed) * (1 - Math.exp(-dt * 8));
    var u = pm.uniforms; u.m.value = m; u.t.value = time; u.fly.value = (u.fly.value + (reduce ? 0 : dt * (1.1 + rush * 95)) + (reduce ? 0 : ds * dt * 26) + L * 4) % L; u.rot.value += (reduce ? 0 : dt * (.03 + rush * 1.1)) + (reduce ? 0 : ds * dt * .35);
    for (var i = 0; i < 4; i++) u.wv.value[i] = clamp(time - waves[i], 0, 9); u.gain.value = 1 / (1 + speed * .55); u.foc.value = dist;
    sunK = 1; var hs = Math.round(s);
    for (i = 0; i < 6; i++) {
      var d = s - i, v = d > -.8 && d < .52, k; G[i].visible = v; if (!v) continue;
      var a = clamp((d + .8) / .5, 0, 1); a = a * a * (3 - 2 * a) * (1 - clamp((d - .3) / .2, 0, 1)), k = d < 0 ? -Math.pow(-d, 1.25) * 58 : Math.pow(d, 1.5) * 62;
      G[i].position.set(d > 0 ? d * d * 14 : 0, d > 0 ? d * d * 5 : d * d * -2, k); G[i].rotation.z = d * .5;
      up[i](i === hs ? st[i] : st[i], d, a, dt);
    }
    sun.intensity = .74 * (s > 3.5 && s < 4.5 ? lerp(.08, 1, sunK) : 1); rim.intensity = 1.6;
    cp.set(mx * 1.1, -my * .7 + .2, dist); cam.position.copy(cp); look.set(mx * .15, 0, 0); cam.lookAt(look); cam.rotateZ(Math.sin(clamp(s - Math.floor(s), 0, 1) * Math.PI) * .12 * (s > 0 ? 1 : 0) + rush * .5);
    var fv = 30 + Math.min(34, speed * 13); if (Math.abs(fv - cam.fov) > .01) { cam.fov = fv; cam.updateProjectionMatrix(); }
    rn.setClearColor(0x000201, 1); rn.setRenderTarget(R0); rn.clear(); rn.render(scene, cam);
    pBright.uniforms.s.value = R0.texture; pBright.uniforms.px.value.set(1 / R0.width, 1 / R0.height); run(pBright, A1);
    [[A1, B1, 1], [A1, B1, 2.2]].forEach(function (q) { pBlur.uniforms.s.value = q[0].texture; pBlur.uniforms.d.value.set(q[2] / A1.width, 0); run(pBlur, q[1]); pBlur.uniforms.s.value = q[1].texture; pBlur.uniforms.d.value.set(0, q[2] / A1.height); run(pBlur, q[0]); });
    pBlur.uniforms.s.value = A1.texture; pBlur.uniforms.d.value.set(1 / A2.width, 0); run(pBlur, B2); pBlur.uniforms.s.value = B2.texture; pBlur.uniforms.d.value.set(0, 1 / A2.height); run(pBlur, A2); pBlur.uniforms.s.value = A2.texture; pBlur.uniforms.d.value.set(2 / A2.width, 0); run(pBlur, B2); pBlur.uniforms.s.value = B2.texture; pBlur.uniforms.d.value.set(0, 2 / A2.height); run(pBlur, A2);
    var e = pEnd.uniforms; e.s.value = R0.texture; e.b.value = A1.texture; e.g.value = A2.texture; e.sp.value = Math.min(speed, 2); e.t.value = reduce ? 0 : time % 10; run(pEnd, null);
  }
  function press(i, j) { if (i === 1) K1.press = now; else if (i === 2) { var x = K2.hit(); wave(); if (opt.change) opt.change(2, x); } else if (i === 3) K3.change(j); else if (i === 5) { K5.press = now; if (opt.change) opt.change(5); } }
  /* Lage einer Taste auf dem Bildschirm, für die echten (unsichtbaren) Knöpfe darüber */
  var v3 = V(0, 0, 0);
  function rect(k) { var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (var i = 0; i < 4; i++) { v3.set(i % 2 ? k.ext[0] : -k.ext[0], i < 2 ? k.ext[1] : -k.ext[1], .8).applyMatrix4(k.matrixWorld).project(cam); var x = (v3.x * .5 + .5) * W, y = (-v3.y * .5 + .5) * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, y0, x1 - x0, y1 - y0]; }
  /* alles einmal zeichnen, damit der Flug später nirgends stockt */
  size(canvas.clientWidth || 800, canvas.clientHeight || 600); G.forEach(function (g, i) { G.forEach(function (o, j) { o.visible = i === j; }); up[i](i === 1 ? 5.5 : i === 4 ? 3.2 : 99, 0, 1, .016); rn.setRenderTarget(R0); rn.render(scene, cam); g.visible = false; }); rn.setRenderTarget(null);
  return {
    size: size, render: render, drag: drag,
    mouse: function (x, y) { mx = x; my = y; },
    keys: function (i) { return i === 2 ? [K2] : i === 3 ? K3 : i === 5 ? [K5] : i === 1 ? [K1] : []; }, rect: rect,
    press: press,
    quality: function (k) { q = k; size(W, H); }, info: rn.info
  };
};
