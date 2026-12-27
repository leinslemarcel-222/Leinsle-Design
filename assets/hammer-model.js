/* Hammer-Modell (Maße in cm): Zimmermannshammer mit Hickory-Stiel.
   Wird vom Intro und von der Buchstabenfigur im Leistungsteil genutzt.
   mats: { steelDark, steelBright, wood } */
window.LeinsleHammerModel = function (THREE, mats) {
  var V2 = function (x, y) { return new THREE.Vector2(x, y); };
  var steelDark = mats.steelDark, steelBright = mats.steelBright, woodMat = mats.wood;
  var hammer = new THREE.Group();
  var head = new THREE.Group(); head.position.x = 33; hammer.add(head);
  var face = new THREE.LatheGeometry([V2(0, -6.62), V2(0.9, -6.6), V2(1.3, -6.55), V2(1.47, -6.47), V2(1.56, -6.34), V2(1.57, -5.62), V2(1.5, -5.36), V2(1.38, -5.25)], 64);
  face.rotateX(Math.PI / 2); head.add(mesh(face, steelBright));
  var neck = new THREE.LatheGeometry([V2(1.38, -5.25), V2(1.22, -4.92), V2(1.12, -4.42), V2(1.13, -3.62), V2(1.3, -2.92), V2(1.5, -2.32), V2(1.62, -1.9), V2(0, -1.9)], 64);
  neck.rotateX(Math.PI / 2); head.add(mesh(neck, steelDark));
  var blk = new THREE.Shape(); roundRect(blk, -1.95, -1.5, 3.9, 3.0, 0.55);
  var eye = new THREE.ExtrudeGeometry(blk, { depth: 3.8, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.2, bevelSegments: 5, curveSegments: 10 });
  eye.translate(0, 0, -1.9); head.add(mesh(eye, steelDark));
  var P = new THREE.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  var cs = new THREE.Shape();
  cs.moveTo(1.9, 2.05); cs.bezierCurveTo(4.0, 2.28, 6.25, 1.0, 7.15, -1.55);
  cs.quadraticCurveTo(7.08, -1.98, 6.7, -1.86); cs.bezierCurveTo(5.9, -0.62, 4.3, -0.55, 2.4, -1.2); cs.lineTo(1.9, -1.2); cs.closePath();
  [0.25, -1.25].forEach(function (oy) {
    var g = new THREE.ExtrudeGeometry(cs, { depth: 1.0, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 4, curveSegments: 28 });
    g.applyMatrix4(P); g.translate(0, oy, 0); head.add(mesh(g, steelDark));
  });
  var br = new THREE.Shape();
  br.moveTo(1.9, 2.05); br.quadraticCurveTo(2.9, 2.22, 3.7, 1.97); br.lineTo(3.7, -1.02); br.quadraticCurveTo(2.9, -1.14, 1.9, -1.2); br.closePath();
  var brg = new THREE.ExtrudeGeometry(br, { depth: 2.4, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 3, curveSegments: 12 });
  brg.applyMatrix4(P); brg.translate(0, -1.2, 0); head.add(mesh(brg, steelDark));
  var hp = [V2(0, 0), V2(1.35, 0.0), V2(1.62, 0.18), V2(1.72, 0.55), V2(1.62, 1.1), V2(1.5, 2.2), V2(1.55, 5), V2(1.58, 8), V2(1.5, 11), V2(1.32, 15), V2(1.16, 19), V2(1.08, 23), V2(1.06, 27), V2(1.12, 30), V2(1.22, 31.2), V2(1.2, 32), V2(1.16, 35.05), V2(0, 35.1)];
  var handle = new THREE.LatheGeometry(hp, 56);
  handle.rotateZ(-Math.PI / 2); handle.scale(1, 0.78, 1);
  hammer.add(mesh(handle, woodMat));
  var wedge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 2.1), steelBright);
  wedge.position.set(35.08, 0, 0); hammer.add(wedge); wedge.castShadow = true;
  function mesh(g, m) { var o = new THREE.Mesh(g, m); o.castShadow = true; return o; }
  function roundRect(sh, x, y, w, h, r) {
    sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r);
    sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r);
    sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
  }
  hammer.userData.head = head;
  return hammer;
};
