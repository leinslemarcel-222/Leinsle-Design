/* ===== Intro, Teil 2: Ein Hammer zerschlägt die alte Seite (Three.js r149) =====
   Physikalisches Modell statt Effekt:
   · Der Hammer wird von jemandem außerhalb des Bildes geführt: Schulter → Unterarm → Handgelenk → Stiel.
     Ausholen, kurzes Zögern, dann Abschwung mit konstanter Winkelbeschleunigung und Handgelenk-Peitsche.
     Die Schlagfläche trifft plan auf die Scheibe (Geschwindigkeit am Kopf ≈ 6 m/s).
   · Die alte Seite ist eine Glasscheibe. Der Bruch folgt dem Muster von Floatglas (Radial- und Ringrisse).
     Scherben nahe dem Treffer bekommen den Impuls des Hammers (in die Scheibe hinein), alle fallen mit g = 9,81 m/s².
   · Maßstab: Der Hammerstiel (33 cm) ist das Lineal – daraus folgen Pixel pro Meter für Schwerkraft und Tempo.
   · Der Aufprall läuft in Zeitlupe wie mit einer Hochgeschwindigkeitskamera: Die Physik bleibt gleich, nur die Abspielrate ändert sich.
   Alles ist eine reine Funktion der Zeit (render(t)) – ruckelfrei auch bei schwankender Bildrate, und prüfbar (window.__intro.seek). */
