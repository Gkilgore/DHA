// The outdoor job site, and the two jobs that happen on it: a new structure, and an old board swapped for a new one.
// GSAP animates the plain numbers in `state`; pose() turns them into the scene.
import { clamp, lerp, part, studio, loop, reflections, ledScreen, crewMember, measure, faces } from 'scene-kit';

export const startState = () => ({
  px: 0, py: 37, pz: -.2, tx: 0, ty: 0, tz: -1.2, // camera position and target
  mx: 0, w: 19, // on a narrow screen: where to look instead of tx, and how many metres across must fit
  fit: 1, push: 0, shake: 0, night: 0,
  draw: 0, pick: 0, lines: 1, wire: 0, on: 0,
  cut: 0, // the ground in front drops away, so the footing can be seen from the side
  away: 1, legs: 0, boom: 0, auger: 0, drillX: -3.2, bit: 4, job: 0, // DHA's truck: how far off it is, outriggers, boom, and what is on the hook
  dig: 0, tidy: 0, mats: 0, rebar: 0, p0: 0, p1: 0, p2: 0, mix: 1, spin: 0, chute: 0, stream: 0, streamEnd: 0, pourX: -3.7, pour: 0, dry: 0, // the concrete truck
  haul: 1, gone: 0, hang: 0, swing: 0, release: 0,
  was: 0, trip: 2, take: 0, rails: 0, stock: 0, dims: 0, // swapping: is there an old board, which trip the flatbed is on, taking the old one down, new mounting steel
});
const VIEW = 'px py pz tx ty tz mx w fit push shake night draw pick lines wire on dims'.split(' '); // changes here never move a shadow

