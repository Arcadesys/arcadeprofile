// Everything the new race draws: the road and its surroundings, karts, traffic, the stretching driver, and the cameras.
// It reads the race and never changes it. `env` is the set of builders shared with the older modes in index.html.
window.makeRunView = (env, course) => {
  'use strict';
  const { T, R3, kit, GLOW, zoo, makeKart, KART, wag, kartMat, propMat, shadow, canvasTex, G, banner, PAINTS } = env, Road = RunRoad, Race = RunRace, { put, at, clamp, lerp } = Road;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, col = h => new T.Color(h), p = Road.make(course), DS = Road.DS;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(64, 1, .4, 4600), sun = new T.DirectionalLight('#fff6d8', .8), hemi = new T.HemisphereLight('#f2f8ff', '#9ab070', .8);
  scene.add(sun, sun.target, hemi, cam); scene.fog = new T.Fog('#c4e6ff', 420, 1700);

  /* ---------- Sky ---------- */
  const sky = new T.Mesh(env.sky.geometry, env.sky.material.clone()), U = sky.material.uniforms; sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  U.top.value.set('#1c74e0'); U.hor.value.set('#c4e6ff'); U.sunC.value.set('#fff6d0'); U.ridge.value.set('#7fa9c4'); U.sunD.value.set(.5, .8, -.6); for (const [k, v] of [['ridgeH', .1], ['city', 0], ['stars', 0], ['aurora', 0], ['cloud', .8], ['retro', 0]]) U[k].value = v;
  const looks = env.makeLooks?.({ R3, scene, cam, sun, hemi, U, ground: null }); looks?.set(looks.able ? 'kart' : 'plain');

  /* ---------- How each stage looks: sky, haze, land, and what stands on it. Neighbours blend over 300 m ---------- */
  const LOOK = {
    coast: { top: '#1c74e0', hor: '#c4e6ff', a: '#7cc04a', b: '#a8d45a', base: -7, hill: 16, sea: 1, props: { palm: .56, tree: .16, umbrella: .08, villa: .06, boulder: .06, boat: .08 } },
    country: { top: '#2f86d8', hor: '#ffeec4', a: '#7fb03c', b: '#dcc84c', base: 2, hill: 58, props: { cypress: .3, tree: .3, sakura: .1, vine: .16, villa: .08, windmill: .06 } },
    mountain: { top: '#1553b8', hor: '#e4eeff', a: '#5f9068', b: '#dce8fa', base: 12, hill: 120, props: { snowpine: .72, boulder: .2, chalet: .08 } },
    city: { top: '#3a2a9a', hor: '#ffb0d8', a: '#6a64b0', b: '#8a80cc', base: 2, hill: 0, props: { neon: .34, tower: .2, billboard: .1, neonlamp: .36 } },
    sky: { top: '#3a5ce8', hor: '#ffdccb', a: '#ffd0a0', b: '#ffe8c8', base: -9, hill: 0, sea: 1, props: { boat: .7, crystal: .3 } }
  };
  for (const l of Object.values(LOOK)) for (const k of ['top', 'hor', 'a', 'b']) l[k] = new T.Color(l[k]);
  if (course === 'short') LOOK.coast = { ...LOOK.country, top: LOOK.coast.top, hor: LOOK.coast.hor, a: LOOK.coast.a, b: LOOK.coast.b };
  const stageAt = s => { let i = p.stages.length - 1; while (i && s < p.stages[i].s) i--; return i; };
  // The two looks that meet at s, and how far the second has taken over
  const lookAt = (s, o) => { const i = stageAt(s); o.b = LOOK[p.stages[i].look]; o.a = i ? LOOK[p.stages[i - 1].look] : o.b; o.t = smooth((s - p.stages[i].s) / 300); return o; }, LK = {};

  /* ---------- Road ---------- */
  const F = {}, HX = Race.EDGE + Race.WALL;     // from the painted edge to the wall
  const chunks = []; // pieces of road and land, drawn only when near
  const flat = (geo, mat, road = 1) => { const m = new T.Mesh(geo, mat); m.userData.road = road; scene.add(m); return m; };
  const roadTex = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#424751'; x.fillRect(0,0,w,h);
    let seed=51;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    for(let i=0;i<28000;i++){
      x.fillStyle=i%2?'rgba(0,0,0,.11)':'rgba(255,255,255,.075)';
      x.fillRect(rand()*w,rand()*h,1+rand(),1+rand()*2);
    }
    // Soft wear in wheel paths and ambient occlusion along both barriers.
    for(const center of [0, .12,.21,.455,.545,.79,.88,1]){
      const edge=center===0||center===1, radius=edge?44:20;
      const band=x.createLinearGradient(center*w-radius,0,center*w+radius,0);
      band.addColorStop(0,'transparent');band.addColorStop(.5,edge?'rgba(9,9,25,.45)':'rgba(8,12,20,.16)');band.addColorStop(1,'transparent');
      x.fillStyle=band;x.fillRect(center*w-radius,0,2*radius,h);
    }
    x.fillStyle = '#fff'; x.fillRect(4, 0, 13, h); x.fillRect(w - 17, 0, 13, h); for (const q of [1 / 3, 2 / 3]) x.fillRect(w * q - 4, 0, 8, h * .4);
  });
  const wallTex = canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#f4f6fa'; x.fillRect(0, 0, w, h); x.fillStyle = '#e01c30'; x.fillRect(0, 0, w / 2, h); x.fillStyle = 'rgba(20,10,40,.35)'; x.fillRect(0, h - 8, w, 8); });
  const wireTex = canvasTex(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#e8eef8'; for (const y of [2, 24, 46]) x.fillRect(0, y, w, 4); });
  const M = { road: new T.MeshLambertMaterial({ map: roadTex }), wall: new T.MeshLambertMaterial({ map: wallTex, side: T.DoubleSide }), wire: new T.MeshBasicMaterial({ map: wireTex, transparent: true, opacity: .38, side: T.DoubleSide, depthWrite: false }), kerb: new T.MeshLambertMaterial({ color: '#8e94a2' }), deck: new T.MeshLambertMaterial({ color: '#d9dde6', side: T.DoubleSide }), prop: propMat };
  // A strip along the road. pts: [x beyond the half width or fraction of it, height] pairs; u runs across, v along
  function strip(i0, i1, pts, mat, vEvery, uv) {
    const n = i1 - i0 + 1, w = pts.length, P = new Float32Array(n * w * 3), N = new Float32Array(n * w * 3), Q = new Float32Array(n * w * 2), I = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) { const [side, out, y] = pts[j], s = (i0 + i) * DS; put(p, s, 0, 0, F); const x = side * (F.hw + out), o = (i * w + j); P.set([F.x + F.rx * x + F.ux * y, F.y + F.ry * x + F.uy * y, F.z + F.rz * x + F.uz * y], o * 3); const k = pts[Math.min(w - 2, j)], k2 = pts[Math.min(w - 2, j) + 1], up = Math.abs(k2[2] - k[2]) > .3; N.set(up ? [-side * F.rx, -side * F.ry, -side * F.rz] : [F.ux, F.uy, F.uz], o * 3); Q.set(uv === 'up' ? [s / vEvery, j / (w - 1)] : [j / (w - 1), s / vEvery], o * 2); if (i && j) { const d = o, c = o - 1, b = o - w, a = b - 1; I.push(a, b, c, b, d, c); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(Q, 2)); g.setIndex(I); g.computeBoundingSphere(); const m = flat(g, mat); chunks.push(m); return m;
  }
  for (let i = 0; i < p.N - 1; i += 50) {
    const e = Math.min(p.N - 1, i + 50); strip(i, e, [[-1, 0, 0], [-.5, 0, 0], [0, 0, 0], [.5, 0, 0], [1, 0, 0]].map(q => [q[0], 0, 0]), M.road, 16);
    for (const q of [-1, 1]) { const o = q < 0 ? [[q, HX, -.03], [q, 0, -.03]] : [[q, 0, -.03], [q, HX, -.03]]; strip(i, e, o, M.kerb, 8); strip(i, e, [[q, HX, 0], [q, HX, 1]], M.wall, 6, 'up'); strip(i, e, [[q, HX, 1], [q, HX, 5]], M.wire, 6, 'up'); }
    let deck = 0; for (let j = i; j <= e; j++) deck |= p.kind[j] === 1; if (deck) { for (const q of [-1, 1]) strip(i, e, [[q, HX + .3, .3], [q, HX + .3, -1.9]], M.deck, 8, 'up'); const u = strip(i, e, [[-1, HX + .3, -1.9], [1, HX + .3, -1.9]], M.deck, 8); u.geometry.attributes.normal.array.forEach((v, k, a) => a[k] = -v); }
  }
  const D3 = new T.Object3D(), many = (geo, mat, list, road = 1) => { if (!list.length) return; const m = new T.InstancedMesh(geo, mat, list.length); list.forEach((f, i) => m.setMatrixAt(i, f)); m.frustumCulled = false; m.userData.road = road; scene.add(m); return m; };
  // The same, in patches, so only the ones in view are drawn
  const patches = [], PATCH = 300, scatter = (geo, mat, list, name = '') => {
    const by = new Map(); for (const f of list) { const k = Math.floor(f.elements[12] / PATCH) + ',' + Math.floor(f.elements[14] / PATCH); if (!by.has(k)) by.set(k, []); by.get(k).push(f); }
    for (const l of by.values()) { const g = new T.BufferGeometry(), c = new T.Vector3(); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); g.setIndex(geo.index); for (const f of l) c.add(new T.Vector3().setFromMatrixPosition(f)); c.multiplyScalar(1 / l.length); g.boundingSphere = new T.Sphere(c, PATCH * .75 + 30); const m = many(g, mat, l); m.name = name; m.frustumCulled = true; patches.push(m); }
  };
  const basis = (o, turn = 0) => { const m = new T.Matrix4().makeBasis(V(o.rx, o.ry, o.rz), V(o.ux, o.uy, o.uz), V(-o.tx, -o.ty, -o.tz)); return turn ? m.multiply(new T.Matrix4().makeRotationY(turn)) : m; };
  // Boards hung from the fence: big arrows in the bends, plain stripes on the straights
  const arrow = dir => canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#ffe11a'; x.fillRect(0, 0, w, h); x.fillStyle = '#120820'; x.lineWidth = 46; x.strokeStyle = '#120820'; x.lineJoin = 'miter'; for (const o of [-46, 46]) { x.beginPath(); x.moveTo(w / 2 + o - dir * 34, 40); x.lineTo(w / 2 + o + dir * 34, h / 2); x.lineTo(w / 2 + o - dir * 34, h - 40); x.stroke(); } x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); }, false);
  const plain = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#7a2ad8'; x.beginPath(); x.arc(w / 2, h / 2 + 34, 58, 0, 7); x.fill(); for (const [a, b] of [[-66, -30], [-24, -66], [24, -66], [66, -30]]) { x.beginPath(); x.ellipse(w / 2 + a, h / 2 + b, 24, 32, a / 200, 0, 7); x.fill(); } x.lineWidth = 14; x.strokeStyle = '#120820'; x.strokeRect(7, 7, w - 14, h - 14); }, false);
  const boards = p.boards ||= Race.boards(p), gongTex = canvasTex(256, 256, (x, w) => { x.fillStyle = '#ffc21a'; x.fillRect(0, 0, w, w); x.strokeStyle = '#7a3a00'; for (const [q, l] of [[118, 14], [78, 8]]) { x.lineWidth = l; x.beginPath(); x.arc(w / 2, w / 2, q, 0, 7); x.stroke(); } x.fillStyle = '#e02a1e'; x.beginPath(); x.arc(w / 2, w / 2, 36, 0, 7); x.fill(); }, false), drumTex = canvasTex(256, 256, (x, w) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, w); x.strokeStyle = '#e02a1e'; x.lineWidth = 26; x.beginPath(); x.arc(w / 2, w / 2, 114, 0, 7); x.stroke(); x.fillStyle = '#120820'; x.font = '400 84px "Racing Sans One",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BOOM', w / 2, w / 2 + 4); }, false);
  { const l = { l: [], r: [], p: [], gong: [], drum: [] }, posts = [], B = Race.BOARD; for (const b of boards) { at(p, b.s, F); const hw = F.hw; put(p, b.s, b.side * (hw + HX - b.hx), b.y, F); l[b.kind !== 'sign' ? b.kind : b.turn > 0 ? 'r' : b.turn < 0 ? 'l' : 'p'].push(basis(F).setPosition(F.x, F.y, F.z)); for (const q of [-1, 1]) { put(p, b.s, q * (hw + HX + .1), 2.5, F); posts.push(basis(F).setPosition(F.x, F.y, F.z)); } }
    const g = new T.BoxGeometry(B.sign.hx * 2, B.sign.hy * 2, B.sign.hz * 2), disc = (b, t, side) => many(new T.CylinderGeometry(b.hx, b.hx, b.hz * 2, 28).rotateY(Math.PI / 2).rotateX(Math.PI / 2), [new T.MeshLambertMaterial({ color: side }), new T.MeshBasicMaterial({ map: t }), new T.MeshBasicMaterial({ map: t })], l[b === B.gong ? 'gong' : 'drum']); for (const [k, t] of [['l', arrow(-1)], ['r', arrow(1)], ['p', plain]]) many(g, new T.MeshBasicMaterial({ map: t }), l[k]); disc(B.gong, gongTex, '#c98a00'); disc(B.drum, drumTex, '#e02a1e'); many(new T.BoxGeometry(.18, 5, .18), new T.MeshLambertMaterial({ color: '#eef2fa' }), posts); }
  // Big gates across the road
  for (const [s, text, bg, fg] of [...p.stages.slice(1).map((q, i) => [q.s, (p.stages.length > 2 ? 'STAGE ' + (i + 2) : 'CHECKPOINT') + ' +' + q.give, '#ffe11a', '#120820']), [p.finish, 'FINISH', '#e02a1e', '#ffffff']]) {
    put(p, s, 0, 0, F); const g = new T.Group(), w = (F.hw + HX) * 2 + 2, b = new T.Mesh(new T.PlaneGeometry(w, w / 8), new T.MeshBasicMaterial({ map: banner(text, bg, fg), side: T.DoubleSide })); b.position.y = 7.6; g.add(b); for (const q of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(.8, 9.2, .8), new T.MeshLambertMaterial({ color: '#7a2ad8' })); m.position.set(q * w / 2, 4.6, .1); g.add(m); }
    g.applyMatrix4(basis(F).setPosition(F.x, F.y, F.z)); g.userData.road = 1; scene.add(g);
    const chk = canvasTex(64, 16, (x, W, H) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#120820'; x.fillRect(i * 8, j * 8, 8, 8); } }, true); chk.repeat.set(3, 1); const c = new T.Mesh(new T.PlaneGeometry(F.hw * 2, 3), new T.MeshBasicMaterial({ map: chk })); c.applyMatrix4(new T.Matrix4().makeRotationX(-Math.PI / 2)); c.applyMatrix4(basis(F).setPosition(F.x + F.ux * .03, F.y + F.uy * .03, F.z + F.uz * .03)); c.userData.road = 1; scene.add(c);
  }

  /* ---------- Land ---------- */
  const land = []; let hAtAny;
  { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < p.N; i++) { x0 = Math.min(x0, p.x[i]); x1 = Math.max(x1, p.x[i]); z0 = Math.min(z0, p.z[i]); z1 = Math.max(z1, p.z[i]); } const pad = 620, C = 16; x0 -= pad; x1 += pad; z0 -= pad; z1 += pad;
    const nx = Math.ceil((x1 - x0) / C), nz = Math.ceil((z1 - z0) / C), H = new Float32Array((nx + 1) * (nz + 1)), NK = new Uint16Array(H.length), wave = (x, z) => Math.sin(x * .011 + 1) * Math.cos(z * .009) * .5 + Math.sin(x * .023 + z * .017) * .3 + .3;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * C, z = z0 + j * C; let d = 1e12, n = 0; for (let k = 0; k < p.N; k += 6) { const a = x - p.x[k], b = z - p.z[k], q = a * a + b * b; if (q < d) { d = q; n = k; } } d = Math.sqrt(d); const o = j * (nx + 1) + i; NK[o] = n;
      // Beside the road the land is the road's own height. Further off it slopes away to the stage's level, more gently from a mountain
      const l = lookAt(n * DS, LK), base = lerp(l.a.base, l.b.base, l.t), hill = lerp(l.a.hill, l.b.hill, l.t), far = base + smooth((d - 45) / 260) * wave(x, z) * hill, top = p.near[n] > 15 ? base : p.y[n] - 4;
      H[o] = d < 90 ? Road.groundOf(p, x, z, base) + smooth((d - 45) / 260) * wave(x, z) * hill : lerp(top, far, smooth((d - 90) / (70 + Math.max(0, top - base) * 1.8))); if (d >= 90 && d < 130) H[o] = lerp(Road.groundOf(p, x, z, base) + smooth((d - 45) / 260) * wave(x, z) * hill, H[o], (d - 90) / 40);
    }
    const TS = 24, gc = new T.Color(), gd = new T.Color(), sand = col('#f6e2a8'), snow = col('#e6effc'), mat = new T.MeshLambertMaterial({ vertexColors: true });
    const hAt = (x, z) => { const u = clamp((x - x0) / C, 0, nx - 1.001), v = clamp((z - z0) / C, 0, nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * (nx + 1) + i; return lerp(lerp(H[o], H[o + 1], a), lerp(H[o + nx + 1], H[o + nx + 2], a), b); };
    for (let J = 0; J < nz; J += TS) for (let I = 0; I < nx; I += TS) { const g = new T.PlaneGeometry(1, 1, Math.min(TS, nx - I), Math.min(TS, nz - J)), w = Math.min(TS, nx - I) + 1, A = g.attributes.position, c = new Float32Array(A.count * 3); for (let k = 0; k < A.count; k++) { const i = I + k % w, j = J + (k / w | 0), o = j * (nx + 1) + i; A.setXYZ(k, x0 + i * C, H[o], z0 + j * C); { const q = lookAt(NK[o] * DS, LK), m = clamp(Math.sin(i * 1.7 + j * .9) * .3 + H[o] / 60, 0, 1); gc.copy(q.a.a).lerp(q.a.b, m); gd.copy(q.b.a).lerp(q.b.b, m); gc.lerp(gd, q.t); if (q.b.sea && H[o] < 3.5) gc.lerp(sand, clamp((3.5 - H[o]) / 2.5, 0, 1)); if (H[o] > 120) gc.lerp(snow, clamp((H[o] - 120) / 50, 0, .9)); } c.set([gc.r, gc.g, gc.b], k * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); land.push(flat(g, mat)); }
    hAtAny = hAt;
    // Trees and houses, kept clear of the road, and pillars under every raised stretch
    let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, L = {}, WIDE = { villa: 40, chalet: 40, windmill: 40, tower: 52, neon: 52, billboard: 34 }, BIG = { tower: [1.1, 1.5], neon: [1.1, 1.7], boat: [1.6, 1.6], crystal: [2, 3] };
    for (let k = 0; k < p.len * .4; k++) { const i = rnd() * p.N | 0, a = rnd() * 6.283, r = 26 + rnd() ** 2 * 330, x = p.x[i] + Math.cos(a) * r, z = p.z[i] + Math.sin(a) * r; let n = rnd(), kind = ''; const props = LOOK[p.stages[stageAt(i * DS)].look].props; for (const q in props) { kind = q; if ((n -= props[q]) < 0) break; }
      const h = hAt(x, z), wet = h < .8; if (wet !== (kind === 'boat')) continue; let d = 1e9; for (let q = 0; q < p.N; q += 3) d = Math.min(d, (x - p.x[q]) ** 2 + (z - p.z[q]) ** 2); if (d < (WIDE[kind] || 24) ** 2) continue;
      const [lo, more] = BIG[kind] || [1.1, .9]; D3.position.set(x, wet ? .2 : h - .3, z); D3.rotation.set(0, rnd() * 6.283, 0); D3.scale.setScalar(lo + rnd() * more); D3.updateMatrix(); (L[kind] ||= []).push(D3.matrix.clone()); }
    for (const k in L) scatter(env.scenery[k], propMat, L[k]);
    const pill = []; for (let i = 6; i < p.N - 6; i += 9) { if (p.kind[i] !== 1) continue; let clash = 0; for (let q = 0; q < p.N; q++) if (Math.abs(q - i) > 30 && p.y[q] < p.y[i] - 8 && Math.hypot(p.x[q] - p.x[i], p.z[q] - p.z[i]) < p.hw[q] + 5) clash = 1; if (clash) continue; const g = hAt(p.x[i], p.z[i]) - 2, h = p.y[i] - 1.6 - g; if (h < 4) continue; D3.position.set(p.x[i], g + h / 2, p.z[i]); D3.rotation.set(0, 0, 0); D3.scale.set(1, h, 1); D3.updateMatrix(); pill.push(D3.matrix.clone()); }
    many(new T.CylinderGeometry(1.7, 2.1, 1, 10), M.deck, pill); }
  const sea = new T.Mesh(new T.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#2a9be0' })); if (course !== 'short') scene.add(sea);
  // Keep distant scenery cheap. The near skyline gets a distinct silhouette
  // at each approach, even when the model downloads finish after the grid loads.
  if (course === 'full') env.modelsReady.then(() => {
    const rows = {};
    function place(kind, s, side, scale) {
      if (!env.PM[kind]) return;
      const o = put(p, s, side * 33, 0, {});
      const ground = hAtAny(o.x, o.z);
      if (ground < 1 || Math.abs(ground - o.y) > 12) return;
      for (let j = 0; j < p.N; j += 2) {
        if (Math.hypot(o.x - p.x[j], o.z - p.z[j]) < p.hw[j] + 15) return;
      }
      D3.position.set(o.x, ground - .6, o.z);
      D3.rotation.set(0, Math.atan2(-side * o.rx, -side * o.rz) + side * .5, 0);
      D3.scale.setScalar(scale);
      D3.updateMatrix();
      (rows[kind] ||= []).push(D3.matrix.clone());
    }
    for (const start of [90, 1380, 3220]) {
      for (let j = 0; j < 5; j++) place('villa', start + j * 45, start === 1380 ? -1 : 1, 1.3 + j % 3 * .2);
    }
    const country = p.stages[1].s, pass = p.stages[2].s;
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) place('windmill', country + 120 + j * 105 + side * 30, side, 1.8);
      place('temple', pass + 110, side, 1.5);
      place('pagoda', pass + 200, side, 2);
    }
    if (rows.windmill) rows.sails = rows.windmill;
    for (const kind in rows) {
      // This Three.js build culls against geometry bounds, not instance transforms.
      scatter(G[kind], env.PM[kind], rows[kind], 'Landmark ' + kind);
    }
  });
  // Landmarks you can steer by from far away: a lighthouse on the coast, a roofed tunnel at the summit, and the two towers of the last bridge
  if (course !== 'short') {
    const M2 = p.mark, mat = c => new T.MeshLambertMaterial({ color: c, fog: false }), put3 = (g, c, x, y, z) => { const m = new T.Mesh(g, mat(c)); m.position.set(x, y, z); m.userData.road = 1; scene.add(m); return m; };
    { put(p, M2.headland.s + 480, -120, 0, F); const y = hAtAny(F.x, F.z) - 3; for (let i = 0; i < 6; i++) put3(new T.CylinderGeometry(9 - i * .8, 9.8 - i * .8, 13, 20), i % 2 ? '#ffffff' : '#e01c30', F.x, y + 6.5 + i * 13, F.z); put3(new T.CylinderGeometry(5, 5, 8, 14), '#ffe11a', F.x, y + 82, F.z); put3(new T.ConeGeometry(7.5, 8, 16), '#e01c30', F.x, y + 90, F.z); }
    { const i0 = M2.tunnel.s / DS | 0, i1 = i0 + M2.tunnel.len / DS, roof = new T.MeshLambertMaterial({ color: '#7d86a8', side: T.DoubleSide }), lamps = []; for (let i = i0; i < i1; i += 40) strip(i, Math.min(i1, i + 40), [[-1, HX + .4, -1], [-1, HX + .4, 5.5], [-.72, HX, 8.6], [0, 0, 10], [.72, HX, 8.6], [1, HX + .4, 5.5], [1, HX + .4, -1]], roof, 8);
      for (let i = i0 + 2; i < i1; i += 5) for (const q of [-1, 1]) { at(p, i * DS, F); put(p, i * DS, q * (F.hw + HX - .1), 5.6, F); lamps.push(basis(F).setPosition(F.x, F.y, F.z)); } many(new T.BoxGeometry(.4, .7, 5), new T.MeshBasicMaterial({ color: '#ffe98a' }), lamps);
      for (const i of [i0, i1]) { at(p, i * DS, F); const w = F.hw + HX; for (const [x, y, a, b] of [[-w - 3, 6, 6, 14], [w + 3, 6, 6, 14], [0, 12, w * 2 + 12, 5]]) { const m = new T.Mesh(new T.BoxGeometry(a, b, 4), mat('#ff8a1a')); put(p, i * DS, x, y, F); m.applyMatrix4(basis(F).setPosition(F.x, F.y, F.z)); m.userData.road = 1; scene.add(m); } } }
    for (const s of [M2.bridge.s + 250, M2.bridge.s + 1050]) { at(p, s, F); const w = F.hw + HX + 5, base = F.y, B = basis(F), part = (a, b, c, x, y, z, color, tilt = 0) => { const m = new T.Mesh(new T.BoxGeometry(a, b, c), mat(color)); m.position.set(x, y, z); m.rotation.x = tilt; m.updateMatrix(); m.matrix.premultiply(new T.Matrix4().copy(B).setPosition(F.x, F.y, F.z)); m.matrixAutoUpdate = false; m.userData.road = 1; scene.add(m); };
      for (const q of [-1, 1]) { part(7, base + 14, 9, q * w, -(base + 14) / 2, 0, '#e2562a'); for (let i = 0; i < 6; i++) part(7, 20, 9, q * w, 10 + i * 20, 0, i % 2 ? '#ffffff' : '#ff4a1a'); for (const d of [-1, 1]) for (const [far, high] of [[190, 116], [130, 90], [70, 64]]) part(1.6, Math.hypot(far, high), 1.6, q * w, high / 2, d * far / 2, '#ffffff', -d * Math.atan2(far, high)); }
      part(w * 2, 8, 7, 0, 58, 0, '#ff4a1a'); part(w * 2, 8, 7, 0, 114, 0, '#ff4a1a'); }
  }

  /* ---------- Oncoming lanes: a red strip with white arrows pointing at you, and a gate at each end that the traffic comes and goes through ---------- */
  p.cars ||= Race.traffic(p);
  { const laneTex = canvasTex(256, 512, (x, w, h) => { x.fillStyle = '#d81030'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(w * .46, h * .8); x.lineTo(w * .08, h * .5); x.lineTo(w * .32, h * .5); x.lineTo(w * .32, h * .15); x.lineTo(w * .6, h * .15); x.lineTo(w * .6, h * .5); x.lineTo(w * .84, h * .5); x.fill(); x.fillStyle = '#ffe11a'; x.fillRect(w * .92, 0, w * .08, h); }), laneM = new T.MeshLambertMaterial({ map: laneTex, emissive: '#50040c', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const signTex = canvasTex(1024, 256, (x, w, h) => { x.fillStyle = '#d81030'; x.fillRect(0, 0, w, h); x.lineWidth = 18; x.strokeStyle = '#ffffff'; x.strokeRect(12, 12, w - 24, h - 24); x.fillStyle = '#ffffff'; x.font = '400 168px "Racing Sans One",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ONCOMING', w / 2, h / 2 + 10); }, false), strips = canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#120820' : '#ffe11a'; x.fillRect(i * 32, 0, 32, h); } }, false);
    const signM = new T.MeshBasicMaterial({ map: signTex }), stripM = new T.MeshBasicMaterial({ map: strips, side: T.DoubleSide }), post = new T.MeshLambertMaterial({ color: '#ffe11a' });
    for (const z of p.zones) {
      for (let s0 = z.a; s0 < z.b; s0 += 200) { const P = [], Q = [], N_ = [], I = [], n = Math.ceil((Math.min(z.b, s0 + 200) - s0) / 4); for (let i = 0; i <= n; i++) { const s = Math.min(z.b, s0 + i * 4); at(p, s, F); const l = -F.hw + .1; for (const [x, u] of [[l, 0], [z.right, 1]]) { put(p, s, x, .03, F); P.push(F.x, F.y, F.z); N_.push(F.ux, F.uy, F.uz); Q.push(u, s / 14); } if (i) { const o = i * 2; I.push(o - 2, o - 1, o, o - 1, o + 1, o); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N_, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(Q, 2)); g.setIndex(I); g.computeBoundingSphere(); chunks.push(flat(g, laneM)); }
      for (const s of [z.a, z.b]) { at(p, s, F); const w = F.hw + HX + 1, B = basis(F).setPosition(F.x, F.y, F.z), part = (geo, mat, x, y, q = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, q); m.updateMatrix(); m.matrix.premultiply(B); m.matrixAutoUpdate = false; m.userData.road = 1; scene.add(m); }, l = -F.hw - HX + .2, c = (l + z.right) / 2, wide = z.right - l;
        for (const q of [-1, 1]) part(new T.BoxGeometry(1, 10, 1), post, q * w, 5); part(new T.BoxGeometry(w * 2 + 1, 1, 1), post, 0, 9.6); part(new T.PlaneGeometry(wide, 4.6), stripM, c, 2.4); part(new T.BoxGeometry(wide, 4.4, .6), post, c, 6.9); if (s === z.a) part(new T.PlaneGeometry(12, 3), signM, 1.5, 7.4, .7); }
    } }
  const mixed = new T.Color();
  const streets = makeStreets(env,p,scene,scatter,hAtAny,basis);
  const lighting = {
    coast:    ['#ffe5b5','#d7ebff','#caa980',1.05,.8,.73,.68,-.46, .65,0,0,0],
    country:  ['#ffbd72','#ffe7ca','#a89959',1.18,.72,.87,.36,-.37,.48,0,0,0],
    mountain: ['#ebf6ff','#dce7ff','#9cb6d4',1.04,.79,.46,.83,.3,.86,0,0,0],
    city:     ['#ff8c75','#b09deb','#7467bb',.83,.69,-.55,.24,.8,.22,1,.42,0],
    sky:      ['#ffdeae','#c3e4ff','#ddbafa',.95,.84,-.36,.59,.72,.32,0,.25,.72]
  };
  for(const values of Object.values(lighting))for(let j=0;j<3;j++)values[j]=col(values[j]);
  sun.userData.direction=U.sunD.value;
  const cityLight = { value:0 };
  // Light pools are tied to the 24 m lamp spacing, not the camera.
  M.road.onBeforeCompile = shader => {
    shader.uniforms.cityLight=cityLight;
    const start=(p.stages.find(q=>q.look==='city')?.s || 0)/16;
    shader.fragmentShader='uniform float cityLight;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float along = fract((vUv.y - ${start.toFixed(4)})/1.5 + .5) - .5;
      float across = min(vUv.x,1.-vUv.x);
      float lamp = exp(-along*along*19. - across*across*13.);
      vec3 glow = mix(vec3(.13,.48,1.),vec3(1.,.33,.15),vUv.x);
      diffuseColor.rgb += cityLight * lamp * glow * .58;`);
  };
  function dress(s) {
    const l=lookAt(s,LK), i=stageAt(s);
    const a=lighting[p.stages[Math.max(0,i-1)].look], b=lighting[p.stages[i].look];
    const mix=j=>lerp(a[j],b[j],l.t);
    U.top.value.copy(l.a.top).lerp(l.b.top,l.t);
    mixed.copy(l.a.hor).lerp(l.b.hor,l.t);
    fleet.sky.value.copy(mixed);
    U.hor.value.copy(mixed); scene.fog.color.copy(mixed);
    sea.position.set(cam.position.x,-.6,cam.position.z);
    sun.color.copy(a[0]).lerp(b[0],l.t); U.sunC.value.copy(sun.color);
    hemi.color.copy(a[1]).lerp(b[1],l.t); hemi.groundColor.copy(a[2]).lerp(b[2],l.t);
    sun.intensity=mix(3); hemi.intensity=mix(4);
    U.sunD.value.set(mix(5),mix(6),mix(7)).normalize();
    U.cloud.value=mix(8); U.city.value=cityLight.value=mix(9);
    U.stars.value=mix(10); U.aurora.value=opts.calm?0:mix(11);
    scene.fog.near=420-170*mix(9);scene.fog.far=1700-750*mix(9);
  }

  /* ---------- Vehicles ---------- */
  const truckG = (() => { const k = kit(); k.box('#ffffff', 2.5, 2.5, 6, 0, 1.85, 1).box('#ffffff', 2.4, 2, 1.7, 0, 1.4, -3.1).box('#22304a', 2.2, .8, .1, 0, 1.9, -3.96).box('#3a3d44', 2.3, .3, 7.8, 0, .5, 0).box('#120820', 2.52, .3, 6.02, 0, .95, 1).box('#ffffff', 2.3, 2, .06, 0, 1.95, 4.02).box('#120820', .08, 2.2, .08, 0, 1.95, 4.05); for (const s of [-1, 1]) { k.box(GLOW(1, .6, .05), .5, .42, .2, s * .95, 2.95, 4.02).box(GLOW(1, .6, .05), .5, .42, .2, s * .95, .8, 4.02).box(GLOW(1, .6, .05), .16, .3, .5, s * 1.26, 2.8, 0).box(GLOW(1, .6, .05), .16, .3, .5, s * 1.26, 2.8, 3); for (const z of [-2.8, 1.6, 3]) k.cyl('#17181b', .5, .5, .3, s * 1.1, .5, z, 12, [0, 0, 1.571]); } return k.done(); })();
  const vanG = (() => { const k = kit(); k.box('#ffffff', 2, 1.5, 3.3, 0, 1.25, .62).box('#ffffff', 1.9, .85, 1.3, 0, .92, -1.62).box('#22304a', 1.7, .55, .08, 0, 1.62, -1.06).box('#22304a', 1.6, .6, .06, 0, 1.55, 2.29).box('#22304a', 2.03, .5, 1.5, 0, 1.6, -.1).box('#120820', 2.04, .22, 4.4, 0, .5, 0).box('#ffffff', 1.5, .16, .06, 0, .98, 2.3); for (const s of [-1, 1]) { k.box(GLOW(.85, .06, .05), .34, .4, .1, s * .8, 1.05, 2.28); for (const z of [-1.4, 1.4]) k.cyl('#17181b', .4, .4, .26, s * .9, .4, z, 12, [0, 0, 1.571]); } return k.done(); })();
  const vehMat = c => { const m = kartMat.clone(); m.color.set(c); m.onBeforeCompile = kartMat.onBeforeCompile; m.customProgramCacheKey = kartMat.customProgramCacheKey; return m; };
  // One shape for each kind of driver, so you can tell them apart by outline alone. Front is -z
  const wheels = (k, w, r, zs) => { for (const q of [-1, 1]) for (const z of zs) k.cyl('#17181b', r, r, .3, q * (w / 2 - .12), r, z, 12, [0, 0, 1.571]); return k; }, tail = (k, x, y, z, a = .4, b = .45) => { for (const q of [-1, 1]) k.box(GLOW(.9, .06, .05), a, b, .12, q * x, y, z); return k; };
  const SHAPE = {
    truck: () => truckG, van: () => vanG,
    // Checks down the side and a lit sign on the roof
    taxi() { const k = kit().box('#ffc400', 2, .75, 4.5, 0, .85, 0).box('#ffc400', 1.7, .62, 2.3, 0, 1.5, .15).box('#22304a', 1.74, .42, 1.7, 0, 1.52, .15).box('#22304a', 1.45, .42, 2.36, 0, 1.52, .15).box('#120820', 2.02, .2, 4.4, 0, .5, 0); for (let i = 0; i < 9; i++) k.box(i % 2 ? '#120820' : '#ffffff', 2.04, .2, .46, 0, 1 + i % 2 * .001, -1.9 + i * .475); for (let i = 0; i < 5; i++) k.box(i % 2 ? '#ffffff' : '#120820', .3, .22, .05, -.6 + i * .3, .95, 2.27); return tail(wheels(k, 2, .38, [-1.4, 1.4]), .85, 1.02, 2.27, .26, .3).done(); },
    // A low wedge with a wing twice as tall as it needs
    weaver() { const k = kit().box('#ff1fa8', 1.9, .42, 4, 0, .5, 0).box('#ff1fa8', 1.8, .3, 1.6, 0, .8, 1).box('#22304a', 1.3, .34, 1.5, 0, 1.02, .2).box('#ffffff', .3, .02, 4, -.35, .72, 0).box('#ffffff', .3, .02, 4, .35, .72, 0).box('#ff1fa8', 2.3, .1, .6, 0, 1.55, 1.8).box('#ffffff', .1, .5, .7, -1.15, 1.5, 1.8).box('#ffffff', .1, .5, .7, 1.15, 1.5, 1.8); for (const q of [-1, 1]) k.box('#120820', .1, .6, .2, q * .7, 1.2, 1.8).cyl(GLOW(1, .5, .1), .14, .14, .2, q * .3, .5, 2.05, 10, [1.571, 0, 0]); return tail(wheels(k, 2, .4, [-1.3, 1.35]), .72, .82, 1.84, .4, .16).done(); },
    // Twice as tall as anything else
    bus() { const k = kit().box('#f01c24', 2.6, 3.7, 10.5, 0, 2.4, 0).box('#ffffff', 2.64, .22, 10.52, 0, 2.5, 0).box('#ffffff', 2.4, .1, 10, 0, 4.28, 0).box('#120820', 2.62, .25, 10.4, 0, .55, 0); for (const y of [1.75, 3.35]) { for (let i = 0; i < 6; i++) k.box('#9fd8ff', 2.66, .85, 1.2, 0, y, -4 + i * 1.6); k.box('#9fd8ff', 2.1, .85, 10.6, 0, y, 0); } return tail(wheels(k, 2.6, .5, [-3.4, 3]), 1.05, .95, 5.27).done(); },
    // Loose stacks on a flat bed, wider than the wheels
    wagon() { const k = kit().box('#c0392b', 2.6, .3, 6.5, 0, .95, 0).box('#c0392b', .2, 1.6, .2, -1.2, 1.7, -3.1).box('#c0392b', .2, 1.6, .2, 1.2, 1.7, -3.1); for (let y = 0; y < 3; y++) for (let z = 0; z < 4; z++) for (const q of [-1, 1]) if (y < 2 || z % 3) k.box((y + z + (q > 0)) % 2 ? '#ffd84a' : '#f2bb2c', 1.42, .66, 1.42, q * .74 + (y % 2 ? .06 : -.05), 1.45 + y * .7, -2.2 + z * 1.5, [0, (z - y) * .03, 0]).box('#a8641a', 1.44, .67, .08, q * .74 + (y % 2 ? .06 : -.05), 1.45 + y * .7, -2.2 + z * 1.5); for (const z of [-2.1, 2.1]) for (const q of [-1, 1]) k.cyl('#c0392b', .62, .62, .18, q * 1.3, .62, z, 14, [0, 0, 1.571]).cyl('#ffffff', .2, .2, .22, q * 1.3, .62, z, 10, [0, 0, 1.571]); return tail(k, 1.05, .95, 3.28).done(); },
    // A cone as tall as the van
    cone() { const k = kit().box('#ff9ad0', 2.2, .95, 5, 0, .95, 0).box('#ffffff', 2.15, 1.1, 3.7, 0, 1.95, .6).box('#22304a', 1.9, .7, .1, 0, 1.75, -1.28).box('#6fe0d0', 2.2, .5, 1.8, 0, 2, .5).box('#120820', 2.22, .2, 4.8, 0, .5, 0).cone('#d9893a', .85, 1.9, 0, 3.5, .6, 14).ball('#fff3f8', 1, 0, 5, .6, [1, .85, 1], 2).ball('#ff5fa8', .75, 0, 5.75, .6, [1, .8, 1], 2).ball('#e01c30', .3, 0, 6.45, .6, [1, 1, 1], 2); return tail(wheels(k, 2.2, .42, [-1.5, 1.6]), .9, 1.05, 2.53).done(); },
    // On a parade float, looking back at whoever is behind it
    duck() { const k = kit().box('#1fa2ff', 3.4, .7, 4.6, 0, .75, 0).box('#ffffff', 3.44, .2, 4.64, 0, 1, 0).ball('#ffd80a', 1.6, 0, 2.1, -.1, [1, .8, 1.25], 2).ball('#ffd80a', 1.05, 0, 3.6, .5, [1, 1, 1], 2).cone('#ffd80a', .6, 1.3, 0, 2.9, -2, 8).ball('#ff8a1a', .5, 0, 3.4, 1.55, [1.3, .4, 1], 2); for (const q of [-1, 1]) k.ball('#120820', .2, q * .45, 3.95, 1.32, [1, 1.3, .6], 2).ball('#ffffff', .07, q * .45 + .06, 4.05, 1.44, [1, 1, 1], 1).ball('#ffc400', .8, q * 1.45, 2.2, -.2, [.4, .7, 1.3], 2); return tail(wheels(k, 3.2, .4, [-1.5, 1.5]), 1.4, .75, 2.33).done(); },
    // Oncoming: a wall of a face with two huge headlights
    rig() { const k = kit().box('#ff5a00', 2.4, 2.4, 2.2, 0, 1.9, -3.1).box('#ffffff', 2.4, 2.7, 6, 0, 2.05, 1.2).box('#ff5a00', 2.44, .5, 6, 0, 1.7, 1.2).box('#22304a', 2.1, .75, .1, 0, 2.55, -4.22).box('#ffffff', 1.1, .95, .12, 0, 1.45, -4.24).box('#120820', 2.5, .5, .4, 0, .6, -4.25); for (let i = 0; i < 4; i++) k.box('#120820', 1, .09, .14, 0, 1.15 + i * .2, -4.26); for (let i = 0; i < 5; i++) k.box(i % 2 ? '#120820' : '#ffe11a', .5, .4, .06, -1 + i * .5, .62, -4.47); for (const q of [-1, 1]) k.cyl('#ffffff', .52, .52, .16, q * .82, 1.45, -4.24, 20, [1.571, 0, 0]).cyl(GLOW(1, .98, .8), .44, .44, .2, q * .82, 1.45, -4.26, 20, [1.571, 0, 0]).cyl('#c8ccd8', .13, .13, 2.4, q * 1.3, 2.6, -1.95, 8); for (const x of [-.8, 0, .8]) k.box(GLOW(1, .6, .05), .3, .2, .2, x, 3.2, -4.1); return tail(wheels(k, 2.4, .5, [-3, 1.8, 3.2]), .95, .95, 4.22).done(); }
  };
  const shapes = {}, white = vehMat('#ffffff'), glare = new T.MeshBasicMaterial({ map: canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(.3, 'rgba(255,240,170,.5)'); g.addColorStop(1, 'rgba(255,240,170,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }, false), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false });
  // The big yellow arrow that pops up before anyone changes lane
  const arrowM = [-1, 1].map(d => new T.MeshBasicMaterial({ map: arrow(d), side: T.DoubleSide, fog: false })), arrowG = new T.PlaneGeometry(1, 1), taxiM = new T.MeshBasicMaterial({ map: canvasTex(256, 96, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#120820'; x.font = '400 88px "Racing Sans One",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TAXI', w / 2, h / 2 + 5); }, false), side: T.DoubleSide });
  const stopHousing = new T.BoxGeometry(.66, .4, .09);
  const stopTrim = new T.MeshBasicMaterial({ color: '#190b20' });
  const stopLens = new T.BoxGeometry(.5, .23, .08);
  const stopLight = new T.MeshBasicMaterial({ color: '#fff0af' });
  const makeCar = c => {
    const g = new T.Group(), m = new T.Mesh(shapes[c.kind] ||= SHAPE[c.kind](), c.kind === 'van' ? vehMat(PAINTS[c.id % PAINTS.length]) : white), sh = shadow(c.w * 1.4, c.l * 1.15), u = g.userData = { m, hop: 0, vy: 0, rock: 0, up: 0, x: c.x, yaw: 0, l: c.l }; g.add(m, sh); m.rotation.order = 'YXZ';
    if (c.x1 !== undefined && (c.kind === 'weaver' || c.kind === 'bus')) { const b = u.board = new T.Mesh(arrowG, arrowM[0]); b.userData.size = c.kind === 'bus' ? 3.6 : 2.6; b.position.set(0, c.kind === 'bus' ? 5.2 : 2.6, c.kind === 'bus' ? 5.3 : .9); b.visible = false; g.add(b); }
    if (u.board || c.kind === 'taxi') {
      u.lamps = new T.Group();
      for (const side of [-1, 1]) {
        const lamp = new T.Mesh(stopLens, stopLight);
        const housing = new T.Mesh(stopHousing, stopTrim);
        housing.position.set(side * (c.w / 2 - .39), c.kind === 'bus' ? .96 : .69, c.l / 2 + .05);
        m.add(housing);
        lamp.position.copy(housing.position);
        lamp.position.z += .08;
        u.lamps.add(lamp);
      }
      m.add(u.lamps);
    }
    if (c.kind === 'taxi') { const t = new T.Mesh(arrowG, taxiM); t.scale.set(1.5, .56, 1); t.position.set(0, 2.1, .2); m.add(t); }
    if (c.kind === 'rig') { for (const q of [-1, 1]) { const h = new T.Mesh(arrowG, glare); h.scale.set(4.2, 4.2, 1); h.position.set(q * .82, 1.45, 4.5); g.add(h); } }
    g.matrixAutoUpdate = false; scene.add(g); return g;
  };

  /* ---------- The stretching driver ---------- */
  const N = CrashSim.N, S = CrashSim.CFG.S, SEAT = [[0, 1.17, 0], [0, .55, 0], [0, 0, 0], [-.27, .56, 0], [.27, .56, 0], [-.56, .5, .1], [.56, .5, .1], [-.8, .55, .3], [.8, .55, .3], [-.18, -.2, .42], [.18, -.2, .42], [-.2, -.62, .5], [.2, -.62, .5], [0, .35, -.75]].map(q => [q[0] * S, q[1] * S + .86, q[2] * S]);
  const BONES = [[3, 5, 'arm', .29, 0], [4, 6, 'arm', .29, 0], [5, 7, 'hand', .3, 0], [6, 8, 'hand', .3, 0], [2, 9, 'thigh', .46, -.13], [2, 10, 'thigh', .46, .13], [9, 11, 'shin', .43, 0], [10, 12, 'shin', .43, 0]];
  const a1 = V(), a2 = V(), a3 = V(), bx = V(), by = V(), bz = V(), MM = new T.Matrix4();
  function makeBody(name) {
    const g = new T.Group(), z = zoo(name), q = env.ZOO[name], limbs = q.limbs(q), eye = { value: new T.Vector2(1, 1) }, ear = { value: V() }, mat = kartMat.clone(), mesh = {}, add = geo => { const m = new T.Mesh(geo, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; g.add(m); return m; };
    // Eyes bulge and ears trail: the head's points are labelled in fursona.js
    mat.onBeforeCompile = s => { kartMat.onBeforeCompile(s); s.uniforms.eyeK = eye; s.uniforms.earV = ear; s.vertexShader = 'attribute float part;uniform vec2 eyeK;uniform vec3 earV;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
if(part>.5&&part<2.5){vec3 c=vec3(part<1.5?-.255:.255,.595,-.5);transformed=c+(transformed-c)*vec3(eyeK.x,eyeK.y,1.+(max(eyeK.x,eyeK.y)-1.)*1.5);}
else if(part>2.5){vec3 c=vec3(part<3.5?-.4:.4,.8,.02);float w=smoothstep(.05,1.,length(position-c));transformed+=earV*w*w;}`); }; mat.customProgramCacheKey = () => 'gumdriver';
    mesh.body = add(q.body(q)); mesh.head = add(z.head); mesh.tail = add(z.tail); mesh.limbs = BONES.map(b => add(limbs[b[2]])); const sh = shadow(1.5, 1.5); sh.matrixAutoUpdate = false; g.add(sh); scene.add(g); g.visible = false;
    // A white ring on the road under the driver, so you can tell how high they are and where they will come down
    const spot = [[.95, 1.75, '#120820'], [1.1, 1.6, '#ffffff']].map(([a, b, c], i) => { const m = new T.Mesh(new T.RingGeometry(a, b, 32), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -3 - i, polygonOffsetUnits: -3 - i })); m.matrixAutoUpdate = false; m.frustumCulled = false; g.add(m); return m; });
    const P = Array.from({ length: N }, () => V()), seg = (m, a, b, L0, thick = 1) => { by.subVectors(b, a); const l = by.length() || .001; by.multiplyScalar(1 / l); bx.set(1, 0, 0).addScaledVector(by, -by.x); if (bx.lengthSq() < .02) bx.set(0, 0, 1).addScaledVector(by, -by.z); bx.normalize(); bz.crossVectors(bx, by); const k = l / (L0 * S), w = S * clamp(1 / Math.sqrt(k), .6, 1.5) * thick; m.matrix.makeBasis(bx.multiplyScalar(w), by.multiplyScalar(k * S), bz.multiplyScalar(w)).setPosition(a); };
    let vy = 0, py = 0;
    return { g, P, forget() { scene.remove(g); g.traverse(o => o.isMesh && o.geometry !== z.head && o.geometry !== z.tail && o.geometry.dispose()); },
      // X: 14 points as along, across and up from (s0, x0). pinch: how flat each part is
      pose(X, s0, x0, pinch, stretch, wide = 0, shut = 0) {
        for (let i = 0; i < N; i++) { put(p, s0 + X[i * 3 + 2], x0 + X[i * 3], X[i * 3 + 1], F); P[i].set(F.x, F.y, F.z); }
        a1.subVectors(P[1], P[2]); const l = a1.length() || .001, k = clamp(l / (.55 * S), .4, 2.2), w = S * clamp(1 / Math.sqrt(k), .62, 1.5); a1.multiplyScalar(1 / l); a2.subVectors(P[4], P[3]); a2.addScaledVector(a1, -a2.dot(a1)); if (a2.lengthSq() < 1e-4) a2.set(1, 0, 0); a2.normalize(); a3.crossVectors(a2, a1);
        mesh.body.matrix.makeBasis(bx.copy(a2).multiplyScalar(w), by.copy(a1).multiplyScalar(k * S), bz.copy(a3).multiplyScalar(w)).setPosition(P[2]); mesh.tail.matrix.copy(mesh.body.matrix).setPosition(P[2]);
        const hp = clamp(1 - pinch[0] * .75, .45, 1), hw = 1 / Math.sqrt(hp), up = bz.subVectors(P[0], P[1]).normalize().clone(), hx = a2.clone().addScaledVector(up, -a2.dot(up)).normalize(), hz = V().crossVectors(hx, up); mesh.head.matrix.makeBasis(hx.multiplyScalar(S * hw * 1.05), up.clone().multiplyScalar(S * hp * 1.05), hz.multiplyScalar(S * hw * 1.05)).setPosition(a1.copy(P[0]).addScaledVector(up, -.5 * S * hp));
        const v = X[1] - py; py = X[1]; vy += (clamp(-v * 6, -1, 1) - vy) * .3; ear.value.set(0, clamp(vy, -.8, .5), .45 + stretch * .2); { const e = 1 + stretch * .55 + wide * .5; eye.value.set(lerp(e, 1.25, shut), lerp(e, .1, shut)); }
        BONES.forEach(([i, j, , L0, off], n) => { a1.copy(P[i]); if (off) a1.addScaledVector(a2, off * S); seg(mesh.limbs[n], a1, P[j], L0, 1 + .5 * (pinch[j] || 0)); });
        put(p, s0 + X[8], x0 + X[6], .07, F); const h = clamp(1.5 - X[7] * .16, .5, 1.4); sh.matrix.copy(basis(F)).multiply(MM.makeRotationX(-Math.PI / 2)).scale(V(h, h, 1)).setPosition(F.x, F.y, F.z);
        const big = clamp((X[7] - 1) / 2, 0, 1); spot.forEach((m, i) => { m.visible = big > .02; m.matrix.copy(sh.matrix).scale(V(big / h, big / h, 1)).setPosition(F.x + F.ux * (.03 + i * .03), F.y + F.uy * (.03 + i * .03), F.z + F.uz * (.03 + i * .03)); });
      } };
  }

  /* ---------- Karts ---------- */
  // A lighter copy of a shape for when it is far off: points in the same small cube become one
  const lite = new Map(), lighter = g => {
    if (lite.has(g)) return lite.get(g); const P = g.attributes.position, n = P.count, ix = g.index, m = ix ? ix.count : n, C = .085, cell = new Map(), rep = new Uint32Array(n), I = [];
    for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) / C) + ',' + Math.round(P.getY(i) / C) + ',' + Math.round(P.getZ(i) / C); if (!cell.has(k)) cell.set(k, i); rep[i] = cell.get(k); }
    for (let i = 0; i < m; i += 3) { const [a, b, c] = [0, 1, 2].map(q => rep[ix ? ix.getX(i + q) : i + q]); if (a !== b && b !== c && a !== c) I.push(a, b, c); }
    const o = new T.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(I); o.boundingSphere = g.boundingSphere; lite.set(g, o); return o;
  };
  const detail = (A, near) => { if (A.near === near) return; A.near = near; for (const [m, g] of A.heavy) m.geometry = near ? g : lighter(g); };
  let race = null, actors = [], cars = [];
  const fleet = env.fleet, panels = makePanels(T);
  let selected = 'rally';
  function fitKart(A) {
    const name = A.r.id ? fleet.shells[A.r.id % 4] : selected;
    const body = A.u.body;
    if (A.shell) { panels.release(A.shell); body.remove(A.shell); }
    A.shell = fleet.mesh(name);
    body.children[0].visible = !A.shell;
    if (A.shell) body.add(A.shell);
  }
  function setKart(name) {
    selected = name;
    if (actors.length) fitKart(actors[0]);
  }
  function fitFleet() {
    for (const A of actors) {
      fitKart(A);
      for (const [i,name] of [[4,'rim'],[5,'shock']]) {
        const b = A.bits[i], a = fleet.assets[name];
        if (!a || b.m.name) continue;
        b.m.geometry.dispose();
        b.m.geometry = a.geo;
        b.m.material = a.mat;
        b.m.name = 'Fleet ' + name;
      }
    }
    for (const [i,g] of cars.entries()) {
      const u = g.userData, name = fleet.traffic[race.cars[i].kind];
      if (!fleet.assets[name] || u.fine) continue;
      u.fine = fleet.assets[name];
      u.base = {geo:u.m.geometry,mat:u.m.material};
      u.m.name = 'Fleet ' + name;
      if (name === 'wagon') {
        u.cargo = new T.Group();
        for (const [type,z] of [['hay',.15],['crate',1.28],['hay',2.38]]) {
          const item = fleet.mesh(type);
          if (!item) continue;
          item.rotation.y = Math.PI / 2;
          item.position.set(0,1.38 + fleet.assets[type].h/2,z);
          u.cargo.add(item);
        }
        u.m.add(u.cargo);
      }
    }
  }
  fleet.ready.then(() => {
    fitFleet();
    if (course !== 'full') return;
    // Stage-specific clusters, oriented toward the road and kept outside all decks.
    const places = ['bait','produce','shelter','switch','pod'];
    places.forEach((name,i) => {
      const a = fleet.assets[name];
      if (!a) return;
      for (const [offset,side] of [[340,-1],[1160,1],[2420,-1]]) {
        const s = p.stages[i].s + offset;
        if (s >= p.finish) continue;
        const o = put(p,s,side*34,0,{});
        for (let j=0;j<p.N;j+=2) {
          if (Math.hypot(o.x-p.x[j],o.z-p.z[j]) < p.hw[j]+14) { o.blocked=true; break; }
        }
        if (o.blocked) continue;
        const m = fleet.mesh(name);
        const y = name === 'pod' ? o.y+14 : hAtAny(o.x,o.z)+a.h/2-.35;
        m.position.set(o.x,y,o.z);
        m.rotation.y = Math.atan2(-side*o.rx,-side*o.rz);
        m.userData.road = 1;
        scene.add(m);
      }
    });
  });
  const QF = new T.Quaternion(), QK = new T.Quaternion(), looseWheel = new T.CylinderGeometry(.5, .5, .5, 14);
  function makeActor(r, name) {
    const g = new T.Group(), k = makeKart(name), u = k.userData; k.scale.setScalar(KART); k.traverse(o => { if (o.material === propMat) o.material = kartMat; }); g.add(k); const sh = shadow(2, 3.8); g.add(sh); scene.add(g);
    if (r.id) k.add(new T.Mesh(kit().box('#15171c', 1.96, .86, .06, 0, .78, 1.5).box('#ffd800', 1.8, .7, .08, 0, .78, 1.53).done(), kartMat));
    const ring = new T.Group(); for (const [a, b, c, y] of [[2.0, 2.7, '#120820', .05], [2.12, 2.58, '#ffffff', .07]]) { const m = new T.Mesh(new T.RingGeometry(a, b, 36), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.rotation.x = -1.571; m.position.y = y; ring.add(m); } g.add(ring);
    const wheels = u.wheels.map((w, i) => { const m = new T.Mesh(w.children[0].geometry, kartMat); m.scale.setScalar(KART * 1.06); m.visible = false; scene.add(m); return m; });
    // What flies off in a crash: the armor, in this kart's colour, and the steering wheel, which the driver does not let go of
    const paint = new T.MeshLambertMaterial({ color: r.id ? PAINT[(r.id - 1) % PAINT.length] : '#ff3a2a' }), dark = new T.MeshLambertMaterial({ color: '#22242c' }), bits = [[1.5, .4, .12], [1.5, .4, .12], [.12, .4, 1.3], [.12, .4, 1.3], [.8, .1, .9], [.5, .3, .5]].map((q, i) => { const m = new T.Mesh(new T.BoxGeometry(...q), i < 5 ? paint : dark); m.visible = false; scene.add(m); return { m, on: 0, r: V() }; }), wheel = { m: new T.Mesh(new T.TorusGeometry(.3, .07, 8, 18), dark), on: 0, r: V() }; wheel.m.visible = false; scene.add(wheel.m); bits.push(wheel);
    // Pool cargo with the crash pieces. It only comes loose on a delivery vehicle hit.
    const cargo = [];
    const heavy = []; k.traverse(o => { if (o.isMesh && o !== u.body.children[0] && o.geometry.attributes.position.count > 1500) heavy.push([o, o.geometry]); });
    if (r.id) { const t = canvasTex(256, 96, (x, w, h) => { x.fillStyle = '#ffd800'; x.fillRect(0, 0, w, h); x.fillStyle = '#120820'; x.font = '400 88px "Racing Sans One",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(r.name.toUpperCase(), w / 2, h / 2 + 6); }, false), m = new T.Mesh(new T.PlaneGeometry(1.86, .74), new T.MeshBasicMaterial({ map: t })); m.position.set(0, .78, 1.58); k.add(m); }
    return { r, g, k, u, heavy, cargo, near: true, sh, ring, wheels, bits, wheel, prints: [], flat: new Float32Array(N), shut: 0, punch: 0, drop: 0, T: 0, body: makeBody(name), squash: 0, lean: 0, cam: V(), look: V(), up: V(0, 1, 0), mix: 0, focus: null, fov: 64, forget() { scene.remove(g); wheels.forEach(w => scene.remove(w)); for (const b of bits) scene.remove(b.m); for (const q of this.prints) q.parent?.remove(q); this.body.forget(); } };
  }
  const PAINT = ['#1fa2ff', '#ff6ad5', '#35c43a', '#8a4bff', '#ff8a1a'];
  // Loose pieces keep crash time while the crash is on screen, so they hang in the air with the driver
  function toss(A, b, s, x, y, vs, vx, vy) { Object.assign(b, { on: 3, s, x, y, vs, vx, vy, w: 6 + Math.random() * 14 }); b.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); b.m.visible = true; }
  function fall(A, d) { for (const b of A.bits) if (b.on > 0) { b.on -= d; b.vy -= 26 * d; b.s += b.vs * d; b.x += b.vx * d; b.y += b.vy * d; at(p, b.s, F); const lim = F.hw + HX - .3; if (Math.abs(b.x) > lim) { b.x = Math.sign(b.x) * lim; b.vx *= -.6; } if (b.y < (b.radius || .15)) { b.y = b.radius || .15; b.vy = Math.abs(b.vy) * .5; b.vs *= .8; b.vx *= .8; b.w *= .6; } b.r.x += b.w * d; b.r.y += b.w * .7 * d; put(p, b.s, b.x, b.y, F); b.m.position.set(F.x, F.y, F.z); b.m.rotation.set(b.r.x, b.r.y, b.r.z); b.m.scale.setScalar(Math.min(1, b.on * 3)); if (b.on <= 0) b.m.visible = false; } }
  function spill(A, id, s, x, v) {
    const car = cars[id], kind = race.cars[id]?.kind;
    if (!car || car.userData.spilled || !['wagon','cone','van'].includes(kind)) return;
    car.userData.spilled = true;
    const types = kind === 'wagon' ? ['hay','crate','hay'] : kind === 'cone' ? ['cooler','cooler'] : ['crate','crate'];
    types.forEach((name,i) => {
      if (!fleet.assets[name]) return;
      let b = A.cargo[i];
      if (!b) {
        b = {m:fleet.mesh(name),r:V(),on:0,cargo:true};
        scene.add(b.m); A.bits.push(b); A.cargo[i]=b;
      }
      b.m.geometry=fleet.assets[name].geo;
      b.m.material=fleet.assets[name].mat;
      b.m.name='Fleet '+name;
      b.radius=fleet.assets[name].h/2;
      toss(A,b,s-i*.4,x,Math.max(1.4,b.radius),v*.48,(i-1)*5+1,6+i*1.5);
    });
  }
  // The shape of the driver, left behind on whatever they flew into
  const inkM = new T.MeshBasicMaterial({ color: '#120820', side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  function print(A, b, f, T_) {
    const bx_ = b.x, by_ = b.y, z = b.z + b.vz * T_, q = []; if (f[5] > z - b.hz + .5) return; // only from the front
    const P2 = []; for (let i = 0; i < N; i++) P2.push([clamp(f[i * 3] - bx_, -b.hx + .1, b.hx - .1), clamp(f[i * 3 + 1] - by_, -b.hy + .1, b.hy - .1)]);
    const disc = (i, rad) => { for (let k = 0; k < 14; k++) { const a = k * .4488, c = a + .4488, [x, y] = P2[i]; q.push(x, y, 0, x + Math.cos(a) * rad, y + Math.sin(a) * rad, 0, x + Math.cos(c) * rad, y + Math.sin(c) * rad, 0); } }, bar = (i, j, w) => { const [x, y] = P2[i], [u, v] = P2[j], l = Math.hypot(u - x, v - y) || 1, a = -(v - y) / l * w, c = (u - x) / l * w; q.push(x + a, y + c, 0, x - a, y - c, 0, u + a, v + c, 0, u + a, v + c, 0, x - a, y - c, 0, u - a, v - c, 0); };
    disc(0, .42); disc(1, .3); disc(2, .3); for (const i of [7, 8, 11, 12]) disc(i, .17); bar(0, 2, .24); for (const [i, j] of [[3, 5], [4, 6], [5, 7], [6, 8], [2, 9], [2, 10], [9, 11], [10, 12]]) bar(i, j, .13);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q, 3)); const m = new T.Mesh(g, inkM); let home;
    if (b.car !== undefined) { home = cars[b.car]; m.position.set(0, by_, b.hz + .06); } else { home = new T.Group(); const w = boards[b.board]; put(p, w.s, bx_ + A.r.crash.x, by_, F); home.applyMatrix4(basis(F).setPosition(F.x, F.y, F.z)); scene.add(home); m.position.z = b.hz + .05; }
    m.userData.road = 1; home.add(m); A.prints.push(m);
  }
  const seated = (A, on) => { A.u.torso.visible = A.u.head.visible = A.u.tail.visible = on; A.u.wheels.forEach(w => w.visible = on); A.wheels.forEach(w => w.visible = !on); A.body.g.visible = !on; };
  const X0 = new Float32Array(N * 3), PIN = new Float32Array(N);
  // Between two recorded moments of the crash
  function frameOf(c) { const f = clamp((c.T || 0) * 120 - 1, 0, c.rec.length - 1), i = f | 0, t = f - i, a = c.rec[i], b = c.rec[Math.min(c.rec.length - 1, i + 1)], o = frameOf.o; for (let k = 0; k < a.length; k++) o[k] = a[k] + (b[k] - a[k]) * t; return o; }
  frameOf.o = new Float32Array(N * 3 + 7 + 12 + N);
  // The steering wheel stays in the driver's hands until something knocks it out of them
  function grip(A) { const a = A.body.P[7], b = A.body.P[8], m = A.wheel.m; A.wheel.on = -1; m.visible = true; m.position.copy(a).add(b).multiplyScalar(.5); m.scale.setScalar(1.15); m.lookAt(A.body.P[1]); }
  function poseActor(A, dt, time) {
    panels.sync(A.shell || A.u.body.children[0], A.r.dents);
    const r = A.r, P = r.P, c = r.crash; A.squash *= Math.exp(-dt * 7);
    if (c) {
      const t = c.k / 120, hold = Race.SET.hold, s0 = race.base(c), from = c.w.kind === 'back' ? c.s + c.w.vf * Math.min(t, hold) : c.s; seated(A, false); A.ring.visible = false; A.sh.visible = false;
      if (!c.rec || !c.rec.length || t <= hold) { // stuck like gum: the kart has stopped, the driver has not
        const e = 1 - (1 - clamp(t / hold, 0, 1)) ** 2.2, aim = c.aim; for (let i = 0; i < N; i++) { const w = [1, .62, .1, .6, .6, .5, .5, .12, .12, .1, .1, .02, .02, .35][i], q = SEAT[i]; const kick = i > 8 ? Math.sin(time * 34 + i * 2) * .16 * e : 0; X0[i * 3] = q[0] + aim * e * w * 1.05; X0[i * 3 + 1] = q[1] + e * w * .6 + Math.sin(time * 60 + i) * .035 * e + kick; X0[i * 3 + 2] = q[2] + e * w * 2.5; } PIN.fill(0); A.flat.fill(0); A.T = 0; A.loose = 0;
        A.body.pose(X0, from, c.x, PIN, e, .4 * e); grip(A, from, c.x); at(p, from, F); put(p, from, c.x, 0, F); A.g.matrixAutoUpdate = true; A.g.quaternion.setFromRotationMatrix(basis(F)); A.g.position.set(F.x, F.y, F.z); A.k.position.set(0, 0, 0); A.k.quaternion.set(0, 0, 0, 1); A.k.scale.setScalar(KART);
        const recoil=Math.sin(Math.PI*e)*clamp(c.w.closing/26,0,1);
        A.u.body.rotation.set(c.w.kind==='back' ? -.15*recoil : 0,0,(c.w.n?.[0] || 0)*.12*recoil);
        A.u.body.position.y = -.12*recoil;
        A.wheels.forEach((w, i) => { w.visible = false; A.u.wheels[i].visible = true; }); A.stretch = e; A.at = { s: from + X0[5] * .6, x: c.x + X0[3] * .7, y: 1.2 };
      } else {
        const f = frameOf(c), T_ = c.T || 0; const dT = Math.max(0, T_ - A.T); A.T = T_; for (let i = 0; i < N; i++) PIN[i] = A.flat[i] = Math.max(Math.min(.95, f[61 + i] * 1.5), A.flat[i] * Math.exp(-dT * 16)); let st = 0;
        if (!A.loose) {
          if (c.w.car) spill(A,c.w.car.id,s0,c.x,c.v);
          A.loose = 1; const v = c.v; A.bits.forEach((b, i) => b !== A.wheel && !b.cargo && toss(A, b, s0 + (i < 1 ? 1.4 : i < 2 ? -1.4 : 0), c.x + (i === 2 ? -.9 : i === 3 ? .9 : 0), .7, v * (.15 + Math.random() * .4), (Math.random() - .5) * 14 + (c.w.n?.[0] || 0) * 6, 5 + Math.random() * 9)); }
        A.shut = Math.max(0, A.shut - dt * 3.2); const wide = c.next - T_ < .14 ? 1 : .35; fall(A, c.paid ? dt : dT); for (const [a, b] of [[0, 1], [1, 2]]) st = Math.max(st, Math.hypot(f[a * 3] - f[b * 3], f[a * 3 + 1] - f[b * 3 + 1], f[a * 3 + 2] - f[b * 3 + 2]) / (.58 * S) - 1); A.stretch = clamp(st, 0, 1); A.body.pose(f, s0, c.x, PIN, A.stretch, wide, smooth(A.shut * 1.6)); if (A.wheel.on < 0) grip(A, s0, c.x);
        put(p, s0 + f[44], c.x + f[42], f[43], F); QF.setFromRotationMatrix(basis(F)); QK.set(-f[45], -f[46], f[47], f[48]).normalize(); A.g.quaternion.copy(QF).multiply(QK); A.g.position.set(F.x, F.y, F.z); A.k.position.set(0, -.42, 0); A.k.scale.setScalar(KART);
        A.wheels.forEach((w, i) => { put(p, s0 + f[51 + i * 3], c.x + f[49 + i * 3], f[50 + i * 3], F); w.position.set(F.x, F.y, F.z); w.quaternion.copy(QF).multiply(QK.setFromEuler(new T.Euler(T_ * 26 * (1 + i * .2), i * 1.4 + T_ * 7, T_ * 9))); A.u.wheels[i].visible = false; w.visible = true; });
        A.at = { s: s0 + f[5], x: c.x + (f[3] + f[6]) / 2, y: (f[4] + f[7]) / 2 };
      }
      return;
    }
    if (dt > 0) fall(A, dt); if (A.wheel.on < 0) { A.wheel.on = 0; A.wheel.m.visible = false; }
    A.drop = Math.max(0, A.drop - dt * 3.4); if (A.drop > 0) A.fell = 1; else if (A.fell) { A.fell = 0; A.squash = 1.3; }
    seated(A, true); A.sh.visible = true; A.at = null; put(p, P.s, P.x, (1 - (1 - A.drop) ** 2) * 2.6, F); const slip = P.drift ? P.drift * P.b : 0; A.slip = lerp(A.slip || 0, slip, Math.min(1, dt * 9)); A.lean = lerp(A.lean, P.st, Math.min(1, dt * 8));
    A.g.position.set(F.x, F.y, F.z); A.g.quaternion.setFromRotationMatrix(basis(F, -(P.h + A.slip + P.st * .03) + (r.loose > 0 ? Math.sin(r.loose * 9) * .55 : 0) + (r.wob ? Math.sin(time * 22) * .16 : 0)));
    A.k.position.set(0, 0, 0); A.k.quaternion.set(0, 0, 0, 1); const q = A.squash; A.k.scale.setScalar(KART);
    // The wheels stay on the road. Only the sprung chassis carries the driver.
    A.u.body.rotation.set(P.pitch, 0, P.roll + (r.wob ? -r.wob.dir * .22 : 0));
    A.u.body.position.y = P.heave / KART - .09 * q;
    wag(A.k, P.st + slip * .8, P.v, dt, time, r.id * 7); A.g.visible = r.safe <= 0 || Math.floor(time * 12) % 3 > 0; A.ring.visible = r.safe > 0; A.ring.scale.setScalar(.75 + .25 * clamp(r.safe / Race.SET.safe, 0, 1));
  }
  // Traffic, as this viewer sees it: during their own crash, the vehicles in the crash move in its slowed second
  function poseCars(v, dt, time) {
    const c = v.crash, own = c?.sc && c.k / 120 > Race.SET.hold ? c.sc.boxes : null, s0 = c ? race.base(c) : 0;
    cars.forEach((g, i) => {
      const q = race.cars[i], b = own?.find(b => b.car === q.id), stuck = !b && c?.w.car === q && q.v < 0, tell = b && c.paid ? smooth(1 - (c.away - c.k / 120) / Race.SET.tell) : 0, zip = b && Math.abs(q.x - c.bx) > 2.4 ? tell : 0, X = b ? lerp(b.x + c.x, q.x, zip) : q.x, s = b ? lerp(s0 + b.z + b.vz * (c.T || 0), race.posOf(q), zip) : stuck ? c.s + (q.l + Race.KART.l) / 2 + c.w.vf * Math.min(c.k / 120, Race.SET.hold) : race.posOf(q), u = g.userData;
      g.visible = s > 5 && s < p.len - 10 && Math.abs(s - v.P.s) < 900; if (!g.visible) { u.seen = 0; return; } put(p, s, X, u.hop = Math.max(0, u.hop + u.vy * dt), F); g.matrix.copy(basis(F)).setPosition(F.x, F.y, F.z);
      if (u.fine) {
        const close = Math.abs(s-v.P.s) < 155;
        const model = close ? u.fine : u.base;
        u.m.geometry = model.geo;
        u.m.material = model.mat;
        if (close) panels.sync(u.m,q.dents,true);
        if (u.cargo) u.cargo.visible = close && !u.spilled;
      }
      // Hit by a flying driver: it hops, rocks and settles
      if (dt > 0) { u.vy = u.hop > 0 ? u.vy - 26 * dt : Math.max(0, u.vy); u.rock *= Math.exp(-dt * 2.4); }
      // Leaning into it: how fast it is moving across the road turns and tips it
      const side = u.seen && dt > 0 ? clamp((X - u.x) / dt, -9, 9) : 0; u.seen = 1; if (dt > 0) { u.x = X; u.yaw += (side - u.yaw) * Math.min(1, dt * 8); } const Y = q.kind === 'rig' ? Math.PI : 0;
      if (q.kind === 'duck') { u.m.rotation.set(Math.sin(time * 2.1) * .03, -u.yaw * .05 + Math.sin(time * 1.3) * .1, Math.sin(time * 2.6) * .07); u.m.position.y = Math.abs(Math.sin(time * 2.6)) * .12; }
      else if (q.kind === 'wagon') u.m.rotation.set(0, -u.yaw * .05, Math.sin(time * 1.9 + q.id) * .045 + u.yaw * .04); else if (q.kind === 'taxi') u.m.rotation.set((20 - q.v) * .012, 0, Math.sin(time * 9 + q.id) * .008); else u.m.rotation.set(0, Y - u.yaw * .055, u.yaw * (q.kind === 'bus' ? .03 : .02));
      if (u.lamps) u.lamps.visible = q.yielding || (q.kind === 'taxi' && q.v < u.lastSpeed);
      if (dt > 0) u.lastSpeed = q.v;
      if (u.rock > .004) { u.m.rotation.z += Math.sin(time * 17) * u.rock; u.m.rotation.x += Math.cos(time * 14) * u.rock * .5; }
      const B = u.board; if (B) { u.up += ((q.sig ? 1 : 0) - u.up) * Math.min(1, dt * 14); B.visible = u.up > .03; if (B.visible) { if (q.sig) B.material = arrowM[q.sig > 0 ? 1 : 0]; const z = B.userData.size * u.up * (1 + .12 * Math.sin(time * 14)); B.scale.set(z, z, 1); } }
    });
    for (const A of actors) if (A.r !== v && !A.r.crash) { const b = own?.find(b => b.racer === A.r.id); if (b) { put(p, s0 + b.z + b.vz * (c.T || 0), b.x + c.x, 0, F); A.g.position.set(F.x, F.y, F.z); A.shifted = 1; } }
  }

  /* ---------- Cameras ---------- */
  const e1 = V(), e2 = V(), e3 = V(), u1 = V(), UP = V(0, 1, 0);
  function chase(A, s, x, v, o, l, u, back = 7, high = 3.5) {
    put(p, Math.max(1, s - back), x * .86, high, F); o.set(F.x, F.y, F.z); put(p, s + clamp(v * .42, 13, 34), x * .5, .9, F); l.set(F.x, F.y, F.z); at(p, s, F); const calm = opts.calm, most = calm ? 6 : 20, roll = clamp(F.bank * 57.3 * (calm ? .25 : .6), -most, most) / 57.3; u.set(F.rx, 0, F.rz).normalize().multiplyScalar(Math.sin(roll)).addScaledVector(UP, Math.cos(roll));
  }
  const opts = { calm: false, shake: true, crash: 'full' };
  let shake = 0;
  const inv = new T.Matrix4();
  function aim(A, dt, box) {
    const r = A.r, P = r.P, c = r.crash, k = opts.calm ? 0 : opts.shake ? 1 : 0; let want = 0, s = P.s, v = P.v;
    if (c) { const t = c.k / 120, away = c.away || 3, view = opts.crash === 'full' ? c.away ? away - .3 : 99 : opts.crash === 'short' ? 1.9 : 0; want = t < view || c.dead && opts.crash !== 'off' ? 1 : 0; s = P.s; v = c.v * .75; if (want && A.mix < .02) A.focus = null; }
    A.mix = want > A.mix ? Math.min(want, A.mix + dt * 5) : Math.max(want, A.mix - dt * 3.2);
    const boost = r.boosting ? 1 : 0, back = 6.6 + v / 82 * .9 + (A.pull = lerp(A.pull || 0, boost * .8, Math.min(1, dt * 4))); chase(A, s, c ? clamp(c.x, -4, 4) : P.x, v, e1, e2, u1, back);
    // Let the chase rig swing outside a slide, with a slower return to center.
    // Keep the horizon steady and leave the crash and calm cameras alone.
    const slip = c || opts.calm ? 0 : clamp(A.slip || 0, -.7, .7);
    A.swing = lerp(A.swing || 0, slip, 1 - Math.exp(-dt * (slip ? 7 : 4)));
    if (!opts.calm && !c && A.mix === 0) {
      at(p, s, F);
      const right = a1.set(F.rx, F.ry, F.rz);
      e1.addScaledVector(right, -1.7 * A.swing);
      e2.addScaledVector(right, 3 * A.swing);
    }
    let fov = lerp(60, 70, clamp(v / 82, 0, 1)) + A.pull * 4;
    if (A.mix > 0 && A.at) {
      const q = A.at, f = A.focus ||= { s: q.s, x: q.x, y: q.y }, g = Math.min(1, dt * 20); f.s += (q.s - f.s) * g; f.x += (q.x - f.x) * g; f.y += (q.y - f.y) * g; const m = smooth(A.mix);
      // Pick the open side once. A bouncing driver crossing the center line
      // must not flip the camera across the road in a single frame.
      f.side ??= c.x > 0 ? -1 : 1;
      const film = opts.calm || opts.crash !== 'full' ? 0 : clamp(c.w.closing / 40, 0, 1);
      const age = c.k / Race.HZ;
      const flight = smooth((age - Race.SET.hold) / 1.35);
      const reveal = film * flight * (1 - smooth((age - 2.2) / 2));
      const side = f.side, arc = reveal * .63;
      at(p, f.s, F); { const up = clamp((f.y - 2) / 6, 0, 1); put(p, Math.max(1, f.s - (5 + up * 1.6) * Math.cos(arc)), clamp(f.x + side * (3.1 - up + 5 * Math.sin(arc)), -F.hw, F.hw), Math.max(1.3, f.y * (.5 + up * .32) + 1.5 + reveal * 1.6), F); } e3.set(F.x, F.y, F.z); e1.lerp(e3, m); put(p, f.s + .3, f.x, f.y + .15, F); e3.set(F.x, F.y, F.z); e2.lerp(e3, m); A.punch *= Math.exp(-dt * 7); fov = lerp(fov, 52 + reveal * 9 - A.punch * (opts.calm ? 0 : 9), m);
    }
    if (!A.look.lengthSq()) A.look.copy(e2); const lag = A.mix > 0 ? 1 : Math.min(1, dt * 16); A.look.lerp(e2, lag); A.up.lerp(u1, Math.min(1, dt * 5)).normalize();
    const tall = box.w / box.h < 1 ? 14 : 0; A.fov = lerp(A.fov, fov + tall, Math.min(1, dt * 8)); cam.position.copy(e1); if (k && shake > .01 && A.r === actors[0].r) { cam.position.x += Math.sin(shake * 91) * shake * .22; cam.position.y += Math.cos(shake * 73) * shake * .22; }
    cam.up.copy(A.up); cam.lookAt(A.look); cam.fov = A.fov; cam.aspect = box.w / box.h; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }

  /* ---------- Puffs and sparks ---------- */
  const NP = 320, pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 4), pz = new Float32Array(NP), part = Array.from({ length: NP }, () => ({ l: 0 })); let pi = 0; const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('c', new T.BufferAttribute(pc, 4)); pg.setAttribute('z', new T.BufferAttribute(pz, 1)); const dots = new T.Points(pg, env.dots.clone()); dots.frustumCulled = false; dots.userData.road = 1; scene.add(dots);
  const puff = (q, n, spread, speed, life, size, grow, c, a, fall = 0) => { for (let i = 0; i < n; i++) { Object.assign(part[pi], { x: q.x + (Math.random() - .5) * spread, y: q.y + Math.random() * spread * .5, z: q.z + (Math.random() - .5) * spread, vx: (Math.random() - .5) * speed, vy: Math.random() * speed * .7, vz: (Math.random() - .5) * speed, l: life, L: life, s: size, g: grow, c, a, f: fall }); pi = (pi + 1) % NP; } };
  function motes(dt) { for (let i = 0; i < NP; i++) { const q = part[i]; if (q.l > 0) { q.l -= dt; q.vy -= q.f * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.s += q.g * dt; } const k = q.l > 0 ? q.l / q.L : 0; pp[i * 3] = q.x || 0; pp[i * 3 + 1] = q.y || 0; pp[i * 3 + 2] = q.z || 0; pz[i] = k ? q.s : 0; if (k) pc.set([...q.c, q.a * k], i * 4); else pc[i * 4 + 3] = 0; } for (const n of ['position', 'c', 'z']) pg.attributes[n].needsUpdate = true; }
  // Two ribbons per drift, in one bounded buffer shared by all racers.
  // Project both rear tires onto the banked deck independently.
  const capacity = 1536, rubber = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(new Float32Array(capacity * 12), 3);
  vertices.setUsage(T.DynamicDrawUsage);
  rubber.setAttribute('position', vertices);
  const indices = [];
  for (let i = 0; i < capacity * 4; i += 4) indices.push(i, i+1, i+2, i+2, i+1, i+3);
  rubber.setIndex(indices);
  const tracks = new T.Mesh(rubber, new T.MeshBasicMaterial({
    color: '#151221', transparent: true, opacity: .62, depthWrite: false,
    side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  }));
  tracks.name = 'Drift tracks';
  tracks.frustumCulled = false;
  scene.add(tracks);
  // Rubber persists in the ring buffer. Wet tire prints fade with race time.
  const dryAt = new T.BufferAttribute(new Float32Array(capacity*4),1);
  const raceTime = { value:0 };
  rubber.setAttribute('dryAt',dryAt);
  tracks.material.onBeforeCompile = shader => {
    shader.uniforms.raceTime=raceTime;
    shader.vertexShader='attribute float dryAt; varying float fade; uniform float raceTime;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        fade=dryAt==0. ? 1. : clamp((dryAt-raceTime)*.25,0.,.63);`);
    shader.fragmentShader='varying float fade;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        diffuseColor.a*=fade;`);
  };
  let cursor = 0;
  function trace(A) {
    const { P, crash, state } = A.r;
    if ((!P.drift && P.water<.1) || crash || A.drop > 0 || state !== 'run') { A.lastTrack = null; return; }
    const prev = A.lastTrack;
    if (prev && P.s >= prev.s && P.s - prev.s < .55) return;
    const yaw = P.h + A.slip + P.st * .03, sn = Math.sin(yaw), cs = Math.cos(yaw);
    const next = A.nextTrack ||= { edges: new Float32Array(12) };
    next.s = P.s;
    for (let i = 0; i < 4; i++) {
      const wheel = A.u.wheels[2 + (i >> 1)].position;
      const x = wheel.x * KART + (i % 2 ? .14 : -.14), z = wheel.z * KART;
      put(p, P.s - z * cs - x * sn, P.x + x * cs - z * sn, .035, F);
      const k = i * 3;
      next.edges[k] = F.x; next.edges[k+1] = F.y; next.edges[k+2] = F.z;
    }
    if (prev && P.s > prev.s && P.s - prev.s < 12) {
      for (const k of [0, 6]) {
        for (let j = 0; j < 6; j++) {
          vertices.array[cursor * 12 + j] = prev.edges[k+j];
          vertices.array[cursor * 12 + j + 6] = next.edges[k+j];
        }
        dryAt.array.fill(P.drift ? 0 : race.t+4*P.water,cursor*4,cursor*4+4);
        dryAt.needsUpdate=true;
        rubber.setDrawRange(0, Math.max(rubber.drawRange.count, (cursor + 1) * 6));
        cursor = (cursor + 1) % capacity;
      }
      vertices.needsUpdate = true;
    }
    A.lastTrack = next; A.nextTrack = prev;
  }
  const spot = (A, side = 0) => { const r = A.r; if (A.at) put(p, A.at.s, A.at.x, A.at.y, F); else put(p, r.P.s + .3, r.P.x + side * .8, .5, F); return { x: F.x, y: F.y, z: F.z }; };

  return {
    scene, cam, path: p, opts, fleet, setKart, get actors() { return actors; }, get looks() { return looks; },
    load(r, names) { panels.reset(); streets.reset(r); cursor = 0; rubber.setDrawRange(0, 0); for (const a of actors) a.forget(); for (const c of cars) scene.remove(c); race = r; actors = r.racers.map((q, i) => makeActor(q, names[i])); cars = r.cars.map(makeCar); fitFleet(); shake = 0; for (const q of part) q.l = 0; },
    // What just happened, as light and dust
    event(e) {
      const A = actors[e.id]; if (!A) return; const me = e.id === 0;
      if (e.type === 'debris') {
        A.squash=Math.max(A.squash,.32);
        puff(spot(A,e.side),8,.36,5,2,.38,1,[.7,.57,.41],.8);
      }
      if (e.type === 'spray') puff(spot(A),22,.42,7,1,.5,2,[.65,.9,1],.73);
      if (e.type === 'break') {
        const item=race.stacks[e.item];
        streets.smash(item);
        puff(spot(A,item.side),16,.55,6,2,.45,2,[1,.75,.4],1);
        if(me)shake=Math.max(shake,.22);
      }
      if (e.type === 'rub' || e.type === 'knock') { puff(spot(A, e.side), e.type === 'knock' ? 12 : 5, .5, 9, .4, .28, 0, [1, .85, .3], 1, 14); A.squash = Math.max(A.squash, e.type === 'knock' ? .8 : .35); if (me) shake = Math.max(shake, e.type === 'knock' ? .5 : .15); }
      if (e.type === 'bang') { A.squash = 1; puff(spot(A), 10, .8, 8, .5, .9, 2, [1, 1, 1], .8); if (me) shake = .8; }
      if (e.type === 'crash') { A.printed = null; puff(spot(A), 26, 1, 14, .6, .4, 0, [1, .8, .2], 1, 14); puff(spot(A), 8, 1.8, 7, .5, 1, 3, [.95, .95, 1], .3); if (me) shake = 1.2; }
      if (e.type === 'hit') {
        const c = A.r.crash, b = c?.sc?.boxes[e.box], hard = clamp(e.peak / 22, 0, 1); A.shut = Math.max(A.shut, .5 + hard * .5); A.punch = Math.max(A.punch, hard);
        if (A.wheel.on < 0 && e.peak > 8 && e.what !== 'own kart' && c?.rec) { const f = frameOf(c), s0 = race.base(c); toss(A, A.wheel, s0 + f[23], c.x + f[21], Math.max(.4, f[22]), c.v * .4, (Math.random() - .5) * 8, 9); }
        if (b && b.car !== undefined && e.peak > 6) { const u = cars[b.car].userData; spill(A,b.car,A.at?.s || A.r.P.s,c.x+b.x,c.v); u.rock = Math.min(.3, u.rock + .06 + hard * .2); u.vy = Math.max(u.vy, 2 + hard * 4); }
        if (b && e.peak > 7 && (b.board !== undefined || b.car !== undefined) && !A.printed?.has(e.box)) { (A.printed ||= new Set()).add(e.box); print(A, b, frameOf(c), c.T || 0); }
        if (e.what === 'gong' || e.what === 'drum') puff(spot(A), 22, .6, 13, .5, .5, 0, [1, .8, .1], 1, 4);
        puff(spot(A), Math.min(10, 3 + e.peak * .3 | 0), .4, 7, .35, .45, .6, [1, .95, .5], 1, 6); if (me) shake = Math.max(shake, Math.min(.9, e.peak * .03)); }
      if (e.type === 'shunt') { A.drop = .34; puff(spot(A), 16, .8, 10, .5, .4, 0, [1, .8, .2], 1, 10); if (me) shake = 1; }
      if (e.type === 'back') A.drop = 1; if (e.type === 'back') puff(spot(A), 14, 1.5, 6, .4, .8, 2, [.6, 1, .8], .8);
    },
    // panes: [{ id, box }] with boxes in page pixels
    draw(panes, dt, time) {
      raceTime.value=race.t;
      streets.step(race);
      shake *= Math.exp(-dt * 6); U.time.value = time;
      if (!opts.calm) env.sky.material.uniforms.time.value += dt;
      for (const A of actors) { poseActor(A, dt, time); if (dt > 0) trace(A); const P = A.r.P; if (P.wet && P.v>8 && dt>0) for(const side of [-1,1]) puff(spot(A,side),3,.32,4,1,.45,1,[.68,.85,1],.6); if (P.drift && dt > 0 && Math.random() < dt * 60) for (const q of [-1, 1]) puff(spot(A, q * 1.1), 1, .2, 2, .6, .5, 2.4, [.95, .95, 1], .55); if (A.r.boosting && dt > 0 && Math.random() < dt * 90) { put(p, P.s - 1.6, P.x, .5, F); puff({ x: F.x, y: F.y, z: F.z }, 2, .5, 2, .16, .6, 1.5, [.5, .85, 1], .95); } }
      // A streak behind a driver in the air
      if (dt > 0) for (const A of actors) if (A.r.crash && A.at && A.at.y > 1.6 && !A.r.crash.paid) { put(p, A.at.s, A.at.x, A.at.y, F); puff({ x: F.x, y: F.y, z: F.z }, 1, .15, .4, .55, .7, 0, [1, 1, 1], .6); }
      motes(dt);
      for (const { id, box } of panes) {
        const A = actors[id]; for (const o of actors) if (o.shifted) { o.shifted = 0; put(p, o.r.P.s, o.r.P.x, 0, F); o.g.position.set(F.x, F.y, F.z); } poseCars(A.r, dt, time); aim(A, dt, box); const near = (l, d) => { for (const m of l) { const b = m.geometry.boundingSphere; m.visible = b.center.distanceTo(cam.position) < d + b.radius; } }; near(patches, 850); near(chunks, 1300); near(land, 1500); dress(A.r.P.s);
        for (const o of actors) for (const b of o.bits) if (b.on) b.m.visible = b.m.position.distanceTo(cam.position) > 3.4; // never let a loose piece fill the view
        for (const o of actors) detail(o, o === A || o.g.position.distanceTo(cam.position) < 16);
        for (const o of actors) o.g.visible = o.g.visible && o.g.position.distanceTo(cam.position) < 600;
        for (const g of cars) { const e = g.matrix.elements; if (g.visible && Math.hypot(e[12] - cam.position.x, e[13] - cam.position.y, e[14] - cam.position.z) < Math.max(5.5, g.userData.l / 2 + 2.6)) g.visible = false; }
        // Nothing may stand between the camera and a driver in the air
        if (A.at && A.mix > .5) cars.forEach((g, i) => { if (!g.visible) return; const q = race.cars[i]; inv.copy(g.matrix).invert(); a1.copy(cam.position).applyMatrix4(inv); a2.copy(e2).applyMatrix4(inv); for (let k = 0; k < 9; k++) { a3.lerpVectors(a1, a2, k * .1); if (Math.abs(a3.x) < q.w / 2 && Math.abs(a3.z) < q.l / 2 && a3.y > 0 && a3.y < q.h) { g.visible = false; return; } } });
        for (const o of actors) if (o !== A && !o.r.crash) { const d = o.r.P.s - A.r.P.s, near = o.g.position.distanceTo(cam.position) < 4.2 || !A.r.crash && d < -1.8 && d > -11 && Math.abs(o.r.P.x - A.r.P.x) < 2.6; o.k.visible = !near; }
        dots.material.uniforms.h.value = box.h * R3.getPixelRatio() * .9; sky.position.copy(cam.position); looks?.light(); if (looks) looks.draw(undefined, panes.length > 1 ? box : undefined); else R3.render(scene, cam); for (const o of actors) o.k.visible = true;
      }
    }
  };
};
