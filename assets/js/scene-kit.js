// What the 3D scenes share: the camera, the drawing loop, people, measuring lines and the faces of the scoreboards.
const THREE_URL = new URL('../vendor/three/three.module.min.js', import.meta.url).href;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => t * t * (3 - 2 * t), part = (v, a, b) => ease(clamp((v - a) / (b - a)));

/* Where the camera stands on a screen `a` times as wide as it is tall. On a narrow one it moves back until `w` metres fit across, and looks at mx.
   A camera that looks up keeps the height it was given: moving it back as well as down would put it under the floor. */
export const LENS = Math.tan(35 * Math.PI / 360);
export function viewpoint(S, a) {
  const slim = clamp((1.25 - a) / .35), dist = Math.hypot(S.px - S.tx, S.py - S.ty, S.pz - S.tz), far = lerp(1, Math.max(1, S.w / (dist * 2 * LENS * a)), S.fit);
  const tx = lerp(S.tx, S.mx, slim), ty = S.ty, tz = S.tz;
  return { far, tx, ty, tz, k: S.push, px: tx + (S.px - S.tx) * far, py: S.py < ty ? S.py : ty + (S.py - ty) * far, pz: tz + (S.pz - tz) * far };
}

export async function studio(canvas, calm) {
  await (await fetch(THREE_URL)).arrayBuffer(); // download now, run it once nothing is moving
  await calm;
  const T = await import(THREE_URL);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // redrawn only when something other than the camera moves
  const load = async u => { const t = typeof u === 'string' ? await new T.TextureLoader().loadAsync(u) : new T.CanvasTexture(u); t.colorSpace = T.SRGBColorSpace; return t; };
  return { T, renderer, load, scene: new T.Scene(), camera: new T.PerspectiveCamera(35, 1, .2, 260) };
}

/* pose(S) puts everything where the numbers say. home is the middle of the screen the camera can dive into.
   While things move the picture is drawn at `pace`; the moment they stop, one frame is drawn at the screen's full resolution */
export function loop(canvas, state, { renderer, scene, camera }, { pose, view, home, warm }) {
  const full = () => Math.min(devicePixelRatio || 1, 2); // read live: it changes when a window moves to another screen
  let W = 1, H = 1, pace = 1.5, shown = 0, last = '', skip = false;
  const size = r => { if (r === shown) return; shown = r; renderer.setPixelRatio(r); renderer.setSize(W, H, false); };
  function resize() { W = canvas.clientWidth; H = canvas.clientHeight; camera.aspect = W / H; shown = 0; size(Math.min(pace, full())); }
  // called when frames come too slowly: trade a little sharpness in motion for smoothness
  function slower() { pace = Math.max(1.1, pace * .86); }
  function restore() { pace = 1.5; }
  function apply(rest = false) {
    const S = state; size(rest ? full() : Math.min(pace, full()));
    pose(S);
    const a = W / H, tan = LENS, jig = S.shake * .12, at = viewpoint(S, a), { far, tx, ty, tz, k } = at;
    const d = Math.min(home.h / 2 / tan, home.w / 2 / (tan * a)) * .985;
    camera.position.set(lerp(at.px, 0, k), lerp(at.py, home.y, k) + Math.sin(S.shake * 27) * jig, lerp(at.pz, home.z + d, k)); // a thud goes up and down, never sideways
    camera.lookAt(lerp(tx, 0, k), lerp(ty, home.y, k), lerp(tz, home.z, k));
    const wide = a > 1.05; camera.setViewOffset(W, H, wide ? -.14 * W * S.fit : 0, wide ? 0 : .13 * H * S.fit, W, H);
    if (scene.fog) { scene.fog.near = 45 * far; scene.fog.far = 150 * far; }
    camera.updateProjectionMatrix();
    let moved = ''; for (const k in S) if (!view.includes(k)) moved += S[k] + ',';
    // shadows refresh on every second frame of movement, which halves their cost
    const stale = moved !== last, redraw = stale && (rest || !(skip = !skip)); if (redraw) { last = moved; renderer.shadowMap.needsUpdate = true; }
    renderer.render(scene, camera);
    return stale && !redraw; // true: one more frame is needed to catch the shadows up
  }
  return (async () => {
    resize();
    await renderer.compileAsync(scene, camera);
    // draw everything once up front so nothing stutters the first time it appears, also what the camera can't see yet
    const keep = { ...state }; for (const w of [].concat(warm)) {
      Object.assign(state, keep, w); const culled = []; scene.traverse(o => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } }); apply(); for (const o of culled) o.frustumCulled = true;
    }
    Object.assign(state, keep); apply();
    return { apply, resize, slower, restore, get pace() { return pace; }, get soft() { return shown < full(); }, dispose() { renderer.dispose(); } };
  })();
}

