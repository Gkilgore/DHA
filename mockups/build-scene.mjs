// The 3D job site. GSAP animates the plain numbers in `state`; apply() turns them into the scene.
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const THREE_HASH = 'sha384-IDC7sAMAIMB/TZ6dgKKPPAKZ2bXXXP8+FBMBC8cU319eBhKITx+PaalhfDkDNH28';

export const startState = () => ({
  px: 0, py: 37, pz: -.2, tx: 0, ty: 0, tz: -1.2, // camera position and target
  fit: 1, push: 0, shake: 0, night: 0,
  draw: 0, pick: 0, lines: 1, dig: 0, rebar: 0, p0: 0, p1: 0, p2: 0,
  stream: 0, streamEnd: 0, pourX: 0, pour: 0, hang: 0, swing: 0, release: 0, wire: 0, on: 0, mx: 0, my: 0,
});

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

export async function createScene(canvas, state, { photo, logo, concrete, calm }) {
  const src = await (await fetch(THREE_URL, { integrity: THREE_HASH })).text();
  await calm;
  const T = await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));

  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // redrawn only when something other than the camera moves
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(35, 1, .1, 200);
  const load = u => new T.TextureLoader().loadAsync(u);
  const [concTex, photoTex, logoTex] = await Promise.all([load(concrete), load(photo), load(logo)]);
  for (const t of [concTex, photoTex, logoTex]) t.colorSpace = T.SRGBColorSpace;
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

  const std = o => 'metalness' in o ? new T.MeshStandardMaterial(o) : new T.MeshLambertMaterial(o);
  const M = {
    soil: std({ map: soilTex }), top: std({ map: concTex, color: 0xcfccc2 }), conc: std({ map: concTex, color: 0xf0eee8 }),
    steel: std({ color: 0x4d545a, roughness: .38, metalness: .4 }), rebar: std({ color: 0x9a5534 }),
    frame: std({ color: 0x1b1c1e }), cable: std({ color: 0x222222 }),
    ink: new T.MeshBasicMaterial({ color: 0x1b1a17, transparent: true }), inkB: new T.MeshBasicMaterial({ color: 0x1b1a17, transparent: true }),
    edge: new T.LineBasicMaterial({ color: 0x0c0d0e, transparent: true, opacity: .75 }), lip: new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5 }),
    hot: new T.MeshBasicMaterial({ color: 0xf97233, transparent: true }), wire: new T.MeshBasicMaterial({ color: 0xff8a4c }),
  };

  // Box from corner to corner, textured by real-world position so neighbours line up
  function block(x0, x1, y0, y1, z0, z1, mat, scale = 8, vScale = 4) {
    const geo = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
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
  const X = 13, P = 4.8, D = -2.4, F = 2.2, B = -1.6, BK = -9;
  for (const [a, b, z0, z1] of [[-X, -P, BK, F], [P, X, BK, F], [-P, P, BK, B]]) scene.add(block(a, b, -4, -.22, z0, z1, M.soil), block(a, b, -.22, 0, z0, z1, M.top, 9));
  scene.add(block(-P, P, -4, D, B, F, M.soil));
  const sod = block(-P, P, -.22, 0, B, F, M.top, 9); scene.add(sod);
  const chunks = [], nx = 8, ny = 2, nz = 3;
  for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const w = 2 * P / nx, h = (-.22 - D) / ny, d = (F - B) / nz, x = -P + i * w, y = -.22 - j * h, z = F - k * d;
    const m = block(x, x + w, y - h, y, z - d, z, M.soil), c = new T.Vector3(x + w / 2, y - h / 2, z - d / 2);
    m.geometry.translate(-c.x, -c.y, -c.z); m.position.copy(c); scene.add(m);
    chunks.push({ m, c, o: (j * nz * nx + k * nx + (j % 2 ? nx - i : i)) / (nx * ny * nz), dx: (rnd() - .5) * 7 + c.x * .8, dy: 9 + rnd() * 6, dz: 3 + rnd() * 6, r: (rnd() - .5) * 9, q: (rnd() - .5) * 9 });
  }

  /* site plan: every line draws itself */
  const plan = []; const line = (x0, z0, x1, z1, w, mat, o, len = .3) => {
    const L = Math.hypot(x1 - x0, z1 - z0), geo = new T.PlaneGeometry(L, w); geo.rotateX(-Math.PI / 2); geo.translate(L / 2, 0, 0);
    const m = new T.Mesh(geo, mat); m.position.set(x0, mat === M.hot ? .05 : .03, z0); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); scene.add(m); plan.push({ m, o, len, hot: mat === M.hot }); };
  for (let i = 0; i <= 12; i++) line(-12 + i * 2, -8.4, -12 + i * 2, 1.7, .025, M.ink, i * .02);
  for (let i = 0; i <= 5; i++) line(-12.4, -8 + i * 1.9, 12.4, -8 + i * 1.9, .025, M.ink, .1 + i * .03);
  const rect = (cx, cz, w, d, t, mat, o) => { const a = cx - w / 2, b = cx + w / 2, c = cz - d / 2, e = cz + d / 2; line(a, c, b, c, t, mat, o, .12); line(b, c, b, e, t, mat, o + .08, .08); line(b, e, a, e, t, mat, o + .14, .12); line(a, e, a, c, t, mat, o + .22, .08); };
  for (const [x, z, o] of [[-7.4, -6, .28], [7.2, -5, .36]]) { rect(x, z, 7, 2.2, .13, M.inkB, o); line(x - 3.5, z - 1.1, x + 3.5, z + 1.1, .13, M.inkB, o + .3, .07); line(x + 3.5, z - 1.1, x - 3.5, z + 1.1, .13, M.inkB, o + .35, .07); }
  const fill = new T.Mesh(new T.PlaneGeometry(2 * P - .3, F - B - .3), new T.MeshBasicMaterial({ color: 0xf97233, transparent: true, opacity: 0 })); fill.rotation.x = -Math.PI / 2; fill.position.set(0, .04, .3); scene.add(fill);
  rect(0, .3, 2 * P - .3, F - B - .3, .2, M.hot, .69);

  /* steel */
  const cage = new T.Group(); scene.add(cage);
  const rods = [], one = new T.Vector3(1, 1, 1);
  const rod = (x0, y0, z0, x1, y1, z1) => { const a = new T.Vector3(x0, y0, z0), b = new T.Vector3(x1, y1, z1), L = a.distanceTo(b); rods.push(new T.Matrix4().compose(a.clone().lerp(b, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()), one.clone().setY(L))); };
  for (const y of [D + .25, -.55]) { for (let i = 0; i < 6; i++) rod(-4.5, y, -1.3 + i * .64, 4.5, y, -1.3 + i * .64); for (let i = 0; i < 15; i++) rod(-4.48 + i * .64, y, -1.35, -4.48 + i * .64, y, 1.95); }
  for (let i = 0; i < 8; i++) for (const z of [-1.3, 1.9]) rod(-4.48 + i * 1.28, D + .2, z, -4.48 + i * 1.28, -.5, z);
  const bars = new T.InstancedMesh(new T.CylinderGeometry(.035, .035, 1, 8), M.rebar, rods.length); rods.forEach((r, i) => bars.setMatrixAt(i, r)); bars.castShadow = true; cage.add(bars);
  const posts = [-3.2, 0, 3.2].map(x => {
    const p = new T.Group(), H = 10.3, b = (w, d, z) => { const m = new T.Mesh(new T.BoxGeometry(w, H, d), M.steel); m.position.set(0, H / 2, z); m.castShadow = m.receiveShadow = true; p.add(outline(m)); };
    b(.66, .08, .24); b(.66, .08, -.24); b(.08, .44, 0); p.position.set(x, D + .05, .1); scene.add(p); return p;
  });

  /* concrete */
  const pourGeo = block(-P + .02, P - .02, 0, 2.52, B + .02, F - .01, M.conc, 6, 6); pourGeo.position.y = D; scene.add(outline(pourGeo, M.lip));
  const sg = new T.CylinderGeometry(.2, .3, 1, 24); sg.translate(0, -.5, 0); const stream = new T.Mesh(sg, M.conc); stream.castShadow = true; scene.add(stream);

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
  const ia = photoTex.image.width / photoTex.image.height, sa = SW / SH;
  const screenMat = new T.ShaderMaterial({
    uniforms: { map: { value: photoTex }, on: { value: 0 }, soft: { value: 0 }, crop: { value: ia < sa ? new T.Vector2(1, ia / sa) : new T.Vector2(sa / ia, 1) } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D map; uniform float on, soft; uniform vec2 crop; varying vec2 v;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      vec2 c2(vec2 u){ return (u-.5)*crop+.5; }
      void main(){
        vec2 n=vec2(288.,162.), c=floor(v*n), f=fract(v*n)-.5;
        float px=fwidth(v.x*n.x), show=1.-smoothstep(.25,.65,px);
        vec3 led=texture2DGradEXT(map,c2((c+.5)/n),dFdx(v)*crop,dFdy(v)*crop).rgb, real=texture2D(map,c2(v)).rgb;
        float dot_=mix(1.,smoothstep(.52,.30,length(f)),show*(1.-soft*.8));
        vec3 lit=mix(led,real,soft)*dot_*1.18;
        float r=h(floor(c/vec2(18.,18.)))*.6+h(c)*.15;
        float k=smoothstep(r,r+.2,on);
        gl_FragColor=vec4(mix(vec3(.012)+.02*dot_*show,lit,k),1.);
        #include <colorspace_fragment>
      }`,
  });
  const screen = new T.Mesh(new T.PlaneGeometry(SW, SH), screenMat); screen.position.z = .3; board.add(screen);
  const cables = new T.Group(); board.add(cables); for (const x of [-3.6, 3.6]) { const m = new T.Mesh(new T.CylinderGeometry(.045, .045, 46, 6), M.cable); m.position.set(x, 2.7 + 23, 0); cables.add(m); }
  const HOME = new T.Vector3(0, 5.95, .66);

  /* power run: in from the street, across the footing, up the post */
  const wires = [[[13, .05, 1.5], [4.85, .05, 1.5]], [[4.85, .17, 1.5], [3.2, .17, 1.5]], [[3.2, .17, 1.5], [3.2, .17, .44]], [[3.2, .17, .44], [3.2, 3.3, .44]]].map(([a, b]) => {
    const A = new T.Vector3(...a), V = new T.Vector3(...b).sub(A), L = V.length(), geo = new T.BoxGeometry(L, .11, .11); geo.translate(L / 2, 0, 0);
    const m = new T.Mesh(geo, M.wire); m.position.copy(A); m.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), V.normalize()); scene.add(m); return { m, L };
  });
  const wireLen = wires.reduce((a, w) => a + w.L, 0);

  /* light */
  const floor = new T.Mesh(new T.PlaneGeometry(44, 30), new T.ShadowMaterial({ opacity: .42 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -4.01; floor.receiveShadow = true; scene.add(floor);
  const hemi = new T.HemisphereLight(0xf5f1e8, 0x6b6258, 1.5), key = new T.DirectionalLight(0xfff3df, 3.2); key.position.set(-11, 17, 12); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -19, right: 19, top: 19, bottom: -15, near: 1, far: 60 }); key.shadow.normalBias = .05; key.shadow.bias = -.0004;
  const glow = new T.PointLight(0xffc9a0, 0, 40, 1.6); glow.position.set(0, 5, 5.2); scene.add(hemi, key, glow);

  // While things move the picture is drawn at `pace`; the moment they stop, one frame is drawn at the screen's full resolution
  const full = () => Math.min(devicePixelRatio || 1, 2); // read live: it changes when a window moves to another screen
  let W = 1, H = 1, pace = 1.5, shown = 0, last = '', skip = false;
  const size = r => { if (r === shown) return; shown = r; renderer.setPixelRatio(r); renderer.setSize(W, H, false); };
  function resize() { W = canvas.clientWidth; H = canvas.clientHeight; camera.aspect = W / H; shown = 0; size(Math.min(pace, full())); }
  // called when frames come too slowly: trade a little sharpness in motion for smoothness
  function slower() { pace = Math.max(1.1, pace * .86); }
  function restore() { pace = 1.5; }

  function apply(rest = false) {
    const S = state; size(rest ? full() : Math.min(pace, full()));
    for (const p of plan) p.m.scale.x = Math.max(.0001, clamp((S.draw - p.o) / p.len));
    M.ink.opacity = .5 * S.lines; M.inkB.opacity = S.lines * (1 - S.pick * .45); fill.material.opacity = S.pick * S.lines * .45; fill.visible = fill.material.opacity > .01; M.hot.opacity = S.lines;
    for (const p of plan) p.m.visible = S.lines > .01 && p.m.scale.x > .001;

    const su = clamp(S.dig / .22); sod.position.set(0, su * su * 13, su * su * 5); sod.rotation.x = su * su * .9; sod.visible = su < 1;
    for (const c of chunks) { const u = clamp((S.dig - .1 - c.o * .62) / .28), e = u * u; c.m.visible = u < 1; c.m.position.set(c.c.x + c.dx * e, c.c.y + c.dy * (u * .35 + e * .65), c.c.z + c.dz * e); c.m.rotation.set(c.r * e * .4, c.q * e * .3, c.r * e * .3); c.m.scale.setScalar(1 - e * e * .9); }
    cage.visible = S.rebar > .001; cage.position.y = (1 - S.rebar) * 15;
    posts.forEach((p, i) => { const v = S['p' + i]; p.visible = v > .001; p.position.y = D + .05 + (1 - v) * 20; });
    pourGeo.visible = S.pour > .001; pourGeo.scale.y = Math.max(.001, S.pour);
    stream.visible = S.stream > .01 && S.streamEnd < .99; const topY = lerp(16, D, S.streamEnd), low = D + S.pour * 2.4; stream.position.set(S.pourX, topY, .9); stream.scale.y = Math.max(.01, (topY - low) * S.stream);
    board.visible = S.hang > .001; board.position.set(HOME.x, lerp(36, HOME.y, S.hang), HOME.z + (1 - clamp((S.hang - .8) / .2)) * 1.6); board.rotation.set(S.swing * .03, S.swing * .22, S.swing * .05);
    cables.position.y = S.release * 34; cables.visible = S.release < 1;
    let left = S.wire * wireLen; for (const w of wires) { const k = clamp(left / w.L); w.m.visible = k > 0; w.m.scale.x = Math.max(.001, k); left -= w.L; }
    screenMat.uniforms.on.value = S.on; screenMat.uniforms.soft.value = S.push;
    hemi.intensity = lerp(1.5, .22, S.night); key.intensity = lerp(3.2, .35, S.night); glow.intensity = S.on * 95 * S.night;

    const a = W / H, far = lerp(1, Math.max(1, 1.02 / a), S.fit), jig = S.shake * .16;
    const tx = S.tx, ty = S.ty, tz = S.tz;
    let px = tx + (S.px - tx) * far + S.mx * 1.1, py = ty + (S.py - ty) * far - S.my * .6, pz = tz + (S.pz - tz) * far;
    const tan = Math.tan(35 * Math.PI / 360), d = Math.min(SH / 2 / tan, SW / 2 / (tan * a)) * .985, sz = HOME.z + .3, k = S.push;
    px = lerp(px, 0, k); py = lerp(py, HOME.y, k); pz = lerp(pz, sz + d, k);
    camera.position.set(px + Math.sin(S.shake * 31) * jig, py + Math.cos(S.shake * 27) * jig, pz);
    camera.lookAt(lerp(tx, 0, k), lerp(ty, HOME.y, k), lerp(tz, sz, k));
    const wide = a > 1.05; camera.setViewOffset(W, H, wide ? -.14 * W * S.fit : 0, wide ? 0 : .13 * H * S.fit, W, H);
    camera.updateProjectionMatrix();
    const moved = [S.dig, S.rebar, S.p0, S.p1, S.p2, S.stream, S.streamEnd, S.pourX, S.pour, S.hang, S.swing, S.release].join();
    // shadows refresh on every second frame of movement, which halves their cost
    const stale = moved !== last, redraw = stale && (rest || !(skip = !skip)); if (redraw) { last = moved; renderer.shadowMap.needsUpdate = true; }
    renderer.render(scene, camera);
    return stale && !redraw; // true: one more frame is needed to catch the shadows up
  }
  resize();
  await renderer.compileAsync(scene, camera);
  // draw everything once up front so nothing stutters the first time it appears
  const keep = { ...state }; Object.assign(state, { draw: 1, dig: .5, rebar: .9, p0: .9, p1: .9, p2: .9, pour: .5, stream: 1, hang: .9, wire: .5, on: .5 }); apply();
  Object.assign(state, keep); apply();
  return { apply, resize, slower, restore, get pace() { return pace; }, get soft() { return shown < full(); }, dispose() { renderer.dispose(); } };
}

/* The storyboard. STEPS is where each headline comes in, STOPS is where each scroll comes to rest. */
export const STEPS = [0, 1.45, 2.5, 3.75, 4.85, 6.05, 7.55];
export const STOPS = [1.28, 2.42, 3.58, 4.64, 5.84, 9];
export function storyboard(gsap, S, stage, stamp, real) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const cam = (o, at, dur, ease = 'power2.inOut') => tl.to(S, { ...o, duration: dur, ease }, at);
  const hit = at => tl.fromTo(S, { shake: 1 }, { shake: 0, duration: .22, ease: 'power2.out', immediateRender: false }, at);
  // 1 plan and permit
  tl.to(S, { draw: 1, duration: .8 }, .02).to(S, { pick: 1, duration: .15 }, .8)
    .fromTo(stamp, { autoAlpha: 0, scale: 3.4, rotation: -22 }, { autoAlpha: 1, scale: 1, rotation: -9, duration: .13, ease: 'power4.in' }, .95);
  hit(1.08);
  tl.to(stamp, { autoAlpha: 0, yPercent: -160, duration: .14, ease: 'power2.in' }, 1.32);
  // 2 dig
  cam({ px: 10, py: 9.5, pz: 20, tx: 0, ty: -.4, tz: .3 }, 1.25, .5);
  tl.to(S, { lines: 0, duration: .12 }, 1.55).to(S, { dig: 1, duration: .85 }, 1.55);
  // 3 steel
  cam({ px: -11, py: 5.5, pz: 21, tx: 0, ty: 2.6, tz: 0 }, 2.45, .55);
  tl.to(S, { rebar: 1, duration: .32, ease: 'power3.in' }, 2.5); hit(2.82);
  ['p0', 'p1', 'p2'].forEach((p, i) => { tl.to(S, { [p]: 1, duration: .3, ease: 'power3.in' }, 2.85 + i * .17); hit(3.15 + i * .17); });
  // 4 pour
  cam({ px: -6.5, py: 4.6, pz: 15.5, tx: 0, ty: -.3, tz: .5 }, 3.6, .45);
  tl.fromTo(S, { pourX: -3.9 }, { pourX: 3.9, duration: .8 }, 3.8).to(S, { stream: 1, duration: .1, ease: 'power2.in' }, 3.8)
    .to(S, { pour: 1, duration: .7 }, 3.88).to(S, { streamEnd: 1, duration: .12, ease: 'power2.in' }, 4.5);
  // 5 hang
  cam({ px: 9.5, py: -1.2, pz: 23.5, tx: 0, ty: 4.7, tz: 0 }, 4.65, .6);
  tl.to(S, { hang: 1, duration: .8, ease: 'power2.out' }, 4.9).to(S, { keyframes: { swing: [0, 1, -.7, .4, -.18, 0] }, duration: .85 }, 4.9);
  hit(5.7); tl.to(S, { release: 1, duration: .14, ease: 'power2.in' }, 5.7);
  // 6 power
  cam({ px: 1.5, py: 3, pz: 26.5, tx: 0, ty: 4.5, tz: 0 }, 5.85, .55);
  tl.to(S, { night: 1, duration: .4 }, 5.85).fromTo(stage, { '--night': 0 }, { '--night': 1, duration: .4 }, 5.85)
    .to(S, { wire: 1, duration: .35, ease: 'power1.in' }, 6.1).to(S, { on: 1, duration: .4 }, 6.45);
  // into the screen, and out of a photo of a real one
  tl.to(S, { push: 1, duration: .75, ease: 'power3.in' }, 7.4).to(S, { fit: 0, duration: .75, ease: 'power2.in' }, 7.4)
    .fromTo(real, { autoAlpha: 0 }, { autoAlpha: 1, duration: .16 }, 8.02)
    .fromTo(real.querySelector('img'), { scale: 3.1 }, { scale: 1, duration: .95, ease: 'power3.out' }, 8.04);
  return tl;
}