export async function createScene(canvas, state, { photo, logo, concrete, calm }) {
  const { T, renderer, scene, camera, load } = await studio(canvas, calm);
  const [concTex, photoTex, logoTex, oldTex] = await Promise.all([load(concrete), load(photo in faces ? faces[photo]() : photo), load(logo), state.was ? load(faces.oldField()) : null]);
  concTex.wrapS = concTex.wrapT = T.RepeatWrapping; concTex.anisotropy = 16;

  /* soil: layers and stones, drawn once */
  const sc = document.createElement('canvas'); sc.width = 2048; sc.height = 1024;
  const g = sc.getContext('2d'); g.scale(2, 2); let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#5a493b'; g.fillRect(0, 0, 1024, 512);
  ['#5d4c3d', '#6d5440', '#7b5a40', '#624a38', '#4e4036', '#3f362f'].forEach((c, i) => {
    g.fillStyle = c; g.beginPath(); g.moveTo(0, i * 86);
    for (let x = 0; x <= 1024; x += 32) g.lineTo(x, i * 86 + Math.sin(x / 1024 * Math.PI * 4 + i) * 9);
    g.lineTo(1024, 512); g.lineTo(0, 512); g.fill();
  });
  for (let i = 0; i < 9000; i++) { const v = rnd(), r = .35 + rnd() ** 7 * 11; g.fillStyle = v > .5 ? `rgba(205,185,160,${.08 + rnd() * .22})` : `rgba(18,12,8,${.1 + rnd() * .25})`; g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 512, r, r * .7, rnd() * 3, 0, 7); g.fill(); }
  const soilTex = new T.CanvasTexture(sc); soilTex.colorSpace = T.SRGBColorSpace; soilTex.wrapS = soilTex.wrapT = T.RepeatWrapping; soilTex.anisotropy = 16;

  /* grass: short blades in a few greens */
  const tc = document.createElement('canvas'); tc.width = tc.height = 1024; const tg = tc.getContext('2d'); tg.fillStyle = '#5c7a3c'; tg.fillRect(0, 0, 1024, 1024); tg.lineCap = 'round';
  for (let i = 0; i < 26000; i++) { const x = rnd() * 1024, y = rnd() * 1024, l = 4 + rnd() * 9, a = rnd() * 6.3, v = rnd(); tg.strokeStyle = v < .4 ? `rgba(38,58,22,${.15 + rnd() * .3})` : v < .8 ? `rgba(132,160,84,${.12 + rnd() * .3})` : `rgba(190,190,120,${.08 + rnd() * .16})`; tg.lineWidth = 1 + rnd() * 1.4; tg.beginPath(); tg.moveTo(x, y); tg.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); tg.stroke(); }
  const turfTex = new T.CanvasTexture(tc); turfTex.colorSpace = T.SRGBColorSpace; turfTex.wrapS = turfTex.wrapT = T.RepeatWrapping; turfTex.anisotropy = 16;

  const std = o => 'metalness' in o ? new T.MeshStandardMaterial(o) : new T.MeshLambertMaterial(o);
  const M = {
    soil: std({ map: soilTex }), turf: std({ map: turfTex }), dirt: std({ map: soilTex, color: 0xd9a27c }), conc: std({ map: concTex, color: 0xf0eee8 }),
    steel: std({ color: 0x4d545a, roughness: .38, metalness: .4 }), rebar: std({ color: 0x9a5534 }),
    frame: std({ color: 0x1b1c1e }), cable: std({ color: 0x222222 }),
    ink: new T.MeshBasicMaterial({ color: 0xffffff, transparent: true }), inkB: new T.MeshBasicMaterial({ color: 0xffffff, transparent: true }),
    edge: new T.LineBasicMaterial({ color: 0x0c0d0e, transparent: true, opacity: .75 }), lip: new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5 }),
    seam: new T.LineBasicMaterial({ color: 0x2a2d2f, transparent: true, opacity: .45 }), hot: new T.MeshBasicMaterial({ color: 0xf97233, transparent: true }), wire: new T.MeshBasicMaterial({ color: 0xff8a4c }),
  };

  // Box from corner to corner, textured by real-world position so neighbours line up
  function block(x0, x1, y0, y1, z0, z1, mat, scale = 8, vScale = 4) {
    const geo = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return skin(geo, mat, scale, vScale);
  }
  function skin(geo, mat, scale, vScale) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(n.getY(i)) > .5) uv.setXY(i, p.getX(i) / scale, p.getZ(i) / scale);
      else uv.setXY(i, (Math.abs(n.getZ(i)) > .5 ? p.getX(i) : p.getZ(i)) / scale, p.getY(i) / vScale);
    }
    const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m;
  }

  // a hairline along every hard edge keeps shapes crisp, like an ink outline on a drawing
  const outline = (mesh, mat = M.edge) => { const l = new T.LineSegments(new T.EdgesGeometry(mesh.geometry, 30), mat); mesh.add(l); return mesh; };

  /* ground, cut open at the front like an architect's section model */
  const X = 70, P = 4.8, D = -2.4, F = 2.2, B = -1.6, BK = -70;
  const ring = (y0, y1, mat, scale, v) => { const sh = new T.Shape([[-X, F], [-P, F], [-P, B], [P, B], [P, F], [X, F], [X, BK], [-X, BK]].map(([x, z]) => new T.Vector2(x, -z))), geo = new T.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0); return skin(geo, mat, scale, v); }; // one piece, so no seams show in the grass
  scene.add(ring(-4.4, -.22, M.soil, 8, 4.4), ring(-.22, 0, M.turf, 7, 4));
  scene.add(block(-P, P, -4.4, D, B, F, M.soil, 8, 4.4));
  const sod = block(-P, P, -.22, 0, B, F, M.turf, 7); scene.add(sod);
  const chunks = [], nx = 8, ny = 2, nz = 3;
  for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const w = 2 * P / nx, h = (-.22 - D) / ny, d = (F - B) / nz, x = -P + i * w, y = -.22 - j * h, z = F - k * d;
    const m = block(x, x + w, y - h, y, z - d, z, M.soil), c = new T.Vector3(x + w / 2, y - h / 2, z - d / 2);
    m.geometry.translate(-c.x, -c.y, -c.z); m.position.copy(c); scene.add(m);
    chunks.push({ m, c, o: (i * nz * ny + j * nz + k) / (nx * ny * nz), dx: 1.8 - c.x + (rnd() - .5) * 1.6, dy: 3.4 + rnd() * 1.4, dz: -4.2 - c.z + rnd() * .8, r: (rnd() - .5) * 9, q: (rnd() - .5) * 9 });
  }

  /* the field in front: one slab that sinks for the digging and comes back up for the installation */
  const front = new T.Group(); scene.add(front); { const f = block(-X, X, -.22, 0, F, 150, M.turf, 7); f.castShadow = false; front.add(f); }
  const flat = (geo, color, y, opacity = 1) => { geo.rotateX(-Math.PI / 2); const m = new T.Mesh(geo, std({ color, transparent: opacity < 1, opacity })); m.position.y = y; m.receiveShadow = true; front.add(m); return m; };
  const mid = 31, arc = (r0, r1) => new T.RingGeometry(r0, r1, 96, 1, 0, Math.PI); // the end of a running track
  flat(arc(19, 25.6), 0x9c4a35, .02).position.z = mid; for (let i = 0; i <= 6; i++) flat(arc(19 + i * 1.1 - .035, 19 + i * 1.1 + .035), 0xf2efe8, .035).position.z = mid;
  for (const sx of [-1, 1]) { const m = flat(new T.PlaneGeometry(6.6, 50), 0x9c4a35, .02); m.position.x = sx * 22.3; m.position.z = mid + 25; }
  for (let i = 0; i < 9; i += 2) { const m = flat(new T.PlaneGeometry(26, 3.6), 0x20330f, .015, .16); m.position.z = 19.8 + i * 3.6; }
  for (const [w, d, x, z] of [[26.2, .2, 0, 18], [26.2, .12, 0, 24], [26.2, .12, 0, 27.6], [26.2, .12, 0, 31.2], [.2, 40, -13, 38], [.2, 40, 13, 38]]) { const m = flat(new T.PlaneGeometry(w, d), 0xf2efe8, .03); m.position.x = x; m.position.z = z; }

  /* around the field: fence, stands, trees and the school */
  const dummy = new T.Object3D(), many = (geo, mat, list, shadow) => { const m = new T.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, color], i) => { dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(0, ry, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (color !== undefined) m.setColorAt(i, new T.Color(color)); }); m.castShadow = !!shadow; m.receiveShadow = !!shadow; m.frustumCulled = false; return m; };
  const cube = new T.BoxGeometry(1, 1, 1), pole = new T.CylinderGeometry(.5, .5, 1, 10), fz = -10.5;
  scene.add(many(pole, std({ color: 0x33383a }), [...Array.from({ length: 41 }, (_, i) => [-60 + i * 3, .75, fz, .09, 1.5, .09])], true));
  scene.add(many(cube, std({ color: 0x33383a }), [[0, 1.5, fz, 120, .06, .06], [0, .08, fz, 120, .05, .05]]));
  const nc = document.createElement('canvas'); nc.width = nc.height = 64; const ng = nc.getContext('2d'); ng.strokeStyle = 'rgba(40,46,48,.8)'; ng.lineWidth = 3; ng.beginPath(); for (const d of [-64, 0, 64]) { ng.moveTo(d, 0); ng.lineTo(d + 64, 64); ng.moveTo(d + 64, 0); ng.lineTo(d, 64); } ng.stroke();
  const net = new T.CanvasTexture(nc); net.wrapS = net.wrapT = T.RepeatWrapping; net.repeat.set(480, 6); net.anisotropy = 8;
  { const m = new T.Mesh(new T.PlaneGeometry(120, 1.45), new T.MeshLambertMaterial({ map: net, transparent: true, side: T.DoubleSide, depthWrite: false })); m.position.set(0, .78, fz); scene.add(m); }
  for (const sx of [-1, 1]) { // aluminium stands on a steel frame
    const g2 = new T.Group(), rows = [], legs = []; for (let r = 0; r < 11; r++) { rows.push([0, .8 + r * .46, -r * .8, 26, .1, .4, 0, 0xc6ccce], [0, .5 + r * .46, -r * .8 + .1, 26, .08, .84, 0, 0x7f878a], [0, .28 + r * .46, -r * .8 + .5, 26, .42, .05, 0, 0x5e6669]); for (let i = 0; i <= 8; i++) legs.push([-12.8 + i * 3.2, (.4 + r * .46) / 2, -r * .8, .1, .4 + r * .46, .1]); }
    for (let i = 0; i <= 16; i++) legs.push([-13 + i * 1.625, 6, -8.6, .07, 1.5, .07]); legs.push([0, 6.7, -8.6, 26, .07, .07]);
    g2.add(many(cube, std({ color: 0xffffff }), rows, true), many(cube, std({ color: 0x4a5154 }), legs));
    if (sx < 0) { const b = new T.Mesh(new T.BoxGeometry(9, 2.3, 2.6), std({ color: 0xd9d6cd })), w = new T.Mesh(new T.PlaneGeometry(8.2, .95), std({ color: 0x20282d })); b.position.set(0, 7.2, -10.4); w.position.set(0, 7.45, -9.08); g2.add(b, w); }
    g2.position.set(sx * 27, 0, -15); g2.rotation.y = -sx * .42; scene.add(g2);
  }
  const leaf = new T.IcosahedronGeometry(1, 2); { const q = leaf.attributes.position, d = new T.Vector3(); for (let i = 0; i < q.count; i++) { d.fromBufferAttribute(q, i); d.multiplyScalar(1 + .11 * Math.sin(d.x * 9 + d.y * 4) * Math.cos(d.z * 8 - d.y * 6) + .07 * Math.sin(d.y * 17 + d.x * 13 + d.z * 11)); q.setXYZ(i, d.x, d.y, d.z); } leaf.attributes.normal.copy(leaf.attributes.position); }
  const lfc = document.createElement('canvas'); lfc.width = lfc.height = 256; const lf = lfc.getContext('2d'); lf.fillStyle = '#c9c9c9'; lf.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = rnd(); lf.fillStyle = v < .5 ? `rgba(20,30,10,${rnd() * .5})` : `rgba(255,255,225,${rnd() * .55})`; lf.beginPath(); lf.ellipse(rnd() * 256, rnd() * 256, 2 + rnd() * 3, 1 + rnd() * 2, rnd() * 3, 0, 7); lf.fill(); } const leafTex = new T.CanvasTexture(lfc); leafTex.colorSpace = T.SRGBColorSpace; leafTex.wrapS = leafTex.wrapT = T.RepeatWrapping; leafTex.repeat.set(3, 2);
  const trunks = [], leaves = [], greens = [0x4d6b35, 0x5d7a3a, 0x3f5a2f, 0x6c8242, 0x55703a];
  for (let i = 0; i < 74; i++) { const x = -78 + i * 2.15 + (rnd() - .5) * 2, z = -34 - rnd() * 13, h = 5 + rnd() * 4.5, c = greens[Math.floor(rnd() * 5)]; trunks.push([x, h * .3, z, .45, h * .6, .45]); for (let k = 0; k < 7; k++) leaves.push([x + (rnd() - .5) * 3.4, h * (.55 + k * .075), z + (rnd() - .5) * 2.6, 1.9 - k * .16 + rnd() * .5, 1.5 - k * .08 + rnd() * .4, 1.8 - k * .15, rnd() * 6, c]); }
  scene.add(many(pole, std({ color: 0x4b3b2d }), trunks), many(leaf, new T.MeshLambertMaterial({ color: 0xffffff, map: leafTex }), leaves));
  scene.add(many(cube, std({ color: 0xffffff }), [[9, 2.6, -29, 24, 5.2, 7, 0, 0x8f5a45], [9, 5.3, -29, 24.6, .3, 7.6, 0, 0xd3cec2], [25, 3.6, -30, 9, 7.2, 8, 0, 0x7f4f3d], [25, 7.3, -30, 9.5, .3, 8.5, 0, 0xd3cec2]]));
  scene.add(many(cube, std({ color: 0x2a343b }), Array.from({ length: 20 }, (_, i) => [-1.4 + (i % 10) * 2.3, i < 10 ? 1.7 : 3.8, -25.46, 1.4, 1.1, .1])));

  /* site plan: every line draws itself */
  const plan = []; const line = (x0, z0, x1, z1, w, mat, o, len = .3) => {
    const L = Math.hypot(x1 - x0, z1 - z0), geo = new T.PlaneGeometry(L, w); geo.rotateX(-Math.PI / 2); geo.translate(L / 2, 0, 0);
    const m = new T.Mesh(geo, mat); m.position.set(x0, mat === M.hot ? .05 : .03, z0); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); scene.add(m); plan.push({ m, o, len, hot: mat === M.hot }); };
  for (let i = 0; i <= 12; i++) line(-12 + i * 2, -8.4, -12 + i * 2, 1.7, .05, M.ink, i * .02);
  for (let i = 0; i <= 5; i++) line(-12.4, -8 + i * 1.9, 12.4, -8 + i * 1.9, .05, M.ink, .1 + i * .03);
  const rect = (cx, cz, w, d, t, mat, o) => { const a = cx - w / 2, b = cx + w / 2, c = cz - d / 2, e = cz + d / 2; line(a, c, b, c, t, mat, o, .12); line(b, c, b, e, t, mat, o + .08, .08); line(b, e, a, e, t, mat, o + .14, .12); line(a, e, a, c, t, mat, o + .22, .08); };
  for (const [x, z, o] of [[-7.4, -6, .28], [7.2, -5, .36]]) { rect(x, z, 7, 2.2, .13, M.inkB, o); line(x - 3.5, z - 1.1, x + 3.5, z + 1.1, .13, M.inkB, o + .3, .07); line(x + 3.5, z - 1.1, x - 3.5, z + 1.1, .13, M.inkB, o + .35, .07); }
  const fill = new T.Mesh(new T.PlaneGeometry(2 * P - .3, F - B - .3), new T.MeshBasicMaterial({ color: 0xf97233, transparent: true, opacity: 0 })); fill.rotation.x = -Math.PI / 2; fill.position.set(0, .04, .3); scene.add(fill);
  rect(0, .3, 2 * P - .3, F - B - .3, .2, M.hot, .69);

  /* steel */
  const cage = new T.Group(); scene.add(cage);
  const rods = [], one = new T.Vector3(1, 1, 1);
  const rod = (x0, y0, z0, x1, y1, z1) => { const a = new T.Vector3(x0, y0, z0), b = new T.Vector3(x1, y1, z1), L = a.distanceTo(b); rods.push(new T.Matrix4().compose(a.clone().lerp(b, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()), one.clone().setY(L))); };
  const pile = new T.Mesh(new T.ConeGeometry(2.3, 1.7, 22, 4), M.dirt); { const q = pile.geometry.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < .8) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 + .08 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 7 + q.getY(i) * 5); q.setXYZ(i, q.getX(i) * k, q.getY(i) + (q.getY(i) > -.8 ? .08 * Math.sin(a * 5) : 0), q.getZ(i) * k); } pile.geometry.translate(0, .85, 0); pile.geometry.computeVertexNormals(); pile.position.set(1.8, 0, -4.15); pile.castShadow = pile.receiveShadow = true; scene.add(pile); }
  for (const y of [D + .25, -.55]) { for (let i = 0; i < 6; i++) rod(-4.5, y, -1.3 + i * .64, 4.5, y, -1.3 + i * .64); for (let i = 0; i < 15; i++) rod(-4.48 + i * .64, y, -1.35, -4.48 + i * .64, y, 1.95); }
  for (let i = 0; i < 8; i++) for (const z of [-1.3, 1.9]) rod(-4.48 + i * 1.28, D + .2, z, -4.48 + i * 1.28, -.5, z);
  const bars = new T.InstancedMesh(new T.CylinderGeometry(.035, .035, 1, 8), M.rebar, rods.length); rods.forEach((r, i) => bars.setMatrixAt(i, r)); bars.castShadow = true; cage.add(bars);
  const posts = [-3.2, 0, 3.2].map(x => {
    const p = new T.Group(), H = 10.3, b = (w, d, z) => { const m = new T.Mesh(new T.BoxGeometry(w, H, d), M.steel); m.position.set(0, H / 2, z); m.castShadow = m.receiveShadow = true; p.add(outline(m)); };
    b(.66, .08, .24); b(.66, .08, -.24); b(.08, .44, 0); p.userData.x = x; p.rotation.order = 'YZX'; scene.add(p); return p;
  });

  /* concrete */
  const wet = std({ map: concTex, color: 0x9a978f }), wetC = new T.Color(0x9a978f), dryC = new T.Color(0xf0eee8);
  const pourGeo = block(-P + .02, P - .02, 0, 2.52, B + .02, F - .01, wet, 6, 6); pourGeo.position.y = D; scene.add(outline(pourGeo, M.lip));
  const sg = new T.CylinderGeometry(.13, .19, 1, 20); sg.translate(0, -.5, 0); const stream = new T.Mesh(sg, wet); stream.castShadow = true; scene.add(stream);
  const heap = new T.Mesh(new T.SphereGeometry(1, 24, 10), wet); heap.receiveShadow = true; scene.add(heap);

  /* the board */
  const board = new T.Group(); scene.add(board);
  const box = (w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), M.frame); m.position.set(x, y, z); m.castShadow = true; board.add(outline(m)); return m; };
  const SW = 8.9, SH = 5; box(9.4, 5.5, .55, 0, 0, 0); box(3.5, 1.7, .3, 0, 3.72, .06);
  for (const y of [-2.63, 2.63]) box(9.4, .24, .12, 0, y, .33); for (const x of [-4.58, 4.58]) box(.24, 5.02, .12, x, 0, .33);
  const struts = [], strut = (x0, y0, x1, y1, w) => { const a = new T.Vector3(x0, y0, -.05), v = new T.Vector3(x1 - x0, y1 - y0, 0); struts.push(new T.Matrix4().compose(a.addScaledVector(v, .5), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.atan2(v.y, v.x)), new T.Vector3(v.length() + w, w, .16))); };
  const arch = x => 3.35 + 1.05 * (1 - (x / 4.6) ** 2), bays = 10, at = i => -4.6 + i * 9.2 / bays;
  strut(-4.6, 2.86, 4.6, 2.86, .15);
  for (let i = 0; i <= bays; i++) { strut(at(i), 2.86, at(i), arch(at(i)), .11); if (i < bays) { strut(at(i), arch(at(i)), at(i + 1), arch(at(i + 1)), .16); i < bays / 2 ? strut(at(i), 2.86, at(i + 1), arch(at(i + 1)), .09) : strut(at(i), arch(at(i)), at(i + 1), 2.86, .09); } }
  const truss = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), M.frame, struts.length); struts.forEach((m, i) => truss.setMatrixAt(i, m)); truss.castShadow = true; board.add(truss);
  const lc = document.createElement('canvas'); lc.width = logoTex.image.width; lc.height = logoTex.image.height; const lg = lc.getContext('2d'); lg.drawImage(logoTex.image, 0, 0); lg.globalCompositeOperation = 'source-in'; lg.fillStyle = '#fff'; lg.fillRect(0, 0, lc.width, lc.height);
  const lt = new T.CanvasTexture(lc); lt.colorSpace = T.SRGBColorSpace; lt.anisotropy = photoTex.anisotropy = 16; const lh = 1.35, logoM = new T.Mesh(new T.PlaneGeometry(lh * lc.width / lc.height, lh), new T.MeshBasicMaterial({ map: lt, transparent: true })); logoM.position.set(0, 3.74, .23); board.add(logoM);
  const screen = ledScreen(T, photoTex, SW, SH), screenMat = screen.material; screen.position.z = .3; board.add(screen);
  screenMat.transparent = true; screenMat.depthTest = screenMat.depthWrite = false; screen.renderOrder = 2; // drawn last: nothing ever stands in front of it, and slivers of the posts behind can't show through
  const HOME = new T.Vector3(0, 5.95, .66), tmp2 = new T.Vector3();

  /* DHA's digger truck. x runs from the back of the truck to the front bumper */
  const paint = (color, roughness = .32, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const W_ = { white: paint(0xeeeeea), dark: paint(0x1d1f21, .55), grey: paint(0x9aa0a3, .35, .5), glass: paint(0x1a252c, .06, .3), tyre: std({ color: 0x161616 }), red: std({ color: 0xb3261c }), amber: paint(0xf0a030), steel: new T.MeshLambertMaterial({ color: 0x6d6a66, side: T.DoubleSide }) };
  const truck = new T.Group(); scene.add(truck);
  const add = (to, geo, mat, x, y, z, line = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (line) outline(m, M.seam); to.add(m); return m; };
  const bx = (to, mat, x0, x1, y0, y1, z0, z1, line) => add(to, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, line);
  const side = (to, pts, half, mat, bevel = .05) => { const sh = new T.Shape(pts.map(q => new T.Vector2(...q))), geo = new T.ExtrudeGeometry(sh, { depth: 2 * half - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); geo.translate(0, 0, -half + bevel); return add(to, geo, mat, 0, 0, 0); };
  const glass2 = W_.glass.clone(); glass2.side = T.DoubleSide; const under_ = new T.MeshLambertMaterial({ color: 0x131313, side: T.DoubleSide });
  const wheel = (to, x, dual, list) => { for (const z of [-1, 1]) { const w = new T.Group(); w.position.set(x, .6, z * (dual ? 1.02 : 1.12)); const t = add(w, new T.CylinderGeometry(.6, .6, dual ? .62 : .34, 28), W_.tyre, 0, 0, 0, false); t.rotation.x = Math.PI / 2; const h = add(w, new T.CylinderGeometry(.33, .33, .03, 20), W_.grey, 0, 0, z * (dual ? .32 : .18), false); h.rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) add(w, new T.CylinderGeometry(.045, .045, .05, 6), W_.dark, Math.cos(i * 1.047) * .22, Math.sin(i * 1.047) * .22, z * (dual ? .335 : .195), false).rotation.x = Math.PI / 2; to.add(w); list.push(w); } };
  // cab, hood and front axle, shared by the three trucks
  const cab = (to, dx, coat, list) => {
    const c = new T.Group(); c.position.x = dx; to.add(c);
    side(c, [[4.75, .95], [6.75, .95], [6.75, 1.95], [6.2, 3.02], [5.95, 3.1], [4.75, 3.1]], 1.25, coat); side(c, [[6.7, 1.05], [8.25, 1.05], [8.32, 1.62], [8.05, 1.9], [6.7, 2.08]], .98, coat);
    for (const z of [-1, 1]) {
      const win = new T.Mesh(new T.ShapeGeometry(new T.Shape([[5.1, 2.02], [6.55, 2.02], [6.1, 2.88], [5.1, 2.88]].map(q => new T.Vector2(...q)))), glass2); win.position.z = z * 1.262; c.add(win);
      bx(c, W_.dark, 5.02, 5.035, 1.02, 2.95, z * 1.255 - .006, z * 1.255 + .006, false); bx(c, W_.dark, 5.15, 5.33, 1.82, 1.87, z * 1.27 - .02, z * 1.27 + .02, false);
      bx(c, W_.dark, 6.62, 6.74, 2.1, 2.62, z * 1.52 - .1, z * 1.52 + .1, false); bx(c, W_.grey, 8.2, 8.36, 1.28, 1.55, z * .72 - .17, z * .72 + .17, false); bx(c, W_.dark, 5, 6.4, .62, .74, z * 1.2 - .14, z * 1.2 + .14, false);
      const f = new T.Shape(); f.absarc(7.45, .62, .86, 0, Math.PI, false); f.absarc(7.45, .62, .7, Math.PI, 0, true); add(c, new T.ExtrudeGeometry(f, { depth: .34, bevelEnabled: false }), coat, 0, 0, z > 0 ? .95 : -1.29);
    }
    { const m = new T.Mesh(new T.PlaneGeometry(1.06, 2.2), W_.glass); m.position.set(6.53, 2.53, 0); m.rotation.set(0, Math.PI / 2, 0); m.rotation.order = 'YXZ'; m.rotation.x = -.476; c.add(m); }
    bx(c, W_.dark, 8.3, 8.36, 1.12, 1.62, -.5, .5); for (let i = 0; i < 5; i++) bx(c, W_.grey, 8.35, 8.38, 1.17 + i * .095, 1.21 + i * .095, -.46, .46, false);
    bx(c, W_.dark, 8.4, 8.72, .62, 1.02, -1.36, 1.36); wheel(c, 7.45, 0, list);
  };
  const wheels = []; bx(truck, W_.dark, -1.5, 8.3, .72, .98, -.55, .55, false); cab(truck, 0, W_.white, wheels); wheel(truck, .75, 1, wheels);
  for (const z of [-1, 1]) {
    bx(truck, W_.white, -1.25, 4.45, .95, 2.05, z * 1.02 - .32, z * 1.02 + .32); // tool boxes
    for (const x of [-.2, .75, 1.7, 2.65, 3.6]) bx(truck, W_.grey, x - .012, x + .012, 1, 2, z * 1.342 - .008, z * 1.342 + .008, false);
    for (const x of [.1, 1.05, 2, 2.95, 3.9]) bx(truck, W_.dark, x, x + .16, 1.62, 1.68, z * 1.35 - .015, z * 1.35 + .015, false);
    for (let i = 0; i < 6; i++) bx(truck, i % 2 ? W_.white : W_.red, -1.1 + i * .9, -.65 + i * .9, .97, 1.04, z * 1.35 - .012, z * 1.35 + .012, false);
    const lg2 = new T.Mesh(new T.PlaneGeometry(1.12, 1.12 * logoTex.image.height / logoTex.image.width), new T.MeshBasicMaterial({ map: logoTex, transparent: true })); lg2.position.set(5.72, 1.5, z * 1.27); lg2.rotation.y = z < 0 ? Math.PI : 0; truck.add(lg2);
    const r = new T.Shape(); r.absarc(.75, .62, .84, 0, Math.PI, false); r.lineTo(1.59, .62); const rm = new T.Mesh(new T.ShapeGeometry(r), under_); rm.position.z = z * 1.346; truck.add(rm);
  }
  bx(truck, W_.dark, -1.7, -1.25, .75, 1.3, -1.2, 1.2); bx(truck, W_.grey, -1.2, 4.4, 1.1, 1.2, -.72, .72, false); add(truck, new T.CylinderGeometry(.09, .11, .16, 12), W_.amber, 5.2, 3.2, .7, false);
  const legs = []; for (const x of [-1.05, 4.6]) for (const z of [-1, 1]) { const g3 = new T.Group(); g3.position.set(x, 1.35, z * 1.15); g3.rotation.x = z * -.62; add(g3, new T.BoxGeometry(.24, 1.1, .24), W_.white, 0, -.45, 0); const slide = new T.Group(); add(slide, new T.BoxGeometry(.17, 1.05, .17), W_.white, 0, -.55, 0); const foot = add(slide, new T.BoxGeometry(.5, .07, .5), W_.dark, 0, -1.1, 0, false); foot.rotation.x = z * .62; g3.add(slide); truck.add(g3); legs.push(slide); }
  const turret = new T.Group(); turret.position.set(.35, 0, 0); truck.add(turret); add(turret, new T.CylinderGeometry(.55, .62, .9, 24), W_.white, 0, 1.6, 0); add(turret, new T.CylinderGeometry(.68, .68, .12, 24), W_.dark, 0, 2.1, 0, false);
  bx(turret, W_.white, -.42, .3, 2.15, 3.35, -.42, -.28); bx(turret, W_.white, -.42, .3, 2.15, 3.35, .28, .42); bx(turret, W_.white, -.45, .35, 2.15, 2.4, -.45, .45); bx(turret, W_.dark, -.5, .05, 2.35, 2.5, .6, 1.1, false); bx(turret, W_.dark, -.58, -.48, 2.45, 3.1, .6, 1.1, false); bx(turret, W_.grey, -.1, .02, 2.2, 2.4, .4, .7, false);
  const PIV = 3.2, boom = new T.Group(); boom.position.y = PIV; turret.add(boom);
  bx(boom, W_.white, -.35, 6.5, -.27, .27, -.24, .24); const b2 = new T.Group(), b3 = new T.Group(); boom.add(b2, b3); bx(b2, W_.white, -7.5, 0, -.2, .2, -.18, .18); bx(b2, W_.grey, -.25, .02, -.24, .24, -.22, .22, false); bx(b3, W_.white, -7.5, 0, -.14, .14, -.12, .12);
  for (const z of [-.2, .2]) { const w = add(b3, new T.CylinderGeometry(.34, .34, .08, 20), W_.grey, 0, .02, z, false); w.rotation.x = Math.PI / 2; } add(b3, new T.CylinderGeometry(.27, .27, .3, 18), W_.dark, 0, .02, 0, false).rotation.x = Math.PI / 2; bx(b3, W_.grey, -.6, .1, -.26, .22, -.15, .15);
  const ram = add(boom, new T.CylinderGeometry(.1, .1, 1, 12), W_.grey, 0, 0, 0, false); ram.geometry.translate(0, .5, 0); // lift cylinder

  // auger: a bar that reaches down from the boom, and three turns of flight on the end
  const auger = new T.Group(); scene.add(auger); const bar = add(auger, new T.BoxGeometry(.16, 1, .16), W_.steel, 0, 0, 0, false); bar.geometry.translate(0, -.5, 0); const drill = new T.Group(); auger.add(drill); add(drill, new T.CylinderGeometry(.09, .09, 3, 10), W_.steel, 0, 1.5, 0, false); add(drill, new T.ConeGeometry(.2, .4, 10), W_.steel, 0, -.12, 0, false).rotation.x = Math.PI; add(auger, new T.CylinderGeometry(.24, .24, .6, 14), W_.dark, 0, -.1, 0, false);
  { const n = 110, v = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 * 4, y = .1 + i / n * 2.7; v.push(Math.cos(a) * .09, y, Math.sin(a) * .09, Math.cos(a) * .62, y, Math.sin(a) * .62); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(v, 3)); h.setIndex(ix); h.computeVertexNormals(); add(drill, h, W_.steel, 0, 0, 0, false); }

  // winch line, hook, and the two legs of the sling
  const rope = () => { const m = new T.Mesh(new T.CylinderGeometry(.04, .04, 1, 6), M.cable); m.geometry.translate(0, -.5, 0); m.castShadow = true; scene.add(m); return m; }, Y = new T.Vector3(0, -1, 0), tmp = new T.Vector3();
  const span = (m, a, b) => { tmp.copy(b).sub(a); const L = tmp.length(); m.position.copy(a); m.scale.y = Math.max(.001, L); m.quaternion.setFromUnitVectors(Y, tmp.divideScalar(L || 1)); };
  const winch = rope(), sling = [rope(), rope()], hook = new T.Group(); scene.add(hook); add(hook, new T.CylinderGeometry(.13, .17, .4, 12), W_.amber, 0, 0, 0, false); { const h = add(hook, new T.TorusGeometry(.17, .05, 8, 16, 4.4), W_.dark, 0, -.36, 0, false); h.rotation.z = -2.4; }

  /* the concrete truck: x runs from the chute at the back to the front bumper. It backs in from the left */
  const mixer = new T.Group(), mixWheels = []; mixer.rotation.y = Math.PI; scene.add(mixer); const mixCoat = paint(0xe9e6de), stripe = paint(0xc4472b);
  bx(mixer, W_.dark, .3, 9.8, .78, 1.04, -.5, .5, false); cab(mixer, 1.6, mixCoat, mixWheels); wheel(mixer, 1.6, 1, mixWheels); wheel(mixer, 2.95, 1, mixWheels);
  for (const z of [-1, 1]) { const f = new T.Shape(); f.moveTo(.75, 1.02); f.lineTo(.95, 1.36); f.lineTo(3.6, 1.36); f.lineTo(3.8, 1.02); f.lineTo(3.68, 1.02); f.lineTo(3.52, 1.28); f.lineTo(1.03, 1.28); f.lineTo(.87, 1.02); add(mixer, new T.ExtrudeGeometry(f, { depth: .66, bevelEnabled: false }), W_.dark, 0, 0, z > 0 ? .7 : -1.36, false);
    bx(mixer, W_.grey, 4.3, 5.7, .62, 1.12, z * 1.05 - .24, z * 1.05 + .24); bx(mixer, W_.dark, .82, .98, 1, 3.05, z * .62 - .07, z * .62 + .07, false); bx(mixer, W_.dark, 5.75, 5.95, 1, 2.2, z * .5 - .1, z * .5 + .1, false); bx(mixer, W_.red, .26, .32, .82, .98, z * .4 - .12, z * .4 + .12, false); }
  const dc = document.createElement('canvas'); dc.width = 1024; dc.height = 512; const dg = dc.getContext('2d'); dg.fillStyle = '#eeebe3'; dg.fillRect(0, 0, 1024, 512); dg.fillStyle = '#c4472b';
  for (let k = -2; k < 4; k++) { const x = k * 512; dg.beginPath(); dg.moveTo(x, 0); dg.lineTo(x + 150, 0); dg.lineTo(x + 150 + 512, 512); dg.lineTo(x + 512, 512); dg.fill(); }
  const dt = new T.CanvasTexture(dc); dt.colorSpace = T.SRGBColorSpace; dt.wrapS = T.RepeatWrapping; dt.anisotropy = 16;
  const drumAxis = new T.Group(); drumAxis.position.set(.95, 3.4, 0); drumAxis.rotation.z = -Math.PI / 2 - .17; mixer.add(drumAxis);
  const prof = new T.SplineCurve([[.5, 0], [.62, .35], [.95, 1.3], [1.25, 2.4], [1.32, 3.2], [1.22, 4.2], [.95, 4.95], [.6, 5.2]].map(q => new T.Vector2(...q))).getPoints(40); prof.push(new T.Vector2(0, 5.22));
  const drum = new T.Mesh(new T.LatheGeometry(prof, 56), new T.MeshStandardMaterial({ map: dt, roughness: .38, side: T.DoubleSide })); drum.castShadow = drum.receiveShadow = true; drumAxis.add(drum); { const r = add(drumAxis, new T.TorusGeometry(.83, .06, 8, 36), W_.grey, 0, .95, 0, false); r.rotation.x = Math.PI / 2; }
  const hop = new T.MeshStandardMaterial({ color: 0x9aa0a3, roughness: .5, metalness: .4, side: T.DoubleSide });
  add(mixer, new T.CylinderGeometry(.62, .34, .6, 18, 1, true), hop, .62, 3.95, 0, false); add(mixer, new T.CylinderGeometry(.55, .24, .8, 18, 1, true), hop, .4, 2.62, 0, false); bx(mixer, W_.dark, .2, .9, 1.7, 1.8, -.12, .12, false);
  for (let i = 0; i < 7; i++) bx(mixer, W_.grey, .74, .78, 1.2 + i * .3, 1.24 + i * .3, .75, 1.15, false); for (const z of [.75, 1.15]) bx(mixer, W_.grey, .73, .79, 1.1, 3.4, z - .025, z + .025, false);
  const chute = new T.Group(), trough = (r, len, at) => { const q = new T.CylinderGeometry(r, r, len, 14, 1, true, -Math.PI / 2, Math.PI); q.rotateX(Math.PI / 2); q.translate(0, 0, at + len / 2); const m = new T.Mesh(q, hop); m.castShadow = true; chute.add(m); return m; }; scene.add(chute); trough(.27, .55, 0); trough(.24, .55, .45); const slurry = new T.Mesh(new T.BoxGeometry(.3, .06, .97), wet); slurry.position.set(0, -.1, .5); chute.add(slurry);

  /* the flatbed that brings the board. It backs in from the right */
  const flatbed = new T.Group(), flatWheels = []; scene.add(flatbed); const flatCoat = paint(0x39444c); cab(flatbed, 5.5, flatCoat, flatWheels); for (const x of [1.3, 2.65]) wheel(flatbed, x, 1, flatWheels);
  bx(flatbed, W_.dark, .1, 13.6, .74, 1, -.5, .5, false); bx(flatbed, std({ color: 0x7a5f45 }), 0, 9.95, 1.22, 1.32, -1.25, 1.25); for (const z of [-1, 1]) { bx(flatbed, W_.dark, 0, 9.95, 1.08, 1.32, z * 1.28 - .04, z * 1.28 + .04, false); for (let i = 0; i < 6; i++) bx(flatbed, i % 2 ? W_.white : W_.red, .3 + i * 1.65, .9 + i * 1.65, 1.16, 1.24, z * 1.325 - .01, z * 1.325 + .01, false); }
  bx(flatbed, W_.dark, 9.85, 9.97, 1.32, 2.7, -1.2, 1.2); for (const x of [1.6, 5, 8.4]) { bx(flatbed, W_.dark, x - .06, x + .06, 1.32, 4.6, -.62, -.5, false); const b = bx(flatbed, W_.dark, x - .05, x + .05, 0, 3.1, -.05, .05, false); b.position.set(x, 2.75, -.86); b.rotation.x = .19; } // rack the board leans against

  /* the crew */
  const worker = crewMember(T, { add, bx, std, paint });
  const crew = [[6.1, 1.1, -1.9, 1], [-5.45, 1.62, 1.1, 0], [-1.9, -2.9, .5, 2]].map(([x, z, ry, pose]) => {
    const { g3, arms } = worker(); g3.position.set(x, 0, z); g3.rotation.y = ry; scene.add(g3);
    return { g3, arms, pose };
  });

  /* a swap starts with the old board on the posts, and new mounting steel waiting on the grass */
  const old = new T.Group(), rails = new T.Group(), OH = 4.3; scene.add(old, rails);
  if (oldTex) {
    oldTex.anisotropy = 16; bx(old, std({ color: 0x3a5578 }), -4.6, 4.6, -OH / 2, OH / 2, -.24, .2); const f = new T.Mesh(new T.PlaneGeometry(9.1, 4.2), std({ map: oldTex })); f.position.z = .215; f.receiveShadow = true; old.add(f);
    for (const x of [-3.2, 0, 3.2]) bx(old, W_.grey, x - .05, x + .05, OH / 2, OH / 2 + .2, -.05, .05, false);
    for (const y of [-1.5, 1.5]) { bx(rails, W_.grey, -4.5, 4.5, y - .11, y + .11, -.05, .05); bx(rails, W_.grey, -4.5, 4.5, y + .08, y + .11, .05, .13, false); for (const x of [-3.2, 0, 3.2]) bx(rails, W_.dark, x - .2, x + .2, y - .2, y + .2, -.08, -.04, false); }
    for (const x of [-4.2, 4.2]) bx(rails, W_.grey, x - .07, x + .07, -1.5, 1.5, -.04, .04, false);
  }
  const dims = measure(T, scene, { x0: -4.6, x1: 4.6, y0: 5.9 - OH / 2, y1: 5.9 + OH / 2, z: 1, size: .11 });

  /* power run: in from the street, across the footing, up the post */
  const wires = [[[30, .05, 1.5], [4.85, .05, 1.5]], [[4.85, .17, 1.5], [3.2, .17, 1.5]], [[3.2, .17, 1.5], [3.2, .17, .44]], [[3.2, .17, .44], [3.2, 3.3, .44]]].map(([a, b]) => {
    const A = new T.Vector3(...a), V = new T.Vector3(...b).sub(A), L = V.length(), geo = new T.BoxGeometry(L, .11, .11); geo.translate(L / 2, 0, 0);
    const m = new T.Mesh(geo, M.wire); m.position.copy(A); m.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), V.normalize()); scene.add(m); return { m, L };
  });
  const wireLen = wires.reduce((a, w) => a + w.L, 0);

  /* light */
  const sky = new T.Mesh(new T.SphereGeometry(150, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { n: { value: 0 } }, vertexShader: 'varying float h; varying vec3 d; void main(){ d=position/150.; h=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float n; varying float h; varying vec3 d; float r(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float s(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(r(i),r(i+vec2(1.,0.)),f.x),mix(r(i+vec2(0.,1.)),r(i+vec2(1.,1.)),f.x),f.y); } void main(){ float k=pow(clamp(h*2.1+.02,0.,1.),.6); vec3 day=mix(vec3(.74,.80,.83),vec3(.17,.36,.60),k), night=mix(vec3(.030,.034,.045),vec3(.004,.005,.010),k); vec2 q=d.xz/(d.y+.22)*vec2(1.6,2.6); float c=s(q)*.5+s(q*2.1+3.)*.27+s(q*4.3+7.)*.15+s(q*8.7)*.08; c=smoothstep(.5,.82,c)*smoothstep(.02,.2,h); day=mix(day,vec3(.90,.92,.93),c*.75); gl_FragColor=vec4(mix(day,night+c*.012,n),1.);
      #include <colorspace_fragment>
    }` })); sky.renderOrder = 1; /* last, so only the sky you can see is drawn */ scene.add(sky);
  scene.fog = new T.Fog(0xdfe5e6, 45, 150); const fogDay = new T.Color(0xdfe6e8), fogNight = new T.Color(0x14161b);
  const hemi = new T.HemisphereLight(0xeaf1f5, 0x6d6a50, 1.7), key = new T.DirectionalLight(0xfff3df, 3.2); key.position.set(-11, 17, 12); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -21, right: 22, top: 20, bottom: -17, near: 1, far: 70 }); key.shadow.normalBias = .05; key.shadow.bias = -.0004;
  const glow = new T.PointLight(0xffd2b4, 0, 60, 1.5); glow.position.set(0, 5.4, 6); scene.add(hemi, key, glow);

  reflections(T, renderer, scene, { low: [.85, .9, .92], high: [.25, .42, .68], under: [.30, .36, .20], below: [.10, .13, .06], sun: [5, 4.6, 4] });

  function pose(S) {
    for (const p of plan) p.m.scale.x = Math.max(.0001, clamp((S.draw - p.o) / p.len));
    M.ink.opacity = .5 * S.lines; M.inkB.opacity = S.lines * (1 - S.pick * .45); fill.material.opacity = S.pick * S.lines * .45; fill.visible = fill.material.opacity > .01; M.hot.opacity = S.lines;
    for (const p of plan) p.m.visible = S.lines > .01 && p.m.scale.x > .001;

    const su = clamp(S.dig / .22); sod.visible = su < .02; front.position.y = -4.4 * S.cut; pile.visible = S.dig > .05 && S.tidy < .99; pile.scale.setScalar(Math.max(.01, Math.cbrt(clamp(S.dig * 1.05)) * .86 * (1 - S.tidy)));
    for (const c of chunks) { const u = clamp((S.dig - .1 - c.o * .62) / .28), e = u * u; c.m.visible = u < 1 && S.cut > .01 || u > 0 && u < 1; c.m.position.set(c.c.x + c.dx * e, c.c.y + c.dy * (u * .35 + e * .65), c.c.z + c.dz * e); c.m.rotation.set(c.r * e * .4, c.q * e * .3, c.r * e * .3); c.m.scale.setScalar(1 - e * e * .9); }
    /* loads: each has a way from where it was dropped off to where it belongs */
    const up = part(S.rebar, 0, .3), over = part(S.rebar, .2, .7), down = part(S.rebar, .7, 1); cage.visible = S.mats > .01; cage.scale.setScalar(Math.max(.01, S.mats)); cage.position.set(lerp(-9.5, 0, over), lerp(lerp(2.4, 4.2, up), 0, down), lerp(-6.2, 0, over));
    posts.forEach((p, i) => { const v = S['p' + i], st = part(v, 0, .38), go = part(v, .3, .72), dn = part(v, .72, 1); p.visible = S.mats > .01; p.scale.setScalar(Math.max(.01, S.mats)); p.position.set(lerp(-4.6, p.userData.x, go), lerp(lerp(.3, .6, st), D + .05, dn), lerp(-6.6 - i * .75, .1, go)); p.rotation.z = -(1 - st) * Math.PI / 2; });
    const second = S.trip > 1.5, lift = part(S.hang, 0, .28), swingIn = part(S.hang, .2, .74), set = part(S.hang, .74, 1), wob = S.swing; board.visible = second && S.haul < .995;
    board.position.set(lerp(8.6 + S.haul * 36, HOME.x, swingIn), lerp(lerp(4.08, 7.6, lift), HOME.y, set), lerp(lerp(4.1, 2.4, swingIn), HOME.z, set)); board.rotation.set(wob * .03, wob * .1, wob * .035);
    if (S.was) { // the old board goes the other way: off the steel, across, and down onto the flatbed
      const u = 1 - S.take, l2 = part(u, 0, .28), s2 = part(u, .2, .74), e2 = part(u, .74, 1); old.visible = !second && S.gone < .995;
      old.position.set(lerp(8.6 + S.gone * 36, 0, s2), lerp(lerp(3.5, 7.4, l2), 5.9, e2), lerp(lerp(4.1, 2.4, s2), .72, e2)); old.rotation.set(wob * .03, wob * .1, wob * .035);
      const r1 = part(S.rails, 0, .55), r2 = part(S.rails, .45, 1); rails.visible = S.stock > .01; rails.scale.setScalar(Math.max(.01, S.stock)); rails.position.set(lerp(-2.6, 0, r1), lerp(.16, 5.9, r1), lerp(lerp(4.3, 2.2, r1), .46, r2)); rails.rotation.x = -Math.PI / 2 * (1 - part(S.rails, 0, .4));
    }
    dims(S.dims);

    /* what the boom tip and the hook are doing for each load; `job` slides from one to the next */
    const top = i => tmp2.set(0, 10.1, 0).applyEuler(posts[i].rotation).add(posts[i].position).clone();
    const over_ = (v, line) => ({ tip: v.clone().add(new T.Vector3(0, line, 0)), hook: v.clone() });
    const jobs = [() => ({ tip: new T.Vector3(S.drillX, 9.4, .3), hook: new T.Vector3(S.drillX, 9, .3) }), () => over_(cage.position.clone().add(new T.Vector3(0, 1.9, .3)), 5.4), ...[0, 1, 2].map(i => () => over_(top(i).add(new T.Vector3(0, .5, 0)), 2)), () => over_(new T.Vector3(7, 6.8, 1), 2), () => over_(new T.Vector3(board.position.x - wob * .2, board.position.y + 6.1 + S.release * 1.6, board.position.z), 2),
      ...[0, 1, 2, 3].map(i => () => i % 2 ? over_((i < 2 ? old : rails).position.clone().add(new T.Vector3(0, i < 2 ? 4.6 : 3.6, 0)), 2) : over_(new T.Vector3(7, 8.6, 1), 2)), () => over_(new T.Vector3(7, 6.8, 1), 2)]; // 7 wait, 8 old board, 9 wait, 10 mounting steel, 11 wait
    const ji = Math.min(jobs.length - 1, Math.floor(S.job)), jf = S.job - ji, J = jobs[ji](); if (jf > .001) { const K = jobs[Math.min(jobs.length - 1, ji + 1)](); J.tip.lerp(K.tip, jf); J.hook.lerp(K.hook, jf); }
    truck.visible = S.away < .995; truck.position.set(8.5 + S.away * 34, 0, -4.4); for (const w of wheels) w.rotation.z = -S.away * 34 / .6; for (const l of legs) l.position.y = -.42 * S.legs + .35 * (1 - S.legs);
    const root = new T.Vector3(truck.position.x + .35, PIV, -4.4), v = J.tip.clone().sub(root); let yaw = Math.atan2(-v.z, v.x); if (yaw > 0) yaw -= Math.PI * 2;
    const reach = part(S.boom, 0, .45), turn = part(S.boom, .15, 1), len = lerp(8.3, v.length(), turn), lean = lerp(lerp(.05, .75, reach), Math.asin(v.y / v.length()), turn); yaw *= turn;
    turret.rotation.y = yaw; boom.rotation.z = lean; b2.position.x = (6.5 + len) / 2; b3.position.x = len;
    { const a = Math.cos(lean), b = Math.sin(lean), x = 2.6, dx = x * a - .2, dy = x * b + .75; ram.position.set(0, 0, 0); tmp.set(-.2, -.75, 0); ram.position.set(tmp.x * a + tmp.y * b, -tmp.x * b + tmp.y * a, 0); tmp.set(x, -.2, 0).sub(ram.position); ram.scale.y = tmp.length(); ram.rotation.z = Math.atan2(tmp.y, tmp.x) - Math.PI / 2; }
    const dir = new T.Vector3(Math.cos(yaw) * Math.cos(lean), Math.sin(lean), -Math.sin(yaw) * Math.cos(lean)), tip = root.clone().addScaledVector(dir, len);
    auger.visible = truck.visible; const out = part(S.auger, 0, 1), under = new T.Vector3(-dir.x * dir.y, 1 - dir.y * dir.y, -dir.z * dir.y).normalize();
    auger.position.copy(root).addScaledVector(dir, 6.1).addScaledVector(under, -.62).lerp(tip.clone().add(new T.Vector3(0, -.3, 0)), out);
    auger.quaternion.setFromUnitVectors(Y, dir.clone().negate().lerp(Y, out).normalize()); const drop = lerp(4.4, auger.position.y - S.bit, out); drill.position.y = -drop; bar.scale.y = Math.max(.1, drop - 2.9); drill.rotation.y = S.bit * 9 * out + S.dig * 40;
    const work = S.boom > .98 && S.auger < .5; winch.visible = hook.visible = truck.visible; const hk = work ? J.hook : tip.clone().add(new T.Vector3(0, -.9, 0)); if (S.boom > .98 && !work) hk.set(tip.x + .3, tip.y - .9, tip.z); hook.position.copy(hk); span(winch, tip, hk.clone().add(new T.Vector3(0, .2, 0)));
    const holds = (a, b) => work && S.job > a && S.job < b, eye = hook.position.clone().add(new T.Vector3(0, -.45, 0));
    const ends = holds(.97, 1.03) ? [-3.2, 3.2].map(x => cage.position.clone().add(new T.Vector3(x, -.5, .3))) : S.job > 5.97 && S.job < 6.03 && S.release < .02 ? [-3.4, 3.4].map(x => new T.Vector3(x, 2.9, 0).applyEuler(board.rotation).add(board.position)) : holds(7.97, 8.03) ? [-3.2, 3.2].map(x => new T.Vector3(x, OH / 2 + .15, 0).applyEuler(old.rotation).add(old.position)) : holds(9.97, 10.03) ? [-3.4, 3.4].map(x => new T.Vector3(x, 1.6, 0).applyEuler(rails.rotation).add(rails.position)) : null;
    sling.forEach((m, i) => { m.visible = !!ends && truck.visible; if (ends) span(m, eye, ends[i]); });

    /* the concrete truck, its chute, and the flatbed */
    mixer.visible = S.mix < .995; const back = -5.35 - S.mix * 36; mixer.position.set(back, 0, -.25); for (const w of mixWheels) w.rotation.z = -S.mix * 60; drum.rotation.y = S.spin * 6.283;
    const mouth = new T.Vector3(back - .3, 2.22, -.25), lip_ = new T.Vector3(back + .75, 1.35, 1.0).lerp(new T.Vector3(S.pourX, .86, 1.25), part(S.chute, 0, 1)), run = S.stream > .01 && S.streamEnd < .4;
    chute.visible = mixer.visible; chute.position.copy(mouth); chute.lookAt(lip_); chute.scale.z = mouth.distanceTo(lip_); slurry.visible = run;
    flatbed.visible = Math.min(S.haul, 1 - S.gone) < .995 && S.haul < .995 && S.gone < .995; flatbed.position.set(3.6 + (S.haul + S.gone) * 36, 0, 4.4); for (const w of flatWheels) w.rotation.z = -(S.haul + S.gone) * 60;
    /* the crew: one signals the trucks, one works the chute, one watches */
    for (const c of crew) { c.g3.visible = S.mats > .01; const t = (S.away + S.mix + S.haul + S.hang) * 26, L = c.arms[0], K = c.arms[1];
      if (c.pose === 1) { const u = (1 - S.release) * part(1 - S.away, 0, .2); for (const [q, m] of [[L, -1], [K, 1]]) { q.a.rotation.set(-2.5 * u, 0, .25 * m * u); q.f.rotation.x = (-.5 + Math.sin(t) * .45) * u; } }
      else if (c.pose === 0) { const h = part(S.chute, 0, 1); for (const q of [L, K]) { q.a.rotation.x = -.95 * h - .1; q.f.rotation.x = -.45 * h; } }
      else { L.a.rotation.set(.35, 0, -.55); L.f.rotation.set(-.9, 0, 1.3); K.a.rotation.set(.35, 0, .55); K.f.rotation.set(-.9, 0, -1.3); } }
    wet.color.copy(wetC).lerp(dryC, S.dry);
    pourGeo.visible = S.pour > .001; pourGeo.scale.y = Math.max(.001, S.pour);
    stream.visible = S.stream > .01 && S.streamEnd < .99; const low = D + S.pour * 2.4, topY = lerp(lip_.y - .12, low, S.streamEnd); stream.position.set(lip_.x + .08, topY, lip_.z); stream.scale.y = Math.max(.01, (topY - low) * S.stream);
    const hp = part(S.pour, 0, .12) * (1 - part(S.pour, .8, 1)); heap.visible = hp > .01; heap.position.set(lip_.x + .08, low, 1.15); heap.scale.set(1.5 * hp + .01, .3 * hp + .01, .95 * hp + .01);
    let left = S.wire * wireLen; for (const w of wires) { const k = clamp(left / w.L); w.m.visible = k > 0; w.m.scale.x = Math.max(.001, k); left -= w.L; }
    screenMat.uniforms.on.value = S.on; screenMat.uniforms.soft.value = S.push;
    hemi.intensity = lerp(1.7, .2, S.night); key.intensity = lerp(3, .22, S.night); glow.intensity = S.on * 150 * S.night; scene.environmentIntensity = lerp(.75, .06, S.night); sky.material.uniforms.n.value = S.night; scene.fog.color.copy(fogDay).lerp(fogNight, S.night);

  }
  const warm = { draw: 1, dig: .5, mats: 1, rebar: .9, p0: .9, p1: .9, p2: .9, pour: .5, stream: 1, mix: 0, chute: 1, haul: 0, away: 0, boom: 1, auger: 0, job: 5.9, hang: .1, wire: .5, on: .5 };
  return loop(canvas, state, { renderer, scene, camera }, { pose, view: VIEW, home: { y: HOME.y, z: HOME.z + .3, w: SW, h: SH }, warm: state.was ? [{ dims: 1, haul: 0, away: 0, boom: 1, job: 8, take: .3, stock: 1, rails: .4 }, { trip: 2, haul: 0, away: 0, boom: 1, job: 6, hang: .3, on: .5 }] : warm });
}

/* The storyboards. Each job starts at time 0 with a look around while its title is on screen.
   steps is where each headline comes in, stops is where each scroll comes to rest. */
const LEAD = .9, later = list => list.map(t => +(t + LEAD).toFixed(3));
const board = (gsap, S, from, to, tl) => { const m = gsap.timeline({ paused: true }); m.fromTo(S, { ...from }, { ...to, duration: LEAD, ease: 'power2.inOut' }, 0); m.add(tl.paused(false), LEAD); return m; };

const PUSH = 12.5; // when the camera dives into the screen
export const newConstruction = {
  start: startState, photo: 'assets/img/site/flag.jpg',
  steps: later([-.3, 1.45, 3.75, 6.2, 8.15, 10.7]), stops: later([1.28, 3.6, 6, 7.9, 10.5, 14.1]), push: PUSH + LEAD, covered: 13.35 + LEAD, // from then on a photo hides the scene
  board: (gsap, S, el) => board(gsap, S, { px: -13, py: 5.4, pz: 33, tx: 5, ty: 3.4, tz: -8, mx: 1, w: 25 }, { px: 0, py: 37, pz: -.2, tx: 0, ty: 0, tz: -1.2, mx: 0, w: 19 }, storyboard(gsap, S, el.stage, el.stamp, el.real, el.sheets)),
};

const cameraFor = (gsap, S, tl) => ({
  cam: (o, at, dur, ease = 'power2.inOut') => tl.to(S, { ...o, duration: dur, ease }, at), to: (o, at, duration, ease = 'none') => tl.to(S, { ...o, duration, ease }, at),
  hit: at => tl.fromTo(S, { shake: 1 }, { shake: 0, duration: .22, ease: 'power2.out', immediateRender: false }, at), sway: (at, dur) => tl.to(S, { keyframes: { swing: [0, .35, -.8, .6, -.3, .1, 0] }, duration: dur }, at),
});

export const outdoorSwap = {
  start: () => ({ ...startState(), lines: 0, mats: 1, rebar: 1, p0: 1, p1: 1, p2: 1, pour: 1, dry: 1, dig: 1, tidy: 1, job: 7, was: 1, trip: 1 }), photo: 'newField',
  steps: later([-.3, 1.4, 5.2, 7, 9.6]), stops: later([1.25, 5.05, 6.85, 9.4, 10.85]),
  board(gsap, S, { stage }) {
    const tl = gsap.timeline({ paused: true }), { cam, to, hit, sway } = cameraFor(gsap, S, tl);
    // 1 measure what is there
    to({ dims: 1 }, .25, .8);
    // 2 the truck and an empty flatbed come in; the old board comes off the steel and leaves
    to({ dims: 0 }, 1.3, .2); cam({ px: -5, py: 3.6, pz: 35, tx: 4.6, ty: 6, tz: 0, mx: 5.6, w: 21.5 }, 1.3, .7);
    to({ away: 0 }, 1.35, .75, 'power2.out'); to({ legs: 1 }, 2.08, .14, 'power2.in'); hit(2.22); to({ haul: 0 }, 1.75, .8, 'power2.out'); to({ boom: 1 }, 2.12, .5, 'power1.inOut'); to({ job: 8 }, 2.62, .36, 'power1.inOut');
    to({ take: 1 }, 3.05, 1.2); sway(3.07, 1.17); hit(4.24); to({ job: 9 }, 4.3, .34, 'power1.inOut'); to({ gone: 1 }, 4.4, .65, 'power2.in');
    // 3 new mounting steel goes on the posts
    to({ stock: 1 }, 5.08, .14, 'back.out(1.4)'); cam({ px: -4, py: 3.6, pz: 30, tx: 2.6, ty: 5.6, tz: 0, mx: 1.4, w: 16 }, 5.05, .6); to({ job: 10 }, 5.2, .36, 'power1.inOut'); to({ rails: 1 }, 5.6, .85); hit(6.45); to({ job: 11 }, 6.5, .32, 'power1.inOut');
    // 4 the flatbed is back with the new board
    tl.set(S, { trip: 2, haul: 1, gone: 0, take: 0, job: 5 }, 6.86); cam({ px: -5, py: 3.4, pz: 34, tx: 4.6, ty: 6.3, tz: 0, mx: 5.6, w: 21.5 }, 6.87, .6);
    to({ haul: 0 }, 6.95, .75, 'power2.out'); to({ job: 6 }, 7.4, .42, 'power1.inOut'); to({ hang: 1 }, 7.87, 1.2); sway(7.89, 1.17); cam({ mx: 2.8, w: 16.5 }, 8.05, .8); to({ gone: 1 }, 8.4, .75, 'power2.in'); hit(9.06); to({ release: 1 }, 9.12, .15, 'power1.inOut');
    // 5 the truck leaves, it gets dark, and the board comes on
    to({ boom: 0, legs: 0 }, 9.42, .45, 'power1.inOut'); to({ away: 1 }, 9.85, .7, 'power2.in'); cam({ px: 3.4, py: 2.8, pz: 26, tx: 0, ty: 5.2, tz: 0, mx: 0, w: 12.5 }, 9.46, .95);
    to({ night: 1 }, 9.75, .6); tl.fromTo(stage, { '--night': 0 }, { '--night': 1, duration: .6 }, 9.75); to({ on: 1 }, 10.4, .45);
    return board(gsap, S, { px: -12, py: 4, pz: 36, tx: 2.6, ty: 5.6, tz: -2, mx: 0, w: 17 }, { px: 3, py: 3.8, pz: 24.5, tx: .3, ty: 6.1, tz: 0, mx: .4, w: 13.4 }, tl);
  },
};

export function storyboard(gsap, S, stage, stamp, real, sheets = []) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const cam = (o, at, dur, ease = 'power2.inOut') => tl.to(S, { ...o, duration: dur, ease }, at);
  const to = (o, at, duration, ease = 'none') => tl.to(S, { ...o, duration, ease }, at);
  const hit = at => tl.fromTo(S, { shake: 1 }, { shake: 0, duration: .22, ease: 'power2.out', immediateRender: false }, at);
  // 1 the plan is drawn on the grass; the engineering drawings and the permit come in on paper, and the permit is stamped
  to({ draw: 1 }, .02, .5); to({ pick: 1 }, .46, .1);
  sheets.forEach((el, i) => { const t = [.42, .66][i]; tl.fromTo(el, { autoAlpha: 0, yPercent: -40, scale: 1.25, rotation: [-9, 13][i] }, { autoAlpha: 1, yPercent: 0, scale: 1, rotation: [-2.2, 3.4][i], duration: .16, ease: 'power3.out' }, t)
    .fromTo(el, { '--d': 1 }, { '--d': 0, duration: [.42, .24][i] }, t + .08).to(el, { autoAlpha: 0, yPercent: -70, rotation: [-12, 14][i], duration: .16, ease: 'power2.in' }, 1.31 + i * .03); });
  tl.fromTo(stamp, { autoAlpha: 0, scale: 3.4, rotation: -22 }, { autoAlpha: 1, scale: 1, rotation: -9, duration: .13, ease: 'power4.in' }, .95);
  hit(1.08);
  tl.to(stamp, { autoAlpha: 0, yPercent: -160, duration: .14, ease: 'power2.in' }, 1.32);
  // 2 the truck backs in, plants its outriggers, swings the boom over and drills
  cam({ px: 8, py: 7, pz: 30, tx: 6.4, ty: 2.6, tz: -1.5, mx: 7.6, w: 21 }, 1.25, .55);
  to({ lines: 0 }, 1.45, .15); to({ mats: 1 }, 1.5, .1); to({ cut: 1 }, 1.5, .4, 'power2.inOut'); to({ away: 0 }, 1.45, .75, 'power2.out'); to({ legs: 1 }, 2.18, .14, 'power2.in'); hit(2.32);
  to({ boom: 1 }, 2.22, .5, 'power1.inOut'); to({ auger: 1 }, 2.5, .24, 'power1.inOut'); cam({ px: 6.5, py: 6.4, pz: 26.5, tx: 4.4, ty: 2.9, tz: 0, mx: 2.6, w: 17.5 }, 2.5, 1);
  [-3.2, 0, 3.2].forEach((x, i) => { const t = 2.72 + i * .27; if (i) to({ drillX: x }, t - .07, .09, 'power1.inOut'); to({ bit: -2.1 }, t, .12, 'power1.in'); to({ bit: i < 2 ? 1 : 3.4 }, t + .13, .08, 'power1.out'); });
  to({ dig: 1 }, 2.76, .8);
  // 3 rebar and posts come off the grass and go in on the hook
  to({ auger: 0 }, 3.62, .2, 'power1.inOut'); to({ job: 1 }, 3.62, .28, 'power1.inOut'); cam({ px: -5, py: 6.4, pz: 29, tx: 3.2, ty: 4.7, tz: -.8, mx: 2.2, w: 17 }, 3.62, .6);
  to({ rebar: 1 }, 3.92, .5, 'power1.inOut'); hit(4.42);
  ['p0', 'p1', 'p2'].forEach((p, i) => { const t = 4.42 + i * .52; to({ job: 2 + i }, t, .12, 'power1.inOut'); to({ [p]: 1 }, t + .12, .39); hit(t + .5); });
  // 4 the concrete truck backs in, swings its chute out and pours
  cam({ px: -6.5, py: 5.6, pz: 22.5, tx: -2.6, ty: 1.9, tz: 0, mx: -5.4, w: 21.5 }, 6, .5); cam({ px: -4.6, py: 5, pz: 18.5, tx: -1.5, ty: 1.3, tz: .2, mx: -2.6, w: 13.5 }, 6.6, .7);
  to({ job: 5 }, 6, .4, 'power1.inOut'); to({ mix: 0 }, 6, .75, 'power2.out'); to({ spin: 4.2 }, 6, 2.4); to({ chute: 1 }, 6.68, .2, 'power1.inOut');
  to({ stream: 1 }, 6.9, .07, 'power2.in'); to({ pour: 1 }, 6.96, .78); to({ pourX: -1.2 }, 6.98, .4, 'sine.inOut'); to({ pourX: -3.2 }, 7.38, .36, 'sine.inOut'); to({ streamEnd: 1 }, 7.74, .1, 'power2.in');
  // 5 the ground closes up, a flatbed brings the board, and DHA's truck lifts it onto the steel
  cam({ px: -5, py: 3.4, pz: 34, tx: 4.6, ty: 6.3, tz: 0, mx: 5.6, w: 21.5 }, 7.9, .75); to({ chute: 0 }, 7.9, .12); to({ mix: 1 }, 7.98, .62, 'power2.in'); to({ dry: 1 }, 7.9, .5); to({ tidy: 1 }, 7.95, .3, 'power1.in'); to({ cut: 0 }, 7.92, .36, 'power2.inOut');
  to({ haul: 0 }, 8.15, .75, 'power2.out'); to({ job: 6 }, 8.55, .42, 'power1.inOut');
  to({ hang: 1 }, 9.02, 1.2); tl.to(S, { keyframes: { swing: [0, .35, -.8, .6, -.3, .1, 0] }, duration: 1.17 }, 9.04); cam({ mx: 2.8, w: 16.5 }, 9.2, .8); to({ gone: 1 }, 9.55, .75, 'power2.in'); hit(10.21); to({ release: 1 }, 10.27, .15, 'power1.inOut');
  // 6 DHA's truck leaves, it gets dark, and the board comes on
  to({ boom: 0, legs: 0 }, 10.5, .45, 'power1.inOut'); to({ away: 1 }, 10.95, .7, 'power2.in'); cam({ px: 2.5, py: 2.6, pz: 27.5, tx: 0, ty: 4.7, tz: 0, mx: 0, w: 12.5 }, 10.55, .9);
  to({ night: 1 }, 10.85, .6); tl.fromTo(stage, { '--night': 0 }, { '--night': 1, duration: .6 }, 10.85); to({ wire: 1 }, 11.1, .4, 'power1.in'); to({ on: 1 }, 11.5, .45);
  // into the screen, and out of a photo of a real one
  to({ push: 1 }, PUSH, .75, 'power3.in'); to({ fit: 0 }, PUSH, .75, 'power2.in');
  tl.fromTo(real, { autoAlpha: 0 }, { autoAlpha: 1, duration: .16 }, PUSH + .62)
    .fromTo(real.querySelector('img'), { scale: 3.1 }, { scale: 1, duration: .95, ease: 'power3.out' }, PUSH + .64);
  return tl;
}