/* soft reflections for paint and steel, from a plain sky and ground (or ceiling and floor) */
export function reflections(T, renderer, scene, { low, high, under, below, sun }) {
  const envS = new T.Scene(), v = c => `vec3(${c.map(x => x.toFixed(3)).join(',')})`;
  envS.add(new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; void main(){ vec3 c=d.y>0.?mix(${v(low)},${v(high)},pow(d.y,.55)):mix(${v(under)},${v(below)},pow(-d.y,.5)); c+=${v(sun)}*smoothstep(.93,1.,dot(d,normalize(vec3(-11.,17.,12.)))); gl_FragColor=vec4(c,1.); }` })));
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(envS, .02).texture; pm.dispose();
}

/* a picture shown as rows of LEDs: up close you see the dots, from further away the picture */
export function ledScreen(T, tex, w, h, cols = 288) {
  const ia = tex.image.width / tex.image.height, sa = w / h; tex.anisotropy = 16;
  const mat = new T.ShaderMaterial({
    uniforms: { map: { value: tex }, on: { value: 0 }, soft: { value: 0 }, n: { value: new T.Vector2(cols, Math.round(cols / sa)) }, crop: { value: ia < sa ? new T.Vector2(1, ia / sa) : new T.Vector2(sa / ia, 1) } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D map; uniform float on, soft; uniform vec2 crop, n; varying vec2 v;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      vec2 c2(vec2 u){ return (u-.5)*crop+.5; }
      void main(){
        vec2 c=floor(v*n), f=fract(v*n)-.5;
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
  return new T.Mesh(new T.PlaneGeometry(w, h), mat);
}

/* a worker in a hard hat and vest. add and bx are the scene's own part makers */
export function crewMember(T, { add, bx, std, paint }) {
  const skin = std({ color: 0xb98563 }), vest = std({ color: 0xf26a1b }), band = std({ color: 0xe6ef6a }), jean = std({ color: 0x2f3d4f }), hat = paint(0xf4f2ec, .4), boot = std({ color: 0x3a2b20 });
  return () => {
    const g3 = new T.Group(), cap = (to, r, l, mat, x, y, z) => add(to, new T.CapsuleGeometry(r, l, 4, 10), mat, x, y, z, false);
    for (const q of [-1, 1]) { cap(g3, .085, .62, jean, q * .11, .5, 0); bx(g3, boot, q * .11 - .07, q * .11 + .07, 0, .13, -.1, .2, false); }
    const t = cap(g3, .19, .38, vest, 0, 1.18, 0); t.scale.z = .72; for (const y of [1.04, 1.24]) { const b = add(g3, new T.CylinderGeometry(.196, .196, .05, 16), band, 0, y, 0, false); b.scale.z = .74; }
    add(g3, new T.SphereGeometry(.115, 14, 10), skin, 0, 1.63, .01, false); add(g3, new T.SphereGeometry(.15, 16, 8, 0, 6.3, 0, 1.57), hat, 0, 1.66, 0, false); add(g3, new T.CylinderGeometry(.19, .19, .02, 18), hat, 0, 1.665, .03, false);
    const arms = [-1, 1].map(q => { const a = new T.Group(); a.position.set(q * .25, 1.42, 0); g3.add(a); cap(a, .06, .2, vest, 0, -.13, 0); const f = new T.Group(); f.position.y = -.3; a.add(f); cap(f, .048, .2, skin, 0, -.12, 0); add(f, new T.SphereGeometry(.06, 8, 6), hat, 0, -.28, 0, false); return { a, f }; });
    return { g3, arms };
  };
}

/* measuring lines along the top and one side of a board: they grow from the middle, then the letter appears */
export function measure(T, scene, { x0, x1, y0, y1, z, size = .1 }) {
  const mat = new T.MeshBasicMaterial({ color: 0xf97233 }), rows = [];
  const tag = letter => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f97233'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#12110f'; g.font = '900 104px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letter, 64, 70); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.Mesh(new T.PlaneGeometry(size * 8.4, size * 8.4), new T.MeshBasicMaterial({ map: t })); };
  for (const [len, x, y, turn, letter] of [[x1 - x0, (x0 + x1) / 2, y1 + size * 5.5, 0, 'W'], [y1 - y0, x1 + size * 7, (y0 + y1) / 2, 1, 'H']]) {
    const g = new T.Group(), bar = new T.Mesh(new T.PlaneGeometry(1, size), mat), ends = [-1, 1].map(() => new T.Mesh(new T.PlaneGeometry(size, size * 5.5), mat)), t = tag(letter);
    g.position.set(x, y, z); g.rotation.z = turn * Math.PI / 2; t.rotation.z = -g.rotation.z; t.position.z = .01; g.add(bar, ...ends, t); scene.add(g); rows.push({ g, bar, ends, t, len });
  }
  return v => rows.forEach((r, i) => { const k = ease(clamp(v * 1.5 - i * .5)); r.g.visible = k > .01; r.bar.scale.x = Math.max(.01, r.len * k); r.ends.forEach((e, j) => { e.position.x = (j ? 1 : -1) * r.len * k / 2; }); r.t.scale.setScalar(Math.max(.01, part(k, .5, 1))); });
}

/* ---- scoreboard faces, drawn on a canvas. Plain HOME and GUEST: no school, no maker ---- */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd', ' ': '' };
function digits(g, text, x, y, h, on, off, gap = .2) {
  const w = h * .54, t = h * .13;
  for (const ch of String(text)) {
    if (ch === ':') { g.fillStyle = on; for (const v of [.3, .66]) g.fillRect(x, y + h * v - t / 2, t, t); x += t + w * gap * 1.6; continue; }
    for (const [k, a, b, c, d] of [['a', t * .6, 0, w - t * 1.2, t], ['g', t * .6, h / 2 - t / 2, w - t * 1.2, t], ['d', t * .6, h - t, w - t * 1.2, t], ['f', 0, t * .6, t, h / 2 - t * .9], ['b', w - t, t * .6, t, h / 2 - t * .9], ['e', 0, h / 2 + t * .3, t, h / 2 - t * .9], ['c', w - t, h / 2 + t * .3, t, h / 2 - t * .9]]) {
      const lit = SEG[ch].includes(k); if (!lit && !off) continue; g.fillStyle = lit ? on : off; g.fillRect(x + a, y + b, c, d);
    }
    x += w * (1 + gap);
  }
}
const wide = (text, h) => [...String(text)].reduce((a, c) => a + (c === ':' ? h * .13 + h * .54 * .32 : h * .54 * 1.2), -h * .54 * .2);
const paper = (w, h, fill) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = fill; g.fillRect(0, 0, w, h); return [c, g]; };
const word = (g, t, x, y, px, fill, stretch = '') => { g.fillStyle = fill; g.font = `900 ${px}px Archivo, sans-serif`; if (stretch) g.fontStretch = stretch; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
const middle = (g, t, x, y, h, on, off) => digits(g, t, x - wide(t, h) / 2, y, h, on, off);

// years of sun and rain: faded paint, streaks under the edges, a few rust spots
function worn(g, w, h, rust) {
  let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = 'rgba(226,222,208,.2)'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 130; i++) { const x = r() * w, y = r() * h * .6, l = 40 + r() * h * .5, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(${rust ? '88,58,34' : '30,30,30'},${.05 + r() * .13})`); q.addColorStop(1, 'rgba(60,45,30,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + r() * 9, l); }
  if (rust) for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(122,64,28,${.2 + r() * .4})`; g.beginPath(); g.ellipse(r() < .5 ? r() * 40 : w - r() * 40, r() * h, 2 + r() * 9, 2 + r() * 12, 0, 0, 7); g.fill(); }
}

export const faces = {
  // an older football board: painted panel, dark digit windows, bulbs off
  oldField() {
    const [c, g] = paper(1840, 860, '#23508a'), off = '#2b2a27', on = '#514b40', win = (x, y, w, h) => { g.fillStyle = '#141414'; g.fillRect(x, y, w, h); };
    g.strokeStyle = '#e8e4d6'; g.lineWidth = 12; g.strokeRect(20, 20, 1800, 820);
    for (const [t, x] of [['HOME', 330], ['GUEST', 1510]]) { word(g, t, x, 110, 118, '#eeeadd'); win(x - 170, 190, 340, 290); middle(g, '88', x, 220, 230, on, off); }
    win(610, 90, 620, 260); middle(g, '88:88', 920, 120, 200, on, off);
    [['DOWN', 290], ['TO GO', 660], ['BALL ON', 1120], ['QTR', 1540]].forEach(([t, x], i) => { const two = i === 1 || i === 2; word(g, t, x, 565, 62, '#eeeadd'); win(x - (two ? 125 : 70), 615, two ? 250 : 140, 190); middle(g, two ? '88' : '8', x, 635, 150, on, off); });
    worn(g, 1840, 860, true); return c;
  },
  // what goes up in its place: an LED board, lit
  newField() {
    const [c, g] = paper(1424, 800, '#07080c');
    for (const [x, a, b, t, n] of [[0, '#1d4fb0', '#0c2357', 'HOME', '21'], [892, '#b0271d', '#570f0c', 'GUEST', '14']]) { const q = g.createLinearGradient(0, 0, 0, 520); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x, 0, 532, 520); word(g, t, x + 266, 88, 104, '#fff'); word(g, n, x + 266, 320, 340, '#fff'); }
    word(g, '4:32', 712, 190, 122, '#ffb23e'); word(g, 'QTR 2', 712, 350, 84, '#fff');
    g.fillStyle = '#f97233'; g.fillRect(0, 520, 1424, 12);
    [['DOWN', '1'], ['TO GO', '10'], ['BALL ON', '35']].forEach(([t, n], i) => { const x = 237 + i * 475; word(g, t, x, 590, 58, '#b9bcc4'); word(g, n, x, 705, 140, '#ffb23e'); });
    return c;
  },
  // an older gym board
  oldGym() {
    const [c, g] = paper(1600, 760, '#6d2028'), off = '#2a2422', on = '#57483c', win = (x, y, w, h) => { g.fillStyle = '#151212'; g.fillRect(x, y, w, h); };
    g.strokeStyle = '#d9cfae'; g.lineWidth = 10; g.strokeRect(18, 18, 1564, 724);
    for (const [t, x] of [['HOME', 290], ['GUEST', 1310]]) { word(g, t, x, 100, 104, '#e9e0c4'); win(x - 190, 170, 380, 270); middle(g, '188', x, 200, 210, on, off); word(g, 'FOULS', x, 520, 58, '#e9e0c4'); win(x - 95, 565, 190, 140); middle(g, '88', x, 582, 106, on, off); }
    win(560, 110, 480, 220); middle(g, '88:88', 800, 138, 164, on, off); word(g, 'PERIOD', 800, 420, 66, '#e9e0c4'); win(735, 475, 130, 190); middle(g, '8', 800, 495, 150, on, off);
    worn(g, 1600, 760, false); return c;
  },
  newGym() {
    const [c, g] = paper(1500, 760, '#08090d');
    for (const [x, t, n, f] of [[290, 'HOME', '48', '5'], [1210, 'GUEST', '45', '6']]) { word(g, t, x, 92, 110, '#fff'); middle(g, n, x, 180, 270, '#ff4a2e', '#1b1414'); word(g, 'FOULS', x, 585, 62, '#c9ccd3'); middle(g, f, x, 630, 104, '#ffb23e', '#1c1812'); }
    middle(g, '2:07', 750, 150, 176, '#ffb23e', '#1c1812'); word(g, 'PERIOD', 750, 440, 68, '#c9ccd3'); middle(g, '4', 750, 500, 190, '#4fe07a', '#12201a');
    g.fillStyle = '#f97233'; g.fillRect(0, 748, 1500, 12); g.fillRect(0, 0, 1500, 12); return c;
  },
};