(function () {
  var root = document.documentElement;
  var overlay = document.getElementById('intro');
  if (!overlay) return;
  if (!root.classList.contains('intro-run') || !window.Retro) { overlay.remove(); root.classList.remove('intro-run', 'intro-hold', 'intro-veil'); window.dispatchEvent(new Event('intro:done')); return; }

  var retro = window.Retro;
  var glc = document.getElementById('intro-gl');
  var skipBtn = overlay.querySelector('.intro__skip');
  var wrap = document.querySelector('.wrap');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (wrap) wrap.inert = true;

  /* ---------- Zeitplan (Sekunden ab Auslösung; vor dem Treffer ist Echtzeit = Physikzeit) ---------- */
  var AUTO = 0.5;                               // alte Seite allein sichtbar, dann holt der Hammer aus
  var T_LIFT = 0.62, T_AIM = 0.86, T_HIT = 1.06; // anheben · zögern · zuschlagen (Abschwung 0,2 s)
  var U_TITLE = 0.2, U_REVEAL = 0.78, U_END = 1.5; // nach dem Treffer, Echtzeit
  var T_END = T_HIT + U_END;                     // ≈ 3,1 s ab Seitenaufruf bis zur fertigen Seite

  /* Zeitlupe: Abspielrate 9 % direkt nach dem Treffer, weich zurück auf 100 % */
  function rate(u) { var x = clamp01((u - 0.05) / 1.15); return 0.09 + 0.91 * x * x * (3 - 2 * x); }
  var DT = 0.004, NT = 900, TAU = [0];
  for (var ti = 1; ti <= NT; ti++) TAU[ti] = TAU[ti - 1] + DT * 0.5 * (rate((ti - 1) * DT) + rate(ti * DT));
  function physT(t) {
    if (t <= T_HIT) return t;
    var u = t - T_HIT, f = u / DT, i = Math.floor(f);
    if (i >= NT) return T_HIT + TAU[NT] + (u - NT * DT);
    return T_HIT + TAU[i] + (TAU[i + 1] - TAU[i]) * (f - i);
  }

  var state = 'idle', engine = null, rafId = 0, tPlay = 0, lastNow = 0, impacted = false, skipping = false, revealed = false, titled = false;

  /* ---------- Auslöser: Scrollen, Wischen, Tasten, Klick oder Zeit ---------- */
  var KEYS = { ' ': 1, ArrowDown: 1, PageDown: 1, End: 1, Spacebar: 1, ArrowUp: 1, PageUp: 1, Home: 1 };
  function onWheel(e) { if (!revealed) e.preventDefault(); go(); }
  function onTouch(e) { if (!revealed && e.cancelable) e.preventDefault(); go(); }
  function onKey(e) {
    if (e.key === 'Escape') { skip(); return; }
    if (KEYS[e.key] && !(document.activeElement === skipBtn && (e.key === ' ' || e.key === 'Enter'))) { if (!revealed) e.preventDefault(); go(); }
  }
  function onPointer(e) { if (!e.target.closest('.intro__skip')) go(); }
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('touchmove', onTouch, { passive: false });
  window.addEventListener('keydown', onKey);
  overlay.addEventListener('pointerdown', onPointer);
  function unbind() {
    window.removeEventListener('wheel', onWheel); window.removeEventListener('touchmove', onTouch);
    window.removeEventListener('keydown', onKey); overlay.removeEventListener('pointerdown', onPointer);
  }
  skipBtn.addEventListener('click', skip);

  var autoTimer = 0;
  function arm() {
    if (document.hidden) { document.addEventListener('visibilitychange', function v() { if (!document.hidden) { document.removeEventListener('visibilitychange', v); arm(); } }); return; }
    autoTimer = setTimeout(go, Math.max(0, AUTO * 1000 - (performance.now() - retro.t0)));
  }

  function go() {
    if (state !== 'idle') return;
    state = 'running'; clearTimeout(autoTimer);
    if (reduce || !engine) return softExit(reduce ? 450 : 700, !reduce);
    tPlay = 0; lastNow = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    tPlay += Math.min(0.05, Math.max(0, (now - lastNow) / 1000)); lastNow = now;
    step(tPlay);
    try { engine.render(tPlay); }
    catch (err) { cancelAnimationFrame(rafId); if (window.console) console.warn('Intro: 3D abgebrochen', err); return softExit(450, false); }
    if (tPlay >= T_END) finish();
  }
  /* Ereignisse auf der Zeitachse */
  function step(t) {
    if (!impacted && t >= T_HIT) impact();
    if (!titled && t >= T_HIT + U_TITLE) { titled = true; overlay.classList.add('is-title'); }
    if (!revealed && t >= T_HIT + U_REVEAL) reveal();
  }

  function impact() {
    impacted = true;
    retro.freeze();
    engine.uploadSite();
    retro.canvas.style.visibility = 'hidden';
    overlay.classList.add('is-broken');
  }

  /* Profi-Seite übernehmen: Ereignis für die Seite, die ihren eigenen Auftritt spielt */
  function reveal() {
    if (revealed) return; revealed = true;
    overlay.classList.add('is-leaving');
    root.classList.remove('intro-veil');
    window.dispatchEvent(new Event('intro:reveal'));
  }

  /* Ohne 3D (oder bei „Bewegung reduzieren“): alte Seite weich ausblenden bzw. wegschieben */
  function softExit(ms, push) {
    retro.stop();
    reveal();
    var c = retro.canvas;
    c.style.transition = push ? 'transform ' + ms + 'ms cubic-bezier(.6,0,.9,.4), opacity ' + ms + 'ms ease' : 'opacity ' + ms + 'ms ease';
    c.style.transformOrigin = '0 50%';
    requestAnimationFrame(function () {
      if (push) c.style.transform = 'translateX(115%) rotate(10deg)';
      c.style.opacity = '0';
      overlay.style.transition = 'background-color ' + ms + 'ms ease'; overlay.style.backgroundColor = 'transparent';
    });
    setTimeout(finish, ms + 30);
  }

  function skip() {
    if (state === 'done' || skipping) return;
    skipping = true; clearTimeout(autoTimer);
    state = 'running'; cancelAnimationFrame(rafId);
    retro.stop();
    reveal();
    overlay.style.transition = 'opacity 280ms ease'; overlay.style.opacity = '0';
    setTimeout(finish, 300);
  }

  function finish() {
    if (state === 'done') return;
    state = 'done'; cancelAnimationFrame(rafId); clearTimeout(autoTimer); unbind();
    retro.stop();
    if (engine) engine.dispose();
    overlay.remove();
    if (!revealed) reveal();
    root.classList.remove('intro-run', 'intro-hold', 'intro-veil');
    if (wrap) wrap.inert = false;
    window.dispatchEvent(new Event('intro:done'));
  }

  /* Größenänderung vor dem Schlag: neu aufbauen. Währenddessen: weiterlaufen (Bild wird nur gestreckt). */
  var rt = 0;
  window.addEventListener('resize', function () {
    if (state !== 'idle') return;
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (state !== 'idle') return;
      retro.relayout();
      if (engine) {
        engine.dispose(); engine = null;
        var fresh = glc.cloneNode(false); glc.parentNode.replaceChild(fresh, glc); glc = fresh;
        try { engine = createEngine(); } catch (e) { engine = null; }
      }
    }, 160);
  });

  /* ---------- 3D laden (Bibliothek liegt als Text in der Seite und wird nur hier ausgeführt) ---------- */
  if (!reduce) {
    try {
      if (!window.THREE) {
        var src = document.getElementById('three-src');
        if (src) { var sc = document.createElement('script'); sc.textContent = src.textContent; document.head.appendChild(sc); src.remove(); }
      }
      if (window.THREE) engine = createEngine();
    } catch (err) { engine = null; if (window.console) console.warn('Intro ohne 3D:', err); }
  }
  arm();

  /* ===================================================================== */
  function createEngine() {
    var THREE = window.THREE;
    var sz = retro.size(), W = sz.W, H = sz.H, dpr = sz.dpr;
    var small = W < 700;

    var renderer = new THREE.WebGLRenderer({ canvas: glc, alpha: true, antialias: true, powerPreference: 'high-performance', premultipliedAlpha: true });
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    glc.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (state === 'running' && !skipping) skip(); });

    var scene = new THREE.Scene();
    var FOV = 30, D = (H / 2) / Math.tan(FOV / 2 * Math.PI / 180);
    var camera = new THREE.PerspectiveCamera(FOV, W / H, 10, D * 6);
    camera.position.set(0, 0, D);

    /* Studio-Umgebung für glaubwürdige Stahlreflexe */
    var pmrem = new THREE.PMREMGenerator(renderer);
    var envScene = new THREE.Scene();
    var boxGeo = new THREE.BoxGeometry(1, 1, 1);
    var room = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0x0d0e10, side: THREE.BackSide }));
    room.scale.setScalar(40); envScene.add(room);
    function panel(x, y, z, sx, sy, sz2, r, g, b) {
      var m = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }));
      m.position.set(x, y, z); m.scale.set(sx, sy, sz2); envScene.add(m);
    }
    panel(0, 16, 2, 18, 0.5, 9, 7, 7, 7);          // Softbox oben
    panel(-17, 4, 6, 0.5, 14, 5, 3.4, 3.8, 4.6);    // kühler Streifen links
    panel(17, 3, -4, 0.5, 10, 7, 4.6, 3.6, 2.6);    // warmer Streifen rechts (wie eine Schreibtischlampe)
    panel(0, 3, 18, 14, 6, 0.5, 1.6, 1.6, 1.7);     // Aufhellung von vorn
    panel(0, -16, 0, 24, 0.5, 24, 0.22, 0.22, 0.24);
    var envTex = pmrem.fromScene(envScene, 0.035).texture;
    scene.environment = envTex;
    envScene.traverse(function (o) { if (o.material) o.material.dispose(); });

    /* Licht und Schatten */
    var key = new THREE.DirectionalLight(0xfff4e8, 2.2);
    key.position.set(-0.45 * W, 0.65 * H, D * 0.95);
    key.castShadow = true;
    var sm = small ? 1024 : 2048; key.shadow.mapSize.set(sm, sm);
    var ext = Math.max(W, H) * 1.1;
    key.shadow.camera.left = -ext; key.shadow.camera.right = ext; key.shadow.camera.top = ext; key.shadow.camera.bottom = -ext;
    key.shadow.camera.near = 10; key.shadow.camera.far = D * 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.6;
    key.shadow.radius = 4;
    scene.add(key); scene.add(key.target);
    var rim = new THREE.DirectionalLight(0xdfe8ff, 1.3); rim.position.set(0.6 * W, 0.2 * H, -D * 0.4); scene.add(rim);
    scene.add(new THREE.HemisphereLight(0xeef2ff, 0x1a1712, 0.35));

    var catcher = new THREE.Mesh(new THREE.PlaneGeometry(W * 3, H * 3), new THREE.ShadowMaterial({ opacity: 0.4 }));
    catcher.position.z = 0.4; catcher.receiveShadow = true; scene.add(catcher);

    /* ---------- Hammer (Maße in cm, später skaliert): Zimmermannshammer, Hickory-Stiel ---------- */
    var V2 = function (x, y) { return new THREE.Vector2(x, y); };
    var steelDark = new THREE.MeshPhysicalMaterial({ color: 0x3a3e44, metalness: 1, roughness: 0.32, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 1.15 });
    var steelBright = new THREE.MeshPhysicalMaterial({ color: 0xdfe3e8, metalness: 1, roughness: 0.12, envMapIntensity: 1.3 });
    var woodMat = new THREE.MeshPhysicalMaterial({ map: woodTexture(THREE, renderer), roughness: 0.58, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.35, envMapIntensity: 0.7 });

    var hammer = window.LeinsleHammerModel(THREE, { steelDark: steelDark, steelBright: steelBright, wood: woodMat });
    var head = hammer.userData.head;

    /* ---------- Maßstab und Arm-Kette ---------- */
    var Pi = retro.impactPoint();
    var Pw = new THREE.Vector3(Pi.x - W / 2, H / 2 - Pi.y, 0);
    var TILT = 0.2, GRIP = 6;                       // Hand umfasst den Stiel 6 cm über dem Ende
    var ROLL = -0.32;                               // Stiel leicht gedreht: Kopf im Dreiviertelprofil, Schlagfläche fast plan
    // Stiellänge so wählen, dass die Hand (und damit die Person) immer außerhalb des Bildes bleibt
    var need = (Pi.x + 0.1 * W) / Math.cos(TILT) * 33 / (33 - GRIP);
    var L = Math.min(900, Math.max(need, 0.72 * Math.min(W, H), 260));
    var k = L / 33;                                 // px pro cm
    var PXM = k * 100;                              // px pro Meter – der Hammer ist das Lineal
    var G = 9.81 * PXM;
    var A = 0.85 * L;                               // Unterarm: Ellbogen bis Hand

    var shoulder = new THREE.Group(); scene.add(shoulder);        // Drehpunkt Ellbogen (außerhalb des Bildes)
    var yaw = new THREE.Group(); shoulder.add(yaw);               // Schwung in die Scheibe
    var wrist = new THREE.Group(); wrist.position.x = A; yaw.add(wrist);
    hammer.scale.setScalar(k); hammer.position.x = -GRIP * k; wrist.add(hammer);

    var deg = Math.PI / 180;
    function applyPose(p, sh, yw, wr, hm) {         // p = [Ausholwinkel φ, Handgelenk ψ, Heben λ]
      sh.rotation.set(0, 0, TILT + p[2] * deg);
      yw.rotation.set(0, -p[0] * deg, 0);
      wr.rotation.set(0, -p[1] * deg, 0);
      hm.rotation.set(ROLL, 0, 0);
    }
    // Ellbogen so setzen, dass beim Treffer (φ = ψ = λ = 0) die Schlagfläche genau den Aufprallpunkt berührt
    shoulder.position.set(0, 0, 0); applyPose([0, 0, 0], shoulder, yaw, wrist, hammer); shoulder.updateMatrixWorld(true);
    var faceAtHit = hammer.localToWorld(new THREE.Vector3(33, 0, -6.62));
    shoulder.position.copy(Pw).sub(faceAtHit);

    /* Bewegungsunschärfe nur im schnellen Abschwung: Nachbilder entlang der echten Bahn */
    var GHOSTS = small ? 3 : 4, ghosts = [];
    for (var gi = 0; gi < GHOSTS; gi++) {
      var gsh = new THREE.Group(), gyw = new THREE.Group(), gwr = new THREE.Group(), ghm = hammer.clone(true);
      gwr.position.x = A; gsh.add(gyw); gyw.add(gwr); gwr.add(ghm); gsh.position.copy(shoulder.position); scene.add(gsh);
      ghm.traverse(function (o) { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.depthWrite = false; o.castShadow = false; } });
      ghosts.push({ sh: gsh, yw: gyw, wr: gwr, hm: ghm });
    }

    /* Bewegungsablauf in Physikzeit P (Sekunden ab Auslösung) */
    var PHI_W = 16, PSI_W = 18, LAM_W = 12;          // Ausholstellung: Hammer oben links, leicht zurückgenommen
    var PHI_A = 20, PSI_A = 26, LAM_A = 15;          // nach dem Zögern (Spannung)
    var SWING = T_HIT - T_AIM;
    var OMEGA0 = 2 * Math.sqrt(PHI_A * PHI_A + LAM_A * LAM_A) / SWING; // Winkelgeschwindigkeit beim Treffer (°/s), aus konstanter Beschleunigung
    var KEEP = 0.42;                                 // Restgeschwindigkeit nach dem Durchschlagen der Scheibe
    var BRAKE = 0.085;                               // Unterarm bremst ab
    var PEN = OMEGA0 * KEEP * BRAKE / 2;             // Winkel, um den der Kopf durch die Scheibe geht
    function pose(P) {
      var x;
      if (P < 0) P = 0;
      if (P < T_LIFT) {                              // aus dem Bild nach oben ins Ausholen
        x = easeOutCubic(P / T_LIFT);
        return [lerp(25, PHI_W, x), lerp(20, PSI_W, x), lerp(-80, LAM_W, x)];
      }
      if (P < T_AIM) {                               // kurzes Zögern, Spannung aufbauen
        x = easeInOutSine((P - T_AIM + (T_AIM - T_LIFT)) / (T_AIM - T_LIFT));
        return [lerp(PHI_W, PHI_A, x), lerp(PSI_W, PSI_A, x), lerp(LAM_W, LAM_A, x)];
      }
      if (P < T_HIT) {                               // Abschwung: φ quadratisch (konstante Beschleunigung), Handgelenk löst spät
        var s = (P - T_AIM) / SWING;
        return [PHI_A * (1 - s * s), PSI_A * (1 - s * s * s), LAM_A * (1 - s * s)];
      }
      var q = P - T_HIT;
      if (q < BRAKE) {                               // durch die Scheibe, Unterarm bremst gleichmäßig
        var w1 = OMEGA0 * KEEP;
        return [-(w1 * q - 0.5 * (w1 / BRAKE) * q * q), 0, 0];
      }
      x = easeInOutCubic(clamp01((q - BRAKE) / 0.3)); // zurückziehen, nach unten links aus dem Bild
      return [lerp(-PEN, 30, x), lerp(0, 22, x), lerp(0, -58, x)];
    }

    /* ---------- Glas ---------- */
    var siteTex = new THREE.CanvasTexture(retro.canvas);
    siteTex.encoding = THREE.sRGBEncoding; siteTex.generateMipmaps = false;
    siteTex.minFilter = THREE.LinearFilter; siteTex.magFilter = THREE.LinearFilter;
    var faceMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: siteTex, roughness: 0.06, metalness: 0, envMapIntensity: 0, transparent: true, toneMapped: false });
    var edgeMat = new THREE.MeshPhysicalMaterial({ color: 0x8fd1c4, roughness: 0.08, metalness: 0, transmission: 0, envMapIntensity: 1.2, transparent: true, opacity: 0.95 });
    var shards = new THREE.Group(); shards.visible = false; scene.add(shards);
    var frac = fracture(Pi.x, Pi.y, W, H, small ? 13 : 17);
    var THICK = Math.max(2, 0.4 * k);                 // ≈ 4 mm Glas
    var maxDist = 1;
    frac.cells.forEach(function (poly, i) {
      var cx = 0, cy = 0; poly.forEach(function (p) { cx += p[0]; cy += p[1]; }); cx /= poly.length; cy /= poly.length;
      var sh = new THREE.Shape();
      poly.forEach(function (p, j) { var x = p[0] - cx, y = -(p[1] - cy); if (j) sh.lineTo(x, y); else sh.moveTo(x, y); });
      var g = new THREE.ExtrudeGeometry(sh, { depth: THICK, bevelEnabled: false });
      g.translate(0, 0, -THICK);
      var wcx = cx - W / 2, wcy = H / 2 - cy;
      var pos = g.attributes.position, uv = g.attributes.uv;
      for (var v = 0; v < pos.count; v++) uv.setXY(v, (pos.getX(v) + wcx + W / 2) / W, (pos.getY(v) + wcy + H / 2) / H);
      uv.needsUpdate = true;
      var m = new THREE.Mesh(g, [faceMat, edgeMat]);
      m.position.set(wcx, wcy, 0);
      var dx = cx - Pi.x, dy = cy - Pi.y, dist = Math.sqrt(dx * dx + dy * dy) || 1;
      maxDist = Math.max(maxDist, dist);
      var sizeM = Math.sqrt(area(poly)) / PXM;
      var dM = dist / PXM;
      var r1 = rnd(i * 3.1), r2 = rnd(i * 7.7), r3 = rnd(i * 1.3), r4 = rnd(i * 5.9);
      var near = Math.exp(-dM / 0.06);              // Impuls klingt innerhalb weniger Zentimeter ab
      var headV = OMEGA0 * deg * ((A + (33 - GRIP) * k) / PXM);  // Kopfgeschwindigkeit beim Treffer, m/s
      // Geschwindigkeit in m/s: in die Scheibe (−z), radial nach außen (Spannung im Glas), etwas Zufall
      var vz = -(headV * 0.5 * near + 0.25 * r2) + (r4 > 0.9 ? 0.6 * r3 : 0);
      var vr = 0.25 + 1.6 * near * (0.6 + 0.8 * r1);
      var vx = (dx / dist) * vr + (r3 - 0.5) * 0.3;
      var vy = (-dy / dist) * vr + (r4 - 0.5) * 0.3 + 0.15 * near;
      m.userData = {
        x0: wcx, y0: wcy,
        v: new THREE.Vector3(vx * PXM, vy * PXM, vz * PXM),
        axis: new THREE.Vector3(r1 - 0.5, r2 - 0.5, (r3 - 0.5) * 0.6).normalize(),
        w: (Math.sqrt(vx * vx + vy * vy + vz * vz) / Math.max(0.02, sizeM)) * 0.22 * (r1 > 0.5 ? 1 : -1) + (r2 - 0.5) * 2,
        delay: dM / 1500 * 0 + r4 * 0.006 + (1 - near) * 0.008   // lose Teile kommen einen Hauch später frei
      };
      shards.add(m);
    });
    /* Risse: wachsen vom Treffer aus, verschwinden, sobald sich die Scherben trennen */
    frac.edges.sort(function (a, b) { return a[4] - b[4]; });
    var cpos = new Float32Array(frac.edges.length * 6);
    frac.edges.forEach(function (e, i) { cpos.set([e[0] - W / 2, H / 2 - e[1], 0.8, e[2] - W / 2, H / 2 - e[3], 0.8], i * 6); });
    var crackGeo = new THREE.BufferGeometry(); crackGeo.setAttribute('position', new THREE.BufferAttribute(cpos, 3));
    var cracks = new THREE.LineSegments(crackGeo, new THREE.LineBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }));
    cracks.visible = false; scene.add(cracks);
    var edgeDist = frac.edges.map(function (e) { return e[4]; });

    /* Glassplitter (kleine Bruchstücke) – gleiche Physik wie die Scherben */
    var NDUST = small ? 110 : 200, dpos = new Float32Array(NDUST * 3), dvel = [];
    for (var di = 0; di < NDUST; di++) {
      var a = rnd(di * 5.3) * Math.PI * 2, sp = (0.4 + rnd(di * 9.1) * 2.6) * PXM, back = (0.6 + rnd(di * 2.9) * 3.2) * PXM;
      dvel.push([Math.cos(a) * sp, Math.sin(a) * sp + 0.3 * PXM, rnd(di * 4.1) > 0.85 ? back * 0.3 : -back]);
    }
    var dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    var dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xeaf6ff, size: small ? 2 : 2.6, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
    dust.visible = false; dust.frustumCulled = false; scene.add(dust);

    /* ---------- Bild für Zeitpunkt t (Echtzeit ab Auslösung) ---------- */
    var q4 = new THREE.Quaternion();
    function setHammer(t, P) {
      var p = pose(P);
      applyPose(p, shoulder, yaw, wrist, hammer);
      var q = P - T_HIT;
      var op = t < 0 ? 0 : 1 - smooth(0.33, 0.42, q);
      hammer.visible = op > 0.001;
      [steelDark, steelBright, woodMat].forEach(function (m) { m.transparent = op < 1; m.opacity = op; });
      // Nachbilder: nur bei hoher Geschwindigkeit im Abschwung (Belichtungszeit ≈ 1/250 s)
      var on = P > T_AIM + 0.06 && P < T_HIT;
      ghosts.forEach(function (g, i) {
        g.sh.visible = on;
        if (!on) return;
        applyPose(pose(P - (i + 1) * 0.0045), g.sh, g.yw, g.wr, g.hm);
        var go = 0.22 * (1 - (i + 1) / (GHOSTS + 1)) * smooth(T_AIM + 0.06, T_AIM + 0.13, P);
        g.hm.traverse(function (o) { if (o.isMesh) o.material.opacity = go; });
      });
    }

    function render(t) {
      var P = physT(Math.max(0, t));
      setHammer(t, P);
      var u = t - T_HIT, q = P - T_HIT;
      catcher.visible = u < 0;
      shards.visible = u >= 0;
      if (u >= 0) {
        var fade = 1 - smooth(0.95, U_END - 0.05, u);
        faceMat.opacity = edgeMat.opacity = fade;
        faceMat.envMapIntensity = 0.7 * smooth(0, 0.25, u);      // Spiegelungen, sobald die Scherben kippen
        shards.children.forEach(function (m) {
          var d = m.userData, s = q - d.delay;
          if (s <= 0) { m.position.set(d.x0, d.y0, 0); m.quaternion.identity(); return; }
          m.position.set(d.x0 + d.v.x * s, d.y0 + d.v.y * s - 0.5 * G * s * s, d.v.z * s);
          q4.setFromAxisAngle(d.axis, d.w * s); m.quaternion.copy(q4);
        });
        cracks.visible = u < 0.4;
        if (cracks.visible) {
          var reach = maxDist * 1.25 * easeOutCubic(clamp01(u / 0.09)), n = 0;
          while (n < edgeDist.length && edgeDist[n] <= reach) n++;
          crackGeo.setDrawRange(0, n * 2);
          cracks.material.opacity = 0.85 * (1 - smooth(0.12, 0.4, u));
        }
        dust.visible = u < 1.3;
        if (dust.visible) {
          var sd = Math.max(0, q);
          for (var i = 0; i < NDUST; i++) {
            var v = dvel[i];
            dpos[i * 3] = Pw.x + v[0] * sd; dpos[i * 3 + 1] = Pw.y + v[1] * sd - 0.5 * G * sd * sd; dpos[i * 3 + 2] = 2 + v[2] * sd;
          }
          dustGeo.attributes.position.needsUpdate = true;
          dust.material.opacity = 0.9 * (1 - smooth(0.8, 1.3, u));
        }
        // Kamera: kurzer Ruck beim Treffer (Handkamera), dann langsame Fahrt nach vorn
        var shk = u < 0.3 ? 3.5 * Math.pow(1 - u / 0.3, 2) : 0;
        camera.position.set(shk * Math.sin(u * 91), shk * Math.cos(u * 77), D * (1 - 0.03 * smooth(0, 1.4, u)));
      } else {
        cracks.visible = dust.visible = false; camera.position.set(0, 0, D);
      }
      renderer.render(scene, camera);
    }

    /* Shader vorab übersetzen, damit der Schlag nicht ruckelt */
    shards.visible = cracks.visible = dust.visible = true;
    ghosts.forEach(function (g) { g.sh.visible = true; });
    renderer.compile(scene, camera);
    shards.visible = cracks.visible = dust.visible = false;
    setHammer(-1, 0);
    renderer.render(scene, camera);

    function uploadSite() { siteTex.needsUpdate = true; }
    function dispose() {
      scene.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); });
      });
      envTex.dispose(); pmrem.dispose(); boxGeo.dispose();
      renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss();
    }
    return { render: render, uploadSite: uploadSite, dispose: dispose };
  }

  /* ---------- Hilfen ---------- */
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function lerp(a, b, x) { return a + (b - a) * x; }
  function smooth(a, b, x) { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
  function easeInOutSine(x) { return -(Math.cos(Math.PI * x) - 1) / 2; }
  function easeInOutCubic(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function rnd(seed) { var x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }

  /* Bruchmuster von Floatglas: Radialrisse vom Treffer aus, dazwischen Ringrisse, nach außen gröber */
  function fracture(px, py, W, H, nA) {
    var maxR = Math.sqrt(Math.pow(Math.max(px, W - px), 2) + Math.pow(Math.max(py, H - py), 2)) * 1.08;
    var step = Math.PI * 2 / nA, base = rnd(9) * Math.PI * 2, angles = [];
    for (var i = 0; i < nA; i++) angles.push(base + (i + (rnd(i + 3) - 0.5) * 0.55) * step);
    var radii = [0], r = 14 + rnd(5) * 6, j = 0;
    while (r < maxR) { radii.push(r); r *= 1.45 + rnd(j++ + 40) * 0.35; }
    radii.push(maxR * 1.6);
    var grid = radii.map(function (rad, ri) {
      return angles.map(function (a, ai) {
        if (!ri) return [px, py];
        var aj = a + (rnd(ri * 31 + ai * 7) - 0.5) * step * 0.4;
        var rj = rad * (1 + (rnd(ri * 13 + ai * 17) - 0.5) * (ri === radii.length - 1 ? 0 : 0.26));
        return [px + Math.cos(aj) * rj, py + Math.sin(aj) * rj];
      });
    });
    var cells = [], edges = [];
    function addEdge(a, b) {
      var c = clipSeg(a, b, W, H); if (!c) return;
      var mx = (c[0] + c[2]) / 2 - px, my = (c[1] + c[3]) / 2 - py;
      edges.push([c[0], c[1], c[2], c[3], Math.sqrt(mx * mx + my * my)]);
    }
    for (var rj = 0; rj < radii.length - 1; rj++) {
      for (var ai = 0; ai < nA; ai++) {
        var a0 = grid[rj][ai], a1 = grid[rj][(ai + 1) % nA], b1 = grid[rj + 1][(ai + 1) % nA], b0 = grid[rj + 1][ai];
        var polys = rj === 0 ? [[a0, b1, b0]] : (rnd(rj * 51 + ai * 3) > 0.5 && rj < radii.length - 2 ? [[a0, a1, b1], [a0, b1, b0]] : [[a0, a1, b1, b0]]);
        polys.forEach(function (pl) { var c = clipPoly(pl, W, H); if (c.length >= 3 && area(c) > 0.5) cells.push(c); });
        if (rj < radii.length - 2) { addEdge(b0, b1); }
        addEdge(a0, b0);
        if (polys.length === 2) addEdge(a0, b1);
      }
    }
    return { cells: cells, edges: edges };
  }
  function area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); }
  function clipPoly(poly, W, H) {   // Sutherland–Hodgman am Rechteck 0..W, 0..H
    var out = poly;
    [[0, 0, 1], [0, W, -1], [1, 0, 1], [1, H, -1]].forEach(function (pl) {
      var ax = pl[0], v = pl[1], sgn = pl[2], inp = out; out = [];
      if (!inp.length) return;
      for (var i = 0; i < inp.length; i++) {
        var cur = inp[i], prev = inp[(i + inp.length - 1) % inp.length];
        var cin = (cur[ax] - v) * sgn >= 0, pin = (prev[ax] - v) * sgn >= 0;
        if (cin) { if (!pin) out.push(isect(prev, cur, ax, v)); out.push(cur); }
        else if (pin) out.push(isect(prev, cur, ax, v));
      }
    });
    return out;
  }
  function isect(a, b, ax, v) { var t = (v - a[ax]) / (b[ax] - a[ax]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function clipSeg(a, b, W, H) { var p = clipPoly([a, b, b], W, H); if (p.length < 2) return null; var q = p[0], r = p[p.length - 1]; for (var i = 1; i < p.length; i++) { if (Math.hypot(p[i][0] - q[0], p[i][1] - q[1]) > Math.hypot(r[0] - q[0], r[1] - q[1])) r = p[i]; } return [q[0], q[1], r[0], r[1]]; }

  /* Holzmaserung (Hickory) als Textur, nahtlos rundherum */
  function woodTexture(THREE, renderer) {
    var w = 512, h = 1024, c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d');
    for (var x = 0; x < w; x++) {
      var u = x / w * Math.PI * 2;
      var n = Math.sin(u * 3 + 1.3) * 0.35 + Math.sin(u * 7 + 0.4) * 0.22 + Math.sin(u * 17 + 2.1) * 0.12 + Math.sin(u * 41) * 0.06;
      var l = Math.max(0, Math.min(1, 0.5 + n * 0.7));
      var r = 196 - l * 92, gg = 140 - l * 78, b = 86 - l * 52;
      g.fillStyle = 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (b | 0) + ')'; g.fillRect(x, 0, 1, h);
    }
    for (var i = 0; i < 170; i++) {
      var x0 = rnd(i * 4.7) * w, amp = 2 + rnd(i * 2.3) * 7, fr = 1 + Math.floor(rnd(i * 6.1) * 3);
      var strong = rnd(i * 3.9) > 0.82;
      g.strokeStyle = strong ? 'rgba(62,30,10,' + (0.35 + rnd(i * 8.3) * 0.3) + ')' : 'rgba(84,46,20,' + (0.14 + rnd(i * 8.3) * 0.22) + ')';
      g.lineWidth = strong ? 1.6 + rnd(i * 1.9) * 2.2 : 0.5 + rnd(i * 1.9) * 1.1;
      g.beginPath();
      for (var y = 0; y <= h; y += 16) { var xx = x0 + Math.sin(y / h * Math.PI * 2 * fr + i) * amp; if (y) g.lineTo(xx, y); else g.moveTo(xx, y); }
      g.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding; tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return tex;
  }

  /* Prüfhilfe: window.__intro.seek(t) zeigt das Bild zur Echtzeit t ab Auslösung (hält die Animation an) */
  window.__intro = {
    seek: function (t) {
      if (!engine) return 'kein 3D';
      state = 'paused'; clearTimeout(autoTimer); unbind(); cancelAnimationFrame(rafId);
      if (t >= T_HIT && !impacted) impact();
      engine.render(t); return 'ok';
    }
  };
})();
