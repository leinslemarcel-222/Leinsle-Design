/* Das 3D-Bild: Platte, Rille von innen, Kiste, Stapel. seite.js sagt in jedem Bild, was gerade zu sehen ist. */
window.Bild = (function () {
  var T = THREE, RO = 5.6, BAND = [[5.46, 4.74], [4.66, 3.98], [3.90, 3.26], [3.18, 2.62], [2.54, 2.06]], FARBE = ['#ff5a26', '#12915a', '#ff8fb8', '#fff6e4', '#b9a5ff'];
  var R, W = 1, H = 1, A = {}, B = {}, C = {}, D = {}, env;
  function rgb(h) { var c = parseInt(h.slice(1), 16); return new T.Vector3((c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255); }
  function zufall(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function weich(x) { x = cl(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }
  function tex(w, h, f, srgb) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 16; if (srgb) t.encoding = T.sRGBEncoding; return t; }

  /* ================= Platte ================= */
  var PV = 'varying vec3 vW,vR;varying vec2 vP;void main(){vP=position.xy;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=mat3(modelMatrix)*vec3(position.xy,0.);gl_Position=projectionMatrix*viewMatrix*w;}';
  var PF = [
    'varying vec3 vW,vR;varying vec2 vP;uniform float rot,blur,dunkel,sel[5],hov[5];uniform vec2 band[5];uniform vec3 farbe[5],nor;uniform sampler2D txt,lab;',
    'float h1(float n){return fract(sin(n*91.17)*43758.5);}',
    'float ril(float r,float f){float x=r*f,w=fwidth(x),g=abs(fract(x)-.5)*2.;return mix(mix(.45,1.,h1(floor(x)))*smoothstep(0.,.55,g),.52,smoothstep(.35,1.1,w));}',
    'mat2 dr(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}',
    'void main(){float r=length(vP),fw=fwidth(r);if(r>5.62||r<.105)discard;',
    ' vec3 N=normalize(nor),V=normalize(cameraPosition-vW),Ra=normalize(vR),Ta=normalize(cross(N,Ra));',
    ' float g=ril(r,26.)*.55+ril(r,140.)*.45;',
    ' float sp=0.;vec3 li=vec3(0.);vec3 L[4];L[0]=vec3(-.72,.72,.42);L[1]=vec3(.70,-.74,.46);L[2]=vec3(.62,.86,.5);L[3]=vec3(-.6,-.9,.5);',
    ' for(int i=0;i<4;i++){vec3 Hh=normalize(normalize(L[i])+V);float t=dot(Ta,Hh);float q=max(0.,1.-t*t);float a=pow(q,i<2?26.:120.)*.55+pow(q,i<2?240.:900.)*.5;a*=smoothstep(-.2,.7,dot(N,Hh));li+=a*(i<2?vec3(.56,.62,1.):vec3(1.,.62,.76)*.55);sp+=a;}',
    ' vec3 c=vec3(.040,.040,.047)+g*vec3(.050,.050,.056);float im=0.,s=0.,t=0.;vec3 bf=vec3(0.);',
    ' for(int i=0;i<5;i++){float m=smoothstep(band[i].y-fw,band[i].y+fw,r)*(1.-smoothstep(band[i].x-fw,band[i].x+fw,r));im+=m;s+=m*sel[i];bf+=m*farbe[i];t+=m*hov[i];}',
    ' vec3 roh=mix(vec3(.022),c+li*(.35+.75*g)*.62,.25+.75*im);roh+=t*(1.-s)*vec3(.09,.09,.12)*(.4+g);',
    ' vec3 bunt=bf*(.80+.26*g)+li*.34*(.5+g);c=mix(roh,bunt,s);',
    ' float x=0.;vec4 e=vec4(0.);for(int i=0;i<10;i++){vec2 p=dr(rot+blur*(float(i)/9.-.5))*vP;x+=texture2D(txt,p/11.2+.5).r;e+=texture2D(lab,p/3.44+.5);}x/=10.;e/=10.;',
    ' c=mix(c,mix(vec3(1.,.965,.894)*(.90+.1*g)+li*.12,vec3(.07,.02,.04),s),x*im);',
    ' float et=1.-smoothstep(1.72-fw,1.72+fw,r);c=mix(c,e.rgb*(.94+.06*dot(N,V))+li*.05,et);',
    ' c+=smoothstep(5.50,5.58,r)*(.05+li*.5);c*=dunkel;gl_FragColor=vec4(c,1.-smoothstep(5.6-fw,5.6+fw,r));}'
  ].join('\n');

  function ringText(x, S) {
    var k = S / 11.2; x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.translate(S / 2, S / 2); x.scale(k, k); x.strokeStyle = '#fff';
    [['Soul', -2.62, 0.40], ['Dub', -1.27, 0.38], ['Jazz', -2.2, 0.36], ['Kraut', -1.15, 0.30], ['Ambient', -2.5, 0.25]].forEach(function (q, i) {
      var r = (BAND[i][0] + BAND[i][1]) / 2;
      for (var v = 0; v < 2; v++) { var a = q[1] + v * Math.PI; q[0].split('').forEach(function (c) { var w = (Schrift.breite(c) + 19) / 215 * q[2]; a += w / 2 / r; x.save(); x.rotate(a); x.translate(r, 0); x.rotate(Math.PI / 2); Schrift.male(x, c, q[2], true); x.restore(); a += w / 2 / r; }); }
    });
  }
  function rundum(x, t, r, g) { x.font = '700 ' + g + 'px A'; x.textAlign = 'center'; x.textBaseline = 'middle'; var b = 0, Z = t.split(''), W = Z.map(function (c) { return x.measureText(c).width; }), sum = W.reduce(function (p, c) { return p + c; }, 0), k = Math.PI * 2 / sum; Z.forEach(function (c, i) { b += W[i] / 2; x.save(); x.rotate(b * k); x.translate(0, -r); x.fillText(c, 0, 0); x.restore(); b += W[i] / 2; }); }
  function etikettMalen(x, S, b, p) {
      var k = S / 344, i, z = zufall(9); x.setTransform(k, 0, 0, k, S / 2, S / 2); x.fillStyle = b ? '#f7ecd6' : '#ffce1f'; x.fillRect(-172, -172, 344, 344);
      for (i = 0; i < 9000; i++) { x.fillStyle = z() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(60,30,0,.045)'; x.fillRect(z() * 344 - 172, z() * 344 - 172, 0.4 + z() * 2.4, 0.35); }
      x.strokeStyle = 'rgba(40,20,0,.16)'; x.lineWidth = 0.8; [60, 62.4].forEach(function (r) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); });
      x.fillStyle = '#0b0b0d';
      if (b) rundum(x, 'Drei Plattenspieler, sechs Kopfhörer, ein Sofa.    Nadel bitte sanft aufsetzen.    Leerrille, Schallplatten an und ab.    ', 158, 8.6);
      else { x.strokeStyle = '#0b0b0d'; x.save(); x.translate(0, -96); Schrift.male(x, p.t, Math.min(31, 216 * 215 / Schrift.breite(p.t)), true); x.restore(); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '700 14px A'; x.fillText(p.w, 0, 92); x.font = '500 11px A'; x.fillText('Seite A, 33 U/min', 0, 109); }
  }
  function etikett(b) { return tex(2048, 2048, function (x, S) { etikettMalen(x, S, b, Huellen.zu(Ton.akt)); }); }  function stahl(f, r) { return new T.MeshStandardMaterial({ color: f, metalness: 1, roughness: r, envMap: env, envMapIntensity: 1.15 }); }
  function matt(f, r) { return new T.MeshStandardMaterial({ color: f, metalness: 0, roughness: r || 0.5, envMap: env, envMapIntensity: 0.7 }); }

  /* Drehpunkt des Tonarms und Lage der Nadel in Ruhe, beides vom Plattenmittelpunkt aus */
  var PX = 4.02, PY = 4.6, VX = -1.62, VY = -6.05, DL = Math.hypot(PX, PY), LL = Math.hypot(VX, VY), V0 = Math.atan2(VY, VX), PHI = Math.atan2(-PY, -PX);
  function armWinkel(r) { return PHI + Math.acos(cl((DL * DL + LL * LL - r * r) / (2 * DL * LL), -1, 1)) - V0; }
  function tonarm() {
    var g = new T.Group(), si = stahl('#e6e8f0', 0.16), dk = matt('#141417', 0.42), k = new T.Group(), m;
    var weg = new T.CatmullRomCurve3([[0.1, 0.9], [0, 0], [-0.09, -2.2], [-0.2, -4.1], [-0.52, -5.05], [-1.2, -5.72]].map(function (p) { return new T.Vector3(p[0], p[1], 0); }), false, 'centripetal');
    k.add(new T.Mesh(new T.TubeGeometry(weg, 120, 0.065, 20), si));
    m = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.62, 40), stahl('#9a9eac', 0.3)); m.position.set(0.12, 1.1, 0); k.add(m);
    var kopf = new T.Group(); kopf.position.set(VX + 0.09, VY + 0.09, -0.06); kopf.rotation.z = -0.8;
    m = new T.Mesh(new T.BoxGeometry(0.4, 0.8, 0.12), dk); m.position.z = 0.08; kopf.add(m);
    m = new T.Mesh(new T.BoxGeometry(0.29, 0.44, 0.2), matt('#ff4b1f', 0.35)); m.position.set(0, -0.12, -0.05); kopf.add(m);
    m = new T.Mesh(new T.BoxGeometry(0.035, 0.24, 0.01), matt('#fff6e4')); m.position.set(0, -0.12, 0.145); kopf.add(m);
    m = new T.Mesh(new T.CylinderGeometry(0.012, 0.02, 0.34, 12), si); m.rotation.x = 0.95; m.position.set(0, -0.2, -0.26); kopf.add(m);
    m = new T.Mesh(new T.ConeGeometry(0.028, 0.1, 8), stahl('#ffffff', 0.05)); m.rotation.x = -Math.PI / 2; m.position.set(0, -0.33, -0.38); kopf.add(m);
    k.add(kopf); k.position.z = 0.5; g.add(k); g.kipp = k;
    var fuss = new T.Group(); m = new T.Mesh(new T.CylinderGeometry(0.62, 0.66, 0.5, 80), stahl('#c9ccd8', 0.28)); m.rotation.x = Math.PI / 2; m.position.z = 0.0; fuss.add(m);
    m = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 0.6, 60), dk); m.rotation.x = Math.PI / 2; m.position.z = 0.42; fuss.add(m); m = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.1, 40), si); m.rotation.x = Math.PI / 2; m.position.z = 0.76; fuss.add(m); g.fuss = fuss; return g;
  }
  function platte() {
    var s = A.s = new T.Scene(), c = A.c = new T.PerspectiveCamera(30, 1, 0.02, 80), g = A.g = new T.Group(), ruhe = A.ruhe = new T.Group(); s.add(g); s.add(ruhe);
    var tt = tex(4096, 4096, ringText); A.u = [];
    [0, 1].forEach(function (b) {
      var u = { rot: { value: 0 }, blur: { value: 0 }, dunkel: { value: 1 }, sel: { value: [0, 0, 0, 0, 0] }, hov: { value: [0, 0, 0, 0, 0] }, band: { value: BAND.map(function (q) { return new T.Vector2(q[0], q[1]); }) }, farbe: { value: FARBE.map(rgb) }, nor: { value: new T.Vector3(0, 0, 1) }, txt: { value: tt }, lab: { value: etikett(b) } };
      var m = new T.Mesh(new T.CircleGeometry(5.62, 200), new T.ShaderMaterial({ uniforms: u, vertexShader: PV, fragmentShader: PF, transparent: true, extensions: { derivatives: true } })); m.position.z = b ? -0.035 : 0.035; m.rotation.y = b ? Math.PI : 0; g.add(m); u.mesh = m; A.u.push(u);
    });
    var rand = new T.Mesh(new T.CylinderGeometry(5.59, 5.59, 0.07, 200, 1, true), new T.MeshBasicMaterial({ color: '#17171b' })); rand.rotation.x = Math.PI / 2; g.add(rand);
    /* Teller: Gummimatte, gedrehter Aluminiumrand, Punkte wie an einem echten Laufwerk. Bei richtigem Tempo stehen sie still */
    var TF = 'varying vec3 vW,vR;varying vec2 vP;uniform float strobe;void main(){float r=length(vP),fw=fwidth(r);vec3 N=vec3(0.,0.,1.),V=normalize(cameraPosition-vW),Ta=normalize(cross(N,normalize(vR)));float li=0.;vec3 L[3];L[0]=vec3(-.72,.72,.42);L[1]=vec3(.70,-.74,.46);L[2]=vec3(.62,.86,.5);for(int i=0;i<3;i++){float t=dot(Ta,normalize(normalize(L[i])+V));float q=max(0.,1.-t*t);li+=pow(q,20.)*.45+pow(q,160.)*.4;}vec3 m=vec3(.030,.030,.034)+.022*smoothstep(.2,.8,abs(fract(r*4.)-.5)*2.);vec3 c=mix(vec3(.46,.48,.55),vec3(1.),clamp(li,0.,1.))*(.9+.1*sin(r*420.));float a=atan(vP.y,vP.x)-strobe;float row=(r-5.70)/.075,ro=floor(row);if(ro>=0.&&ro<3.){float n=168.+ro*6.;vec2 d=vec2((fract(a*n/6.2831853)-.5)*6.2831853*r/n,(fract(row)-.5)*.075);float R=.026,e=length(d);c=mix(c,vec3(.05,.05,.07),1.-smoothstep(R-fw,R+fw,e));}c=mix(m,c,smoothstep(5.655-fw,5.655+fw,r));gl_FragColor=vec4(c,1.-smoothstep(5.97-fw,5.97+fw,r));}';
    A.tu = { strobe: { value: 0 } }; var te = new T.Mesh(new T.CircleGeometry(5.99, 220), new T.ShaderMaterial({ uniforms: A.tu, vertexShader: PV, fragmentShader: TF, transparent: true, extensions: { derivatives: true } })); te.position.z = -0.075; te.renderOrder = -1; ruhe.add(te);
    var tr = new T.Mesh(new T.CylinderGeometry(5.96, 5.96, 0.55, 220, 1, true), stahl('#aab0c4', 0.35)); tr.rotation.x = Math.PI / 2; tr.position.z = -0.36; ruhe.add(tr);
    A.sw = new T.Scene(); A.sw.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, uniforms: A.su = { k: { value: 0 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform float k;void main(){gl_FragColor=vec4(0.,0.,0.,k);}' }))); A.sw.children[0].frustumCulled = false;
    var dorn = A.dorn = new T.Mesh(new T.CylinderGeometry(0.095, 0.1, 0.3, 40), stahl('#dfe2ee', 0.2)); dorn.rotation.x = Math.PI / 2; dorn.position.z = 0.1; ruhe.add(dorn);
    var sch = A.sch = new T.Mesh(new T.PlaneGeometry(20, 20), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 }, q: { value: 1 } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float k,q;void main(){float r=length(vec2(p.x/max(q,.12),p.y));float a=1.-smoothstep(5.1,8.2,r);gl_FragColor=vec4(.01,.015,.16,a*a*.72*k);}' })); sch.position.set(0.45, -0.75, -1.3); sch.renderOrder = -2; ruhe.add(sch); A.sch2 = new T.Mesh(sch.geometry, sch.material.clone()); A.sch2.position.set(0.25, -0.4, -0.06); A.sch2.renderOrder = -0.5; A.sch2.scale.setScalar(0.8); ruhe.add(A.sch2);
    var arm = A.arm = tonarm(); arm.position.set(PX, PY, 0); ruhe.add(arm); arm.fuss.position.set(PX, PY, 0); ruhe.add(arm.fuss);
    /* Schatten des Arms: flach auf die Platte gelegt, mehrfach leicht versetzt, dadurch weicher Rand */
    A.schatten = []; for (var i = 0; i < 9; i++) { var k = arm.kipp.clone(true), h = new T.Group(); k.traverse(function (o) { if (o.isMesh) o.renderOrder = 2 + i, o.material = A.sm || (A.sm = new T.MeshBasicMaterial({ color: '#000008', transparent: true, opacity: 0.075, depthFunc: T.LessDepth })); }); k.scale.z = 0; k.position.z = 0; h.add(k); h.renderOrder = 2; ruhe.add(h); A.schatten.push(h); }
    s.add(new T.DirectionalLight('#ffffff', 1.1)); s.add(new T.AmbientLight('#ffffff', 0.35));
  }
  function platteZeichnen(z) {
    var asp = W / H, eng = asp < 0.9, h0 = eng ? 5.6 / asp : Math.max(5, 8.9 / asp), n = weich(z.nah || 0), hh = h0 * Math.pow(Math.max(1.72 / 0.84, 1.72 / 0.92 / asp) / h0, n) * (z.fern || 1), hw = hh * asp, dist = hh / Math.tan(Math.PI / 12);
    var cx = (eng ? 0.42 : 1 - 4.95 / (h0 * asp)) * hw * (1 - n), cy = hh * (eng ? (asp > 0.6 ? -0.7 : -0.58) : -0.06) * (1 - n), kipp = Math.abs(Math.sin(z.wende));
    var ex = 1 - z.ein, weit = z.abst || 15, x0 = cx + ex * (z.links ? -1 : 1) * weit, i, u;
    A.g.visible = !z.versteckt; A.g.position.set(x0, cy, 5.9 * kipp); A.g.rotation.set(z.neig || 0, z.wende, 0); A.ruhe.position.set(cx, cy, 0); A.tu.strobe.value = z.strobe || 0;
    
    for (i = 0; i < 2; i++) { u = A.u[i]; u.rot.value = z.rot + ex * (z.links ? weit : -weit) / RO; u.blur.value = z.blur;  for (var j = 0; j < 5; j++) { u.sel.value[j] = z.sel[j]; u.hov.value[j] = z.hov[j]; } u.nor.value.set(0, 0, i ? -1 : 1).applyEuler(A.g.rotation); }
    var w = armWinkel(z.armR); A.arm.rotation.z = w; A.arm.kipp.rotation.x = 0; A.arm.kipp.position.z = 0.5 + z.hub * 0.6; var h = 0.5 + z.hub * 0.6;
    A.schatten.forEach(function (s, n) { var a = n * 2.4, r = Math.sqrt(n / 9) * (0.05 + h * 0.05); s.position.set(A.arm.position.x + h * 0.3 + Math.cos(a) * r, PY - h * 0.46 + Math.sin(a) * r, 0.06 + n * 0.0015); s.rotation.z = w; s.visible = z.dunkel > 0.02 && Math.abs(Math.cos(z.wende)) > 0.98; });
    A.dorn.visible = Math.abs(Math.cos(z.wende)) > 0.995; A.sch2.material.uniforms.k.value = Math.min(1, kipp * 3) * 0.9; A.sch2.material.uniforms.q.value = Math.abs(Math.cos(z.wende)); A.schatten.forEach(function (s) { if (z.ein < 0.8) s.visible = false; });
    /* Kamera: von oben, dann in einem Bogen hinunter bis dicht hinter die Nadel */
    var t = z.tauch, c = A.c, p0 = new T.Vector3(0, 0, dist), an = V0 + w, nx = cx + PX + LL * Math.cos(an), ny = cy + PY + LL * Math.sin(an), na = Math.atan2(ny - cy, nx - cx), rr = Math.hypot(nx - cx, ny - cy), ka = na - 0.62;
    var p1 = new T.Vector3(cx + Math.cos(ka) * rr, cy + Math.sin(ka) * rr, 0.30), blick = new T.Vector3(nx, ny, 0.12), m = new T.Matrix4(), q0 = new T.Quaternion(), q1;
    q1 = new T.Quaternion().setFromRotationMatrix(m.lookAt(p1, blick, new T.Vector3(0, 0, 1))); var e = weich(t), pm = new T.Vector3(p1.x * 0.9, p1.y - 2.2, 4.2);
    c.position.copy(p0).multiplyScalar((1 - e) * (1 - e)).addScaledVector(pm, 2 * e * (1 - e)).addScaledVector(p1, e * e); c.quaternion.copy(q0).slerp(q1, weich(t * 1.12 - 0.06));
    c.fov = 30 + e * 14; c.aspect = asp; if (z.off) c.setViewOffset(W, H, 0, z.off, W, H); else c.clearViewOffset(); c.updateProjectionMatrix(); R.render(A.s, c); if (z.dunkel < 0.999) { A.su.k.value = 1 - z.dunkel; R.render(A.sw, c); }
    A.mitte = { x: cx, y: cy, hh: hh };
  }

  /* ================= In der Rille ================= */
  function rille() {
    var s = B.s = new T.Scene(); B.c = new T.PerspectiveCamera(58, 1, 0.05, 400); B.himmel = rgb('#ffce1f'); s.background = new T.Color('#000');
    B.w = new T.DataTexture(new Uint8Array(2048 * 4).fill(128), 2048, 1, T.RGBAFormat); B.w.wrapS = T.RepeatWrapping; B.w.magFilter = B.w.minFilter = T.LinearFilter; B.w.needsUpdate = true;
    var AU = 'uniform sampler2D w;uniform float off,seite,hoehe;float au(float s){vec4 t=texture2D(w,vec2((s+off)/160.,.5));return (seite<0.?t.r:t.g)*2.-1.;}';
    var V = 'attribute vec3 q;varying vec3 vq,vp;' + AU + 'void main(){float s=q.x*170.,h=q.y,l=q.z;float d=au(s)*.95*(.4+.6*h)*hoehe;vec3 p=vec3(seite*(.55+h*4.3+l*60.)+d*(1.-l),h*4.3,8.-s);vq=vec3(s,h,l);vp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}';
    var F = 'varying vec3 vq,vp;uniform vec3 fa,li,hi;uniform float licht,land;' + AU + [
      'void main(){float weit=exp(-max(0.,vq.x-10.)/26.),e=.42;float a=au(vq.x),dd=(au(vq.x+e)-au(vq.x-e))/(2.*e);dd+=.5*(au(vq.x+.12)-au(vq.x-.12))/.24;dd*=.62*weit;',
      ' vec3 ts=vec3(dd*.95*(.4+.6*vq.y)*hoehe,0.,-1.),th=vec3(seite*4.3+a*.57*hoehe,4.3,0.);vec3 n=normalize(cross(ts,th));n*=-sign(n.x)*seite;',
      ' vec3 v=normalize(cameraPosition-vp),L1=normalize(vec3(-seite*.35,1.,.55)),L2=normalize(vec3(-seite*.8,.35,-.9));',
      ' float df=.42+.50*max(0.,dot(n,L1))+.30*max(0.,dot(n,L2));float s1=pow(max(0.,dot(n,normalize(L1+v))),70.),s2=pow(max(0.,dot(n,normalize(L2+v))),34.),fr=pow(1.-max(0.,dot(n,v)),4.);',
      ' float k=vq.y*22.,fw=fwidth(k),g=abs(fract(k)-.5);float z=1.-smoothstep(.07-fw*.7,.07+fw*.7,g);z=mix(z,.14,smoothstep(.4,1.2,fw));',
      ' vec3 c=mix(fa,li,z*.85)*df;c+=s1*vec3(1.,.97,.9)*.55+s2*hi*.42*weit+fr*hi*.16;c*=.28+.72*smoothstep(0.,.42,vq.y);c=mix(c,vec3(.043,.043,.05),land);',
      ' float f=1.-exp(-pow(max(0.,vq.x-8.)/84.,1.7));c=mix(c,hi,f);gl_FragColor=vec4(c*licht,1.);}'].join('\n');
    var N = 1500, M = 14; B.m = [];
    [[-1, '#ff8fb8', '#d3122f', 0], [1, '#2438ff', '#8fa0ff', 0], [-1, '#000000', '#000000', 1], [1, '#000000', '#000000', 1]].forEach(function (k) {
      var g = new T.BufferGeometry(), q = [], ix = [], my = k[3] ? 1 : M; for (var j = 0; j <= my; j++) for (var i = 0; i <= N; i++) q.push(i / N, k[3] ? 1 : j / my, k[3] ? j / my : 0);
      for (j = 0; j < my; j++) for (i = 0; i < N; i++) { var a = j * (N + 1) + i; ix.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
      g.setAttribute('q', new T.Float32BufferAttribute(q, 3)); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(q.length), 3)); g.setIndex(ix);
      var m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, extensions: { derivatives: true }, vertexShader: V, fragmentShader: F, uniforms: { w: { value: B.w }, off: { value: 0 }, seite: { value: k[0] }, hoehe: { value: 1 }, fa: { value: rgb(k[1]) }, li: { value: rgb(k[2]) }, hi: { value: B.himmel }, licht: { value: 0 }, land: { value: k[3] } } })); m.frustumCulled = false; s.add(m); B.m.push(m);
    });
    var bo = new T.Mesh(new T.PlaneGeometry(6, 200), new T.MeshBasicMaterial({ color: '#0b0b0d' })); bo.rotation.x = -Math.PI / 2; bo.position.set(0, -0.02, -60); s.add(bo); B.boden = bo;
    /* Die Nadel fährt voraus und wird von den Wänden geführt */
    var n = B.n = new T.Group(), di = new T.MeshStandardMaterial({ color: '#ffffff', metalness: 0.55, roughness: 0.04, envMap: env, envMapIntensity: 1.6, flatShading: true }), m;
    m = new T.Mesh(new T.CylinderGeometry(1.62, 0.1, 1.75, 8), di); m.position.y = 0.875; n.add(m); m = new T.Mesh(new T.CylinderGeometry(1.3, 1.62, 0.55, 8), di); m.position.y = 2.02; n.add(m);
    m = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 0.7, 40), matt('#ff4b1f', 0.4)); m.position.y = 2.5; n.add(m); m = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 26, 30), stahl('#e6e8f0', 0.2)); m.rotation.x = Math.PI / 2 - 0.03; m.position.set(0, 2.95, -12.6); n.add(m); s.add(n);
    B.li = [new T.DirectionalLight('#ffffff', 1.4), new T.AmbientLight('#ffe9a8', 0.6)]; B.li[0].position.set(-3, 8, 6); s.add(B.li[0], B.li[1]);
  }
  function rilleZeichnen(z) {
    var c = B.c, d = B.roh, t = (z.off + 17) / 160, k, a, b, p = 0, q = 0; if (d) { k = ((t % 1) * 2048 | 0) * 4; p = d[k] / 127.5 - 1; q = d[k + 1] / 127.5 - 1; } B.p = (B.p || 0) + (p - (B.p || 0)) * 0.45; B.q = (B.q || 0) + (q - (B.q || 0)) * 0.45; p = B.p; q = B.q;
    B.m.forEach(function (m) { m.material.uniforms.off.value = z.off; m.material.uniforms.licht.value = z.licht; });
    B.s.background.setRGB(B.himmel.x * z.licht, B.himmel.y * z.licht, B.himmel.z * z.licht); B.s.background.convertSRGBToLinear(); B.boden.visible = z.hoch < 0.9;
    B.n.position.set((p + q) * 0.42, 0.42 + (q - p) * 0.36, -9); B.n.rotation.z = (p + q) * 0.05; B.n.visible = z.licht > 0.01; B.li[0].intensity = 1.4 * z.licht; B.li[1].intensity = 0.6 * z.licht; B.n.traverse(function (o) { if (o.isMesh) { o.material.envMapIntensity = 1.5 * z.licht; } });
    var h = z.hoch; c.position.set(Math.sin(z.off * 0.035) * 0.35 + z.mx * 0.4, 2.15 + z.my * 0.25 + h * h * 9, 4); c.rotation.set(0.055 + h * 1.35, 0, -Math.sin(z.off * 0.035) * 0.02); c.aspect = W / H; c.fov = W < H ? 80 : 58; if (z.weg) c.setViewOffset(W, H, 0, z.weg, W, H); else c.clearViewOffset(); c.updateProjectionMatrix(); R.render(B.s, c);
  }

  /* ================= Kiste ================= */
  function licht(s, w, h) { var l = new T.DirectionalLight('#ffffff', 0.62); l.position.set(-7, 13, 10); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.radius = 9; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; var k = l.shadow.camera; k.left = -w; k.right = w; k.top = h; k.bottom = -w; k.far = 90; s.add(l, l.target, new T.AmbientLight('#ffffff', 0.62)); return l; }
  function kiste() {
    var s = C.s = new T.Scene(), P = Huellen.liste; C.c = new T.PerspectiveCamera(26, 1, 0.1, 100); licht(s, 9, 9); C.h = []; var creme = new T.MeshStandardMaterial({ color: '#e9dfc8', roughness: 0.85 }), GR = 3.7;
    P.forEach(function (p, i) {
      var v = new T.MeshStandardMaterial({ roughness: 0.5, envMap: env, envMapIntensity: 0.13, map: tex(1024, 1024, function (x, S) { Huellen.mal(i, x, S); }, true) }), g = new T.Group(), k = new T.Group(), m = new T.Mesh(new T.BoxGeometry(GR, GR, 0.07), [creme, creme, creme, creme, v, creme]); m.castShadow = m.receiveShadow = true; m.position.y = GR / 2; k.add(m);
      var l = FARBE[p.g], ld = tex(1024, 1024, function (x, S) { x.translate(S / 2, S / 2); x.scale(S / 2, S / 2); x.fillStyle = '#111114'; x.beginPath(); x.arc(0, 0, 0.998, 0, 7); x.fill(); x.lineWidth = 0.003; for (var r = 0.96; r > 0.36; r -= 0.012) { x.strokeStyle = 'rgba(255,255,255,' + (0.05 + 0.09 * Math.abs(Math.sin(r * 90))) + ')'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } [0.6, 3.7].forEach(function (a) { var q = x.createConicGradient(a, 0, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.07, 'rgba(210,218,255,.34)'); q.addColorStop(0.14, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.beginPath(); x.arc(0, 0, 0.98, 0, 7); x.fill(); }); }, true);
      var et = tex(512, 512, function (x, S) { x.fillStyle = l; x.fillRect(0, 0, S, S); x.fillStyle = '#0b0b0d'; x.textAlign = 'center'; x.font = '800 52px A'; x.fillText(Ton.namen[p.g], S / 2, S * 0.32); x.font = '700 27px A'; x.fillText(p.t, S / 2, S * 0.75); x.font = '500 21px A'; x.fillText(p.w, S / 2, S * 0.82); x.beginPath(); x.arc(S / 2, S / 2, 14, 0, 7); x.fill(); }, true);
      var pl = new T.Group(), pd = new T.Mesh(new T.CircleGeometry(1.74, 120), new T.MeshLambertMaterial({ map: ld, transparent: true, side: T.DoubleSide })), pe = new T.Mesh(new T.CircleGeometry(0.58, 70), new T.MeshLambertMaterial({ map: et })); pe.position.z = 0.012; pl.add(pd, pe); pd.castShadow = true; pl.position.set(0, GR / 2, -0.06); k.add(pl); g.add(k); s.add(g); C.h.push({ g: g, k: k, pl: pl, pe: pe });
    });
    function holz(saat, w, h, extra) { return tex(w, h, function (x) { var z = zufall(saat), i, y; x.fillStyle = '#d8b484'; x.fillRect(0, 0, w, h); for (i = 0; i < 900; i++) { y = z() * h; x.strokeStyle = z() > 0.45 ? 'rgba(122,76,32,' + (0.03 + z() * 0.10) + ')' : 'rgba(255,236,200,' + (0.04 + z() * 0.12) + ')'; x.lineWidth = 0.5 + z() * 2.2; var u = z() * w * 1.2 - w * 0.1, l = w * (0.1 + z() * 0.7), q = 5 * Math.sin(y / h * 6 + saat); x.beginPath(); x.moveTo(u, y); x.bezierCurveTo(u + l * 0.3, y + q, u + l * 0.6, y - q, u + l, y + q * 0.4); x.stroke(); } if (extra) extra(x, w, h); }, true); }
    function hm(t) { return new T.MeshStandardMaterial({ map: t, roughness: 0.62, envMap: env, envMapIntensity: 0.35 }); }
    var kante = hm(tex(8, 128, function (x, w, h) { for (var i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#9a6b39' : '#e2c394'; x.fillRect(0, i * h / 9, w, h / 9 + 1); } }, true)), kanteQ = hm(tex(128, 8, function (x, w, h) { for (var i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#9a6b39' : '#e2c394'; x.fillRect(i * w / 9, 0, w / 9 + 1, h); } }, true)), hz = hm(holz(3, 1024, 512));
    var vorn = hm(holz(8, 2048, 820, function (x, w, h) { x.save(); x.translate(w / 2, h * 0.56); x.strokeStyle = '#26130a'; Schrift.male(x, 'Leerrille', 190, true); x.restore(); [[0.035, 0.1], [0.965, 0.1], [0.035, 0.9], [0.965, 0.9]].forEach(function (s) { var g = x.createRadialGradient(w * s[0] - 4, h * s[1] - 5, 2, w * s[0], h * s[1], 19); g.addColorStop(0, '#f4f4f6'); g.addColorStop(1, '#6d6d74'); x.fillStyle = 'rgba(60,30,8,.4)'; x.beginPath(); x.arc(w * s[0] + 2, h * s[1] + 4, 21, 0, 7); x.fill(); x.fillStyle = g; x.beginPath(); x.arc(w * s[0], h * s[1], 18, 0, 7); x.fill(); x.strokeStyle = '#3a3a40'; x.lineWidth = 4; x.beginPath(); x.moveTo(w * s[0] - 10, h * s[1] - 6); x.lineTo(w * s[0] + 10, h * s[1] + 6); x.stroke(); }); }));
    [[4.4, 1.7, 0.16, 0, 0.85, 1.35, vorn, kante], [4.4, 2.2, 0.16, 0, 1.1, -2.75, hz, kante], [0.16, 1.95, 3.94, -2.12, 0.975, -0.7, hz, kanteQ], [0.16, 1.95, 3.94, 2.12, 0.975, -0.7, hz, kanteQ]].forEach(function (q) { var m = new T.Mesh(new T.BoxGeometry(q[0], q[1], q[2]), [hz, hz, q[7], hz, q[6], hz]); m.position.set(q[3], q[4], q[5]); m.castShadow = m.receiveShadow = true; s.add(m); });
    var bo = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: 0.26 })); bo.rotation.x = -Math.PI / 2; bo.receiveShadow = true; s.add(bo);
  }
  function kisteZeichnen(z) {
    var schmal = W / H < 0.9, fern = Math.max(1, 1.5 * H / W); C.h.forEach(function (h, j) {
      var a = z.f - j, vor = weich(cl(a, 0, 1)), da = weich(1 - Math.min(1, Math.abs(a) * 1.25)), warte = cl(-a, 0, 6);
      var geh = cl(a, 0, 1); h.g.visible = a < 0.995; h.g.position.set(0, 0.12 + (a > 0 ? 2.15 - Math.pow(geh, 1.7) * 11 : da * 2.15), geh * 5.2 - warte * 0.42 + 0.1); h.g.rotation.x = -0.15 + vor * 1.0; h.k.rotation.y = da * (Math.sin(z.zeit * 0.7) * 0.05 + z.mx * 0.24);
      var raus = da * z.raus; h.pl.position.y = 1.85 + raus * 1.35; h.pl.visible = raus > 0.004; h.pl.rotation.z = z.rot;
    });
    var c = C.c; c.position.set(0, schmal ? 7.2 : 5.0, schmal ? 34 : 17.9 * fern); c.lookAt(0, schmal ? 5.9 : 3.5, 0); c.aspect = W / H; c.setViewOffset(W, H, 0, z.off + (W < 821 && schmal ? H * 0.082 : 0), W, H); c.updateProjectionMatrix(); R.render(C.s, c);
  }

  /* ================= Stapel ================= */
  var ANZ = 420, DI = 0.082;
  function stapel() {
    var s = D.s = new T.Scene(), z = zufall(5), F = ['#fff6e4', '#2438ff', '#ffce1f', '#0b0b0d', '#c4102b', '#0f7a4c', '#ff5a26', '#fff6e4', '#c9b6ff', '#0b0b0d', '#f4e9d2'], c = new T.Color(), i; D.c = new T.PerspectiveCamera(26, 1, 0.1, 200); D.l = licht(s, 12, 14); D.o = new T.Object3D();
    D.m = new T.InstancedMesh(new T.BoxGeometry(3.7, DI * 0.93, 3.7), new T.MeshStandardMaterial({ roughness: 0.6, envMap: env, envMapIntensity: 0.10 }), ANZ); D.m.castShadow = D.m.receiveShadow = true; D.m.frustumCulled = false; D.r = []; var dx = 0, dz = 0;
    for (i = 0; i < ANZ; i++) { dx = dx * 0.93 + (z() - 0.5) * 0.09; dz = dz * 0.93 + (z() - 0.5) * 0.09; D.r.push([dx + (z() - 0.5) * 0.12, dz + (z() - 0.5) * 0.12, (z() - 0.5) * 0.2, z(), z()]); D.m.setColorAt(i, c.set(F[z() * F.length | 0])); } s.add(D.m);
    var bo = new T.Mesh(new T.PlaneGeometry(120, 120), new T.ShadowMaterial({ opacity: 0.2 })); bo.rotation.x = -Math.PI / 2; bo.receiveShadow = true; s.add(bo); D.bo = bo;
  }
  function stapelZeichnen(z) {
    var o = D.o, i, r, t, e, schmal = W / H < 0.9; for (i = 0; i < ANZ; i++) { r = D.r[i]; t = cl((z.n - i) / (5 + z.n * 0.05), 0, 1); e = 1 - Math.pow(1 - t, 3); o.position.set(r[0] + (1 - e) * (r[3] - 0.5) * 3, i * DI + DI / 2 + (1 - e) * 6.5, r[1]); o.rotation.set((1 - e) * (r[4] - 0.5) * 1.1, r[2] + (1 - e) * 1.6, (1 - e) * (r[3] - 0.5) * 1.2); o.scale.setScalar(t > 0 ? Math.min(1, t * 6) : 0); o.updateMatrix(); D.m.setMatrixAt(i, o.matrix); }
    D.m.instanceMatrix.needsUpdate = true; D.bo.visible = z.n < 60; var top = Math.max(0, z.n * DI), y = Math.max(1.6, top - 1.6), ganz = weich(z.ganz), c = D.c, wy = y + (ANZ * DI - 10.6 - y) * ganz, ab = 17 + ganz * 44; if (!schmal) ab *= Math.max(1, 1.5 * H / W); if (schmal) { ab *= 1.5; wy -= 1.2 * (1 - ganz); }
    c.position.set(Math.sin(0.62 + z.dreh) * ab * 0.97, wy + ab * (0.24 - ganz * 0.14), Math.cos(0.62 + z.dreh) * ab * 0.97); c.lookAt(0, wy, 0); D.l.position.set(-7, top + 13, 10); D.l.target.position.set(0, top - 1, 0); D.l.target.updateMatrixWorld();
    c.aspect = W / H; c.setViewOffset(W, H, schmal ? -W * 0.34 * ganz : 0, z.off, W, H); c.updateProjectionMatrix(); R.render(D.s, c);
  }

  return {
    BAND: BAND, FARBE: FARBE,
    init: function (cv) { T.ColorManagement.legacyMode = false; T.ColorManagement.enabled = true;
      R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); R.outputEncoding = T.sRGBEncoding; R.autoClear = false; R.setClearColor(0, 0); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
      /* Studio für die Spiegelungen im Metall: dunkler Raum, helle Lichtwannen, etwas Blau vom Hintergrund */
      var s = new T.Scene(), k = new T.BoxGeometry(1, 1, 1); s.background = new T.Color('#1a2150'); [[0, 9, 4, 9, 0.4, 4, 9], [-9, 2, 5, 0.4, 7, 4, 5], [8, -1, 7, 0.4, 4, 6, 3.5], [0, -8, 6, 7, 0.4, 3, 1.4], [2, 3, 10, 5, 5, 0.4, 3]].forEach(function (q) { var m = new T.Mesh(k, new T.MeshBasicMaterial({ color: new T.Color(q[6], q[6], q[6] * 1.03) })); m.position.set(q[0], q[1], q[2]); m.scale.set(q[3], q[4], q[5]); s.add(m); });
      var pm = new T.PMREMGenerator(R); env = pm.fromScene(s, 0.02).texture; platte(); rille(); kiste(); stapel();
    },
    groesse: function (w, h) { W = w; H = h; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.setSize(w, h, false); },
    titel: function (p) { var t = A.u[0].lab.value; etikettMalen(t.image.getContext('2d'), t.image.width, 0, p); t.needsUpdate = true; },
    welle: function (d) { if (!d) return; B.roh = d; B.w.image.data = d; B.w.needsUpdate = true; },
    warm: function () { [A, B, C, D].forEach(function (q) { R.compile(q.s, q.c); }); /* alles einmal unsichtbar zeichnen, damit spaeter nichts nachlaedt */ C.h.forEach(function (h) { h.g.visible = true; R.initTexture(h.k.children[0].material[4].map); h.pl.children.forEach(function (m) { R.initTexture(m.material.map); }); }); for (var i = 0; i < C.h.length; i++) kisteZeichnen({ f: i, off: 0, raus: 1, rot: 0, mx: 0, zeit: 0 }); stapelZeichnen({ n: 60, ganz: 0, dreh: 0, off: 0 }); rilleZeichnen({ off: 20, licht: 1, hoch: 0, mx: 0, my: 0, weg: 0 }); R.clear(); },
    zeichne: function (z) { R.clear(); if (z.platte) platteZeichnen(z.platte); if (z.rille) rilleZeichnen(z.rille); if (z.kiste) { R.clearDepth(); kisteZeichnen(z.kiste); } if (z.stapel) { R.clearDepth(); stapelZeichnen(z.stapel); } if (z.platte2) { R.clearDepth(); platteZeichnen(z.platte2); } },
    /* Bildschirmpunkt in Platte umrechnen: Radius und Winkel */
    treffer: function (px, py) { var m = A.mitte; if (!m) return null; var x = (px / W * 2 - 1) * m.hh * W / H - m.x, y = (1 - py / H * 2) * m.hh - m.y; return { r: Math.hypot(x, y), a: Math.atan2(y, x) }; }
  };
})();
