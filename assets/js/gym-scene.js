// The indoor job site: an old gym scoreboard swapped for a new one. Metres; the back wall is z = 0 and the floor is y = 0.
import { clamp, lerp, part, studio, loop, reflections, ledScreen, crewMember, measure, faces } from 'scene-kit';

const startState = () => ({
  px: -7, py: 2.9, pz: 20, tx: 1, ty: 3.9, tz: 0, mx: 0, w: 11.5, fit: 1, push: 0, shake: 0, night: 0, on: 0, dims: 0,
  cover: 0, lift: 1, raise: 0, // sheets on the floor, how far off the scissor lift is, how high its platform is
  cart: 1, gone: 0, trip: 1, // the cart rolls in from the right and out again; trip 1 takes the old board, trip 2 brings the new one
  rig: 0, grip: 0, down: 0, rails: 0, up: 0, swing: 0, // the hoists' hooks, lowering the old board, new wall mounts, raising the new board. rig: are the hoists up
});
const VIEW = 'px py pz tx ty tz mx w fit push shake night on dims'.split(' ');

async function createScene(canvas, state, { photo, logo, calm }) {
  const { T, renderer, scene, camera, load } = await studio(canvas, calm);
  const [photoTex, logoTex, oldTex] = await Promise.all([load(faces[photo]()), load(logo), load(faces.oldGym())]);
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const drawn = (w, h, fn, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 16; return t; };

  const std = o => 'metalness' in o ? new T.MeshStandardMaterial(o) : new T.MeshLambertMaterial(o);
  const paint = (color, roughness = .32, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const seam = new T.LineBasicMaterial({ color: 0x1c1d1f, transparent: true, opacity: .4 });
  const add = (to, geo, mat, x, y, z, line = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (line) m.add(new T.LineSegments(new T.EdgesGeometry(geo, 30), seam)); to.add(m); return m; };
  const bx = (to, mat, x0, x1, y0, y1, z0, z1, line) => add(to, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, line);
  const plane = (w, h, mat, x, y, z, rx = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.x = rx; m.receiveShadow = true; scene.add(m); return m; };
  const C = { grey: paint(0x9aa0a3, .35, .5), dark: paint(0x1d1f21, .55), steel: std({ color: 0xb9bec0 }), tyre: std({ color: 0x191919 }), orange: paint(0xe8792f, .4), wood: std({ color: 0xc79a62 }), pad: std({ color: 0x24457a }), red: std({ color: 0xb3261c }) };

  /* floor: maple strips with a gloss, and the lines of a side court */
  const maple = drawn(1024, 1024, g => { for (let x = 0; x < 32; x++) for (let y = -1; y < 5; y++) { const v = rnd(), o = (x * 97) % 256; g.fillStyle = `rgb(${206 + v * 26},${158 + v * 24},${98 + v * 24})`; g.fillRect(x * 32, y * 256 + o, 32, 256); g.fillStyle = 'rgba(92,56,22,.42)'; g.fillRect(x * 32, y * 256 + o, 32, 2); g.fillRect(x * 32, 0, 1.4, 1024); for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(120,76,34,${rnd() * .13})`; g.fillRect(x * 32 + rnd() * 30, y * 256 + o, 1 + rnd() * 2, 256); } } }, 15, 22);
  plane(60, 90, new T.MeshStandardMaterial({ map: maple, roughness: .34, metalness: 0 }), 0, 0, 45, -Math.PI / 2);
  const ink = new T.MeshStandardMaterial({ color: 0xf4f2ec, roughness: .4 }), blue = new T.MeshStandardMaterial({ color: 0x24457a, roughness: .38 });
  const on = (geo, mat, x, z, y = .012) => { geo.rotateX(-Math.PI / 2); const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); };
  on(new T.PlaneGeometry(56, .09), ink, 0, 3.7); on(new T.PlaneGeometry(3.7, 5.9), blue, -7.6, 6.7, .008); for (const x of [-9.45, -5.75]) on(new T.PlaneGeometry(.07, 5.9), ink, x, 6.7); on(new T.PlaneGeometry(3.7, .07), ink, -7.6, 9.6); on(new T.RingGeometry(1.76, 1.84, 48, 1, Math.PI, Math.PI), ink, -7.6, 9.6);
  on(new T.RingGeometry(1.75, 1.84, 64), ink, 4.4, 13.5); on(new T.CircleGeometry(1.75, 48), blue, 4.4, 13.5, .008); on(new T.PlaneGeometry(.08, 26), ink, 4.4, 16.7);

  /* back wall: painted block, a colour band, and steel joists under the roof */
  const block = drawn(512, 512, g => { g.fillStyle = '#efece3'; g.fillRect(0, 0, 512, 512); for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { const v = rnd(); g.fillStyle = `rgba(${v > .5 ? '255,255,250' : '120,112,94'},${rnd() * .11})`; g.fillRect(k * 128 + (r % 2) * 64, r * 64, 128, 64); g.fillStyle = 'rgba(96,90,78,.5)'; g.fillRect(k * 128 + (r % 2) * 64, r * 64, 2.4, 64); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(k * 128 + (r % 2) * 64 + 2.4, r * 64, 1.5, 64); } for (let r = 0; r < 8; r++) { g.fillStyle = 'rgba(96,90,78,.5)'; g.fillRect(0, r * 64, 512, 2.4); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(0, r * 64 + 2.4, 512, 1.5); } }, 60 / 1.6, 10 / 1.6);
  plane(60, 10, std({ map: block }), 0, 5, 0); plane(60, .5, std({ color: 0x24457a }), 0, 2.95, .006); plane(60, .12, std({ color: 0xe8792f }), 0, 2.58, .007); bx(scene, C.dark, -30, 30, 0, .12, 0, .03, false);
  const deckT = drawn(64, 64, g => { g.fillStyle = '#d9dcda'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(70,76,80,.45)'; g.fillRect(0, 0, 64, 14); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 16, 64, 6); }, 1, 300);
  const roof = plane(60, 90, std({ map: deckT, emissive: 0x6f7372, emissiveIntensity: .35 }), 0, 9.7, 45, Math.PI / 2); roof.receiveShadow = false;
  const dummy = new T.Object3D(), cube = new T.BoxGeometry(1, 1, 1), web = [];
  for (let i = 0; i < 14; i++) { const z = 1.5 + i * 3.4; web.push([0, 9.62, z, 60, .12, .16, 0], [0, 8.72, z, 60, .1, .14, 0]); for (let k = 0; k < 44; k++) web.push([-29.5 + k * 1.36, 9.17, z, 1.12, .05, .05, k % 2 ? .92 : -.92]); }
  { const m = new T.InstancedMesh(cube, std({ color: 0xe2e4e1, emissive: 0x5a5d5c, emissiveIntensity: .3 }), web.length); web.forEach(([x, y, z, sx, sy, sz, rz], i) => { dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(0, 0, rz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.frustumCulled = false; scene.add(m); }

  /* what hangs on the wall: a side hoop over its pads, folded bleachers, double doors */
  for (let i = 0; i < 6; i++) bx(scene, C.pad, -9.4 + i * .61, -8.8 + i * .61, .14, 2.05, 0, .09);
  { const g = new T.Group(); g.position.set(-7.6, 0, 0); scene.add(g); for (const x of [-.6, .6]) { bx(g, C.steel, x - .05, x + .05, 3.2, 3.3, 0, 1.2, false); bx(g, C.steel, x - .05, x + .05, 4, 4.1, 0, 1.2, false); }
    const glass = new T.Mesh(new T.BoxGeometry(1.83, 1.07, .04), new T.MeshStandardMaterial({ color: 0xeef4f6, roughness: .08, transparent: true, opacity: .5 })); glass.position.set(0, 3.58, 1.22); glass.castShadow = true; g.add(glass);
    for (const [x0, x1, y0, y1] of [[-.94, .94, 3.03, 3.08], [-.94, .94, 4.08, 4.13], [-.94, -.89, 3.03, 4.13], [.89, .94, 3.03, 4.13], [-.3, .3, 3.18, 3.22], [-.3, .3, 3.6, 3.64], [-.3, -.26, 3.18, 3.64], [.26, .3, 3.18, 3.64]]) bx(g, ink, x0, x1, y0, y1, 1.23, 1.255, false);
    const rim = add(g, new T.TorusGeometry(.23, .018, 8, 32), C.orange, 0, 3.05, 1.55, false); rim.rotation.x = Math.PI / 2; const nt = new T.Mesh(new T.CylinderGeometry(.23, .13, .42, 14, 4, true), new T.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .75 })); nt.position.set(0, 2.83, 1.55); g.add(nt); }
  for (let i = 0; i < 9; i++) bx(scene, i % 2 ? std({ color: 0xb98a54 }) : C.wood, 5.6, 14.5, .1 + i * .27, .34 + i * .27, 0, .95 - i * .02);
  for (const x of [-13.2, -12.08]) { bx(scene, std({ color: 0x7b8a96 }), x, x + 1.06, 0, 2.2, 0, .07); bx(scene, std({ color: 0x24303a }), x + .3, x + .76, 1.25, 1.95, .07, .08, false); bx(scene, C.grey, x + .1, x + .96, 1, 1.07, .07, .14, false); }

  /* the boards */
  const BY = 5.95, OLD = [4.7, 2.23], NEW = [5.7, 2.89], HANG = 1.75; // HANG: how far from the wall they are lifted
  const old = new T.Group(), board = new T.Group(); scene.add(old, board);
  oldTex.anisotropy = 16; bx(old, std({ color: 0x5b2a2e }), -OLD[0] / 2, OLD[0] / 2, -OLD[1] / 2, OLD[1] / 2, -.15, .12); { const f = new T.Mesh(new T.PlaneGeometry(OLD[0] - .06, OLD[1] - .06), std({ map: oldTex })); f.position.z = .127; f.receiveShadow = true; old.add(f); }
  bx(board, C.dark, -NEW[0] / 2 - .08, NEW[0] / 2 + .08, -NEW[1] / 2 - .08, NEW[1] / 2 + .08, -.12, .1); bx(board, C.dark, -1.35, 1.35, NEW[1] / 2 + .08, NEW[1] / 2 + .78, -.1, .08);
  const screen = ledScreen(T, photoTex, NEW[0], NEW[1], 260); screen.position.z = .108; board.add(screen);
  const lc = document.createElement('canvas'); lc.width = logoTex.image.width; lc.height = logoTex.image.height; const lg = lc.getContext('2d'); lg.drawImage(logoTex.image, 0, 0); lg.globalCompositeOperation = 'source-in'; lg.fillStyle = '#fff'; lg.fillRect(0, 0, lc.width, lc.height);
  const lt = new T.CanvasTexture(lc); lt.colorSpace = T.SRGBColorSpace; lt.anisotropy = 16; const sign = new T.Mesh(new T.PlaneGeometry(.56 * lc.width / lc.height, .56), new T.MeshBasicMaterial({ map: lt, transparent: true })); sign.position.set(0, NEW[1] / 2 + .43, .088); board.add(sign);
  // the paint is paler where the old board kept the light off, and the new mounts go over it
  const ghost = plane(OLD[0], OLD[1], new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .2 }), 0, BY, .004);
  const mounts = new T.Group(); scene.add(mounts); for (const y of [-.95, .95]) { bx(mounts, C.grey, -2.6, 2.6, BY + y - .07, BY + y + .07, .01, .09); for (let i = 0; i < 6; i++) add(mounts, new T.CylinderGeometry(.05, .05, .03, 6), C.dark, -2.25 + i * .9, BY + y, .1, false).rotation.x = Math.PI / 2; }
  const tidy = bx(scene, C.steel, 1.9, 1.96, BY + 1.1, 9.2, .01, .07, false); tidy.castShadow = false; // conduit down to the board

  /* sheets over the floor */
  const sheets = []; for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) { const m = bx(scene, std({ color: (i + k) % 2 ? 0xb08a5c : 0xa37f53 }), 0, 2.38, 0, .03, 0, 1.6); m.userData = { x: 8.3 - i * 2.4, z: .95 + k * 1.62 + .8, o: (i + k * .5) / 10 }; sheets.push(m); }

  /* scissor lift */
  const lift = new T.Group(); scene.add(lift); bx(lift, C.orange, -1.15, 1.15, .22, .62, -.48, .48); bx(lift, C.dark, -.7, .7, .3, .55, -.5, .5, false); for (const x of [-.85, .85]) for (const z of [-.45, .45]) { const w = add(lift, new T.CylinderGeometry(.22, .22, .16, 20), C.tyre, x, .22, z, false); w.rotation.x = Math.PI / 2; }
  const ARM = 2, N = 5, arms = []; for (let i = 0; i < N; i++) for (const d of [-1, 1]) for (const z of [-.33, .33]) { const m = add(lift, new T.BoxGeometry(ARM, .09, .05), C.grey, 0, 0, z + d * .03, false); arms.push({ m, i, d }); }
  const deck = new T.Group(); lift.add(deck); bx(deck, C.orange, -1.15, 1.15, 0, .12, -.48, .48); for (const y of [.62, 1.12]) for (const z of [-.46, .46]) bx(deck, C.orange, -1.15, 1.15, y - .02, y + .02, z - .02, z + .02, false); for (const x of [-1.13, 1.13]) for (const y of [.62, 1.12]) bx(deck, C.orange, x - .02, x + .02, y - .02, y + .02, -.46, .46, false); for (const x of [-1.13, -.38, .38, 1.13]) for (const z of [-.46, .46]) bx(deck, C.orange, x - .02, x + .02, .1, 1.13, z - .02, z + .02, false);

  /* cart */
  const cart = new T.Group(); scene.add(cart); bx(cart, C.wood, -2.6, 2.6, .24, .32, -.42, .42); bx(cart, C.dark, -2.6, 2.6, .18, .24, -.4, .4, false); const casters = []; for (const x of [-2.3, 2.3]) for (const z of [-.32, .32]) { const w = add(cart, new T.CylinderGeometry(.1, .1, .07, 16), C.tyre, x, .1, z, false); w.rotation.x = Math.PI / 2; casters.push(w); }

  /* two chain hoists on the joist above */
  const hoists = [-1.7, 1.7].map(x => { const g = new T.Group(); g.position.set(x, 8.75, HANG); scene.add(g); const c = new T.Mesh(new T.CylinderGeometry(.022, .022, 1, 6), C.dark); c.geometry.translate(0, -.5, 0); c.castShadow = true; const h = add(scene, new T.CylinderGeometry(.05, .07, .16, 10), C.red, 0, 0, 0, false); bx(g, C.orange, -.13, .13, -.53, -.19, -.13, .13); bx(g, C.dark, -.03, .03, -.19, 0, -.03, .03, false); scene.add(c); return { x, c, h, g }; });

  const worker = crewMember(T, { add, bx, std, paint });
  const up = worker(), left = worker(), right = worker(); deck.add(up.g3); scene.add(left.g3, right.g3);

  const dims = measure(T, scene, { x0: -OLD[0] / 2, x1: OLD[0] / 2, y0: BY - OLD[1] / 2, y1: BY + OLD[1] / 2, z: .5, size: .06 });

  /* light: daylight from high on the left */
  const hemi = new T.HemisphereLight(0xffffff, 0xd8bd96, 2), key = new T.DirectionalLight(0xfff4e2, 2.1); key.position.set(-9, 15, 15); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -15, right: 15, top: 12, bottom: -8, near: 1, far: 50 }); key.shadow.normalBias = .03; key.shadow.bias = -.0004;
  const glow = new T.PointLight(0xffc9a6, 0, 30, 1.6); glow.position.set(0, BY - .3, 3.2); scene.add(hemi, key, glow);
  reflections(T, renderer, scene, { low: [.86, .84, .78], high: [.62, .63, .62], under: [.62, .47, .30], below: [.42, .30, .18], sun: [1.6, 1.5, 1.3] });
  scene.background = new T.Color(0xb9b5a8); const day = new T.Color(0xb9b5a8), dusk = new T.Color(0x0c0c0e);

  const Y = new T.Vector3(0, -1, 0), tmp = new T.Vector3(), span = (m, a, b) => { tmp.copy(b).sub(a); const L = tmp.length(); m.position.copy(a); m.scale.y = Math.max(.001, L); m.quaternion.setFromUnitVectors(Y, tmp.divideScalar(L || 1)); };
  const hold = (g, h, S, u, rest) => { const out = part(u, 0, .2), low = part(u, .18, 1); g.position.set(0, lerp(BY, rest, low), lerp(.17, HANG, out)); g.rotation.set(S.swing * .02, S.swing * .05, S.swing * .02); }; // off the wall, then straight down

  function pose(S) {
    const second = S.trip > 1.5, roll = (S.cart + S.gone) * 19; cart.position.set(roll, 0, HANG); cart.visible = roll < 18.9; for (const w of casters) w.rotation.y = roll * 8;
    old.visible = !second && S.gone < .995; hold(old, OLD[1], S, S.down, .33 + OLD[1] / 2); if (S.down > .995) old.position.x = roll;
    board.visible = second && (S.up > .005 || roll < 18.9); hold(board, NEW[1], S, 1 - S.up, .41 + NEW[1] / 2); if (S.up < .005) board.position.x = roll;
    ghost.visible = S.down > .01; mounts.visible = S.rails > .01; mounts.scale.x = Math.max(.01, S.rails); dims(S.dims);
    for (const m of sheets) { const { x, z, o } = m.userData, k = part(S.cover, o * .75, o * .75 + .25); m.visible = k > .01; m.position.set(x + (1 - k) * 1.6, .03 + (1 - k) * .9, z); m.rotation.z = (1 - k) * -.5; }

    lift.position.set(-4.15 - S.lift * 13, 0, HANG - .05); lift.visible = S.lift < .995; const a = lerp(.075, .4, S.raise), hgt = ARM * Math.sin(a); for (const { m, i, d } of arms) { m.position.y = .66 + hgt * (i + .5); m.rotation.z = d * a; } deck.position.y = .7 + hgt * N;

    const live = second ? board : old, top = second ? NEW[1] / 2 + .1 : OLD[1] / 2;
    for (const h of hoists) { h.g.visible = S.rig > .01; h.c.visible = h.h.visible = S.rig > .99; h.g.scale.setScalar(Math.max(.01, S.rig)); const from = tmp2.set(h.x, 8.22, HANG), to = new T.Vector3(h.x, top, 0).applyEuler(live.rotation).add(live.position); if (Math.abs(live.position.x) > .01) to.set(h.x, second ? 3.6 : 2.9, HANG); to.lerp(new T.Vector3(h.x, 7.75, HANG), 1 - S.grip); span(h.c, from, to); h.h.position.copy(to); }

    // the crew: one up on the lift, two on the floor either side of the board
    const busy = part(S.raise, .6, 1), move = Math.sin((S.down + S.up) * 30) * .18; up.g3.position.set(.45, .12, -.1); up.g3.rotation.y = 1.75; for (const q of up.arms) { q.a.rotation.x = -1.5 * busy + move * busy; q.f.rotation.x = -.35 * busy; }
    for (const [w, x, ry] of [[left, -2.1, .75], [right, 3.75, -1.1]]) { const near = second ? 1 - S.up : S.down, h = part(near, .35, .9) * (1 - S.gone); w.g3.position.set(x, S.cover > .5 ? .03 : 0, HANG + (w === left ? 1.35 : .9)); w.g3.rotation.y = w === left ? Math.PI - ry : Math.PI - ry; const look = -.1 - h * 1.25; w.arms.forEach((q, i) => { q.a.rotation.set(look, 0, (i ? 1 : -1) * .1); q.f.rotation.x = -.3 * h - .1; }); }

    screen.material.uniforms.on.value = S.on; screen.material.uniforms.soft.value = S.push;
    hemi.intensity = lerp(2, .2, S.night); key.intensity = lerp(2.1, .16, S.night); glow.intensity = S.on * 26 * S.night; scene.environmentIntensity = lerp(.55, .06, S.night); roof.material.emissiveIntensity = lerp(.35, .01, S.night); scene.background.lerpColors(day, dusk, S.night); ghost.material.opacity = .2 * (1 - S.night);
  }
  const tmp2 = new T.Vector3();
  return loop(canvas, state, { renderer, scene, camera }, { pose, view: VIEW, home: { y: BY, z: .28, w: NEW[0], h: NEW[1] }, warm: [{ dims: 1, cover: .6, lift: 0, rig: 1, raise: .5, cart: 0, grip: 1, down: .5, rails: .5 }, { trip: 2, cover: 1, lift: 0, rig: 1, raise: 1, cart: 0, grip: 1, up: .5, rails: 1, on: .5 }] });
}

const LEAD = .9, later = list => list.map(t => +(t + LEAD).toFixed(3));
export const indoorSwap = {
  scene: createScene, start: startState, photo: 'newGym',
  steps: later([-.3, 1.4, 3.1, 5.3, 7.9]), stops: later([1.2, 2.95, 5.1, 7.7, 9.2]),
  board(gsap, S) {
    const tl = gsap.timeline(), cam = (o, at, dur) => tl.to(S, { ...o, duration: dur, ease: 'power2.inOut' }, at), to = (o, at, duration, ease = 'none') => tl.to(S, { ...o, duration, ease }, at);
    const hit = at => tl.fromTo(S, { shake: .5 }, { shake: 0, duration: .2, ease: 'power2.out', immediateRender: false }, at), sway = (at, dur) => tl.to(S, { keyframes: { swing: [0, .6, -.8, .5, -.3, .1, 0] }, duration: dur }, at);
    // 1 measure the old board and the space
    to({ dims: 1 }, .2, .8);
    // 2 cover the floor, bring in the lift
    to({ dims: 0 }, 1.28, .2); cam({ px: 5, py: 4.6, pz: 17.5, tx: 0, ty: 3.1, tz: .5, mx: -1.2, w: 10.5 }, 1.28, .7); to({ cover: 1 }, 1.45, .8); to({ lift: 0 }, 2.15, .7, 'power2.out'); to({ rig: 1 }, 2.6, .2, 'back.out(1.6)');
    // 3 the hooks go on, the old board comes down onto a cart and rolls away
    cam({ px: -4, py: 3.3, pz: 16.5, tx: .2, ty: 4.1, tz: .6, mx: -.9, w: 9.6 }, 2.98, .7); to({ raise: 1 }, 3, .55, 'power1.inOut'); to({ grip: 1 }, 3.4, .3, 'power1.inOut'); to({ cart: 0 }, 3.3, .7, 'power2.out');
    to({ down: 1 }, 3.8, .85, 'power1.inOut'); sway(3.85, .8); hit(4.63); to({ grip: 0 }, 4.68, .3, 'power1.inOut'); to({ gone: 1 }, 4.72, .36, 'power2.in');
    // 4 new mounts, then the new board goes up
    tl.set(S, { trip: 2, cart: 1, gone: 0, down: 1, up: 0 }, 5.12); cam({ px: 4.5, py: 3.1, pz: 16.5, tx: -.2, ty: 4.3, tz: .5, mx: -.5, w: 9.8 }, 5.14, .8); to({ rails: 1 }, 5.25, .4, 'power2.inOut'); to({ cart: 0 }, 5.3, .7, 'power2.out'); to({ grip: 1 }, 5.95, .25, 'power1.inOut');
    to({ up: 1 }, 6.25, 1, 'power1.inOut'); sway(6.28, .95); hit(7.24); to({ grip: 0 }, 7.32, .28, 'power1.inOut');
    // 5 everything rolls out, the room goes dim, and the board comes on
    to({ raise: 0 }, 7.72, .4, 'power1.inOut'); to({ rig: 0 }, 7.74, .14); to({ gone: 1 }, 7.74, .55, 'power2.in'); to({ lift: 1 }, 8.05, .5, 'power2.in'); to({ cover: 0 }, 8.1, .45); cam({ px: 2.6, py: 2.7, pz: 16, tx: 0, ty: 4.7, tz: 0, mx: 0, w: 8.4 }, 7.75, 1.05); to({ night: 1 }, 8.45, .45); to({ on: 1 }, 8.8, .4);
    const m = gsap.timeline({ paused: true }); m.to(S, { px: 1.6, py: 4.1, pz: 13.2, tx: .1, ty: 5.7, tz: 0, mx: .2, w: 7.4, duration: LEAD, ease: 'power2.inOut' }, 0); m.add(tl, LEAD); return m;
  },
};
