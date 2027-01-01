// Everything the new race draws: the road and its surroundings, karts, traffic, the stretching driver, and the cameras.
// It reads the race and never changes it. `env` is the set of builders shared with the older modes in index.html.
window.makeRunView = (env, course) => {
  'use strict';
  const { T, R3, kit, GLOW, zoo, makeKart, KART, wag, kartMat, propMat, shadow, canvasTex, G, banner, PAINTS } = env, Road = RunRoad, Race = RunRace, { put, at, clamp, lerp } = Road;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, col = h => new T.Color(h), p = Road.make(course), DS = Road.DS;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(64, 1, .4, 4600), sun = new T.DirectionalLight('#ffe2ad', 1.37), hemi = new T.HemisphereLight('#c6dfff', '#786c62', .58);
  scene.add(sun, sun.target, hemi, cam); scene.fog = new T.Fog('#c4e6ff', 135, 1120);

  /* ---------- Sky ---------- */
  const sky = new T.Mesh(env.sky.geometry, env.sky.material.clone()), U = sky.material.uniforms; sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  U.top.value.set('#1c74e0'); U.hor.value.set('#c4e6ff'); U.sunC.value.set('#fff6d0'); U.ridge.value.set('#7fa9c4'); U.sunD.value.set(.47, .34, -1); for (const [k, v] of [['ridgeH', .1], ['city', 0], ['stars', 0], ['aurora', 0], ['cloud', .8], ['retro', 0]]) U[k].value = v;
  const looks = env.makeLooks?.({ R3, scene, cam, sun, hemi, U, ground: null, summer: true }); looks?.set(looks.able ? 'kart' : 'plain');

  /* ---------- How each stage looks: sky, haze, land, and what stands on it. Neighbours blend over 300 m ---------- */
  const LOOK = {
    coast: { top: '#1c74e0', hor: '#c4e6ff', a: '#ffe9ae', b: '#f4c882', base: -7, hill: 3, sea: 1, props: { palm: .24, tree: .04, umbrella: .18, villa: .06, boulder: .06, boat: .42 } },
    country: { top: '#2f86d8', hor: '#ffeec4', a: '#7fb03c', b: '#dcc84c', base: 2, hill: 84, props: { bush: .44, tree: .21, vine: .2, villa: .08, windmill: .07 } },
    forest: { top: '#1577ad', hor: '#caefda', a: '#245942', b: '#68984a', base: 12, hill: 120, props: { redwood: .68, tree: .17, fern: .15 } },
    ancient: { top: '#76468d', hor: '#ffce85', a: '#bf813e', b: '#c4b559', base: 6, hill: 64, props: { boulder: .6, bush: .4 } },
    city: { top: '#030626', hor: '#412775', a: '#151733', b: '#292659', base: 2, hill: 0, props: { neon: .86, neonlamp: .14 } }
  };
  for (const l of Object.values(LOOK)) for (const k of ['top', 'hor', 'a', 'b']) l[k] = new T.Color(l[k]);
  if (course === 'short') LOOK.coast = { ...LOOK.country, hill: 58, props: { cypress: .3, tree: .3, sakura: .1, vine: .16, villa: .08, windmill: .06 }, top: LOOK.coast.top, hor: LOOK.coast.hor, a: col("#7cc04a"), b: col("#a8d45a") };
  const stageAt = s => { let i = p.stages.length - 1; while (i && s < p.stages[i].s) i--; return i; };
  // The two looks that meet at s, and how far the second has taken over
  const lookAt = (s, o) => { const i = stageAt(s); o.b = LOOK[p.stages[i].look]; o.a = i ? LOOK[p.stages[i - 1].look] : o.b; o.t = smooth((s - p.stages[i].s) / 300); return o; }, LK = {};

  /* ---------- Road ---------- */
  const F = {}, HX = Race.EDGE + Race.WALL;     // from the painted edge to the wall
  const chunks = []; // pieces of road and land, drawn only when near
  const flat = (geo, mat, road = 1) => { const m = new T.Mesh(geo, mat); m.userData.road = road; scene.add(m); return m; };
  const roadTex = canvasTex(512, 512, (x, w, h) => {
    let seed=187;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const data=x.createImageData(w,h);
    for(let y=0;y<h;y++) for(let x0=0;x0<w;x0++) {
      const lane=(x0*3/w)%1;
      const tracks=Math.exp(-Math.pow((Math.abs(lane-.5)-.18)*14,2));
      const v=82+rand()*39-16*tracks+4*Math.sin(x0*.09)+8*Math.cos(x0*.024)+8*Math.cos(y*.06136+x0*.01);
      data.data.set([v-3,v,v+4,255],(y*w+x0)*4);
    }
    x.putImageData(data,0,0);
    for(let i=0;i<95;i++) {
      x.fillStyle='rgba(12,16,22,.11)'; x.fillRect(rand()*w,rand()*h,1+rand()*3,rand()*156);
    }
    x.fillStyle='#ffbd3a'; for(const q of [5,w-14]) x.fillRect(q,0,9,h);
    x.fillStyle='#fff6d9'; for(const q of [1/3,2/3]) x.fillRect(w*q-3,0,6,h*.39);
    for(let i=0;i<14500;i++) {
      x.fillStyle='rgba(26,29,32,.32)'; x.fillRect(rand()*w,rand()*h,rand()*3,rand()*5);
    }
  });
  // Use the same worn paint on the course and in the close-up.
  const wallTex=canvasTex(1024,256,(ctx,w,h)=>{
    ctx.fillStyle='#292d32';ctx.fillRect(0,0,w,h);
    ctx.save();ctx.setTransform(1,0,-.44*w/h,1,15*w/64,0);
    ctx.fillStyle='#ef9721';ctx.fillRect(0,0,w/2,h);ctx.restore();
    const lip=ctx.createLinearGradient(0,0,0,h);
    for(const [n,c] of [[0,'#ffffff75'],[.03,'#ffffff04'],[.67,'#1b100a0a'],[1,'#100c0a99']]) lip.addColorStop(n,c);
    ctx.fillStyle=lip;ctx.fillRect(0,0,w,h);
    let seed=318;
    const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let i=0;i<19000;i++) {
      ctx.fillStyle=i%2?'#ffe8c32b':'#17161238';
      ctx.fillRect(rnd()*w,rnd()*h,1+3*rnd(),1+2*rnd());
    }
    for(let i=0;i<150;i++){
      const u=rnd()*w,v=130+rnd()*66;
      ctx.strokeStyle=i%3?'#19182055':'#c4b7a263';ctx.lineWidth=.4+rnd()*2;
      ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+15+180*rnd(),v+rnd()*5);ctx.stroke();
    }
    ctx.fillStyle='#12161c';ctx.fillRect(0,0,4,h);
    for(const y of [34,h-36]) for(const x of [21,w-21]){
      ctx.fillStyle='#101318';ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#aeb2b4';ctx.beginPath();ctx.arc(x-1,y-1,4,0,Math.PI*2);ctx.fill();
    }
  });
  const shoulder=canvasTex(512,512,(ctx,w,h)=>{
    const data=ctx.createImageData(w,h);
    let seed=821;
    for(let i=0;i<data.data.length;i+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const a=112+44*(seed/4294967296)+6*Math.sin((i%(4*w))*.013);
      data.data.set([a,a+5,a+9,255],i);
    }
    ctx.putImageData(data,0,0);ctx.fillStyle='#191c2466';ctx.fillRect(0,0,w,2);
  });
  const wireTex = canvasTex(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#e8eef8'; for (const y of [2, 24, 46]) x.fillRect(0, y, w, 4); });
  const M = { road: new T.MeshPhongMaterial({ map: roadTex, bumpMap: roadTex, bumpScale: .018, specular: 0x635643, shininess: 16 }), wall: new T.MeshLambertMaterial({ map: wallTex, side: T.DoubleSide }), wire: new T.MeshBasicMaterial({ map: wireTex, transparent: true, opacity: .38, side: T.DoubleSide, depthWrite: false }), kerb: new T.MeshPhongMaterial({map:shoulder,bumpMap:shoulder,bumpScale:.008,shininess:8,specular:0x222222}), deck: new T.MeshLambertMaterial({ color: '#d9dde6', side: T.DoubleSide }), prop: propMat };
  // A strip along the road. pts: [x beyond the half width or fraction of it, height] pairs; u runs across, v along
  function strip(i0, i1, pts, mat, vEvery, uv) {
    const n = i1 - i0 + 1, w = pts.length, P = new Float32Array(n * w * 3), N = new Float32Array(n * w * 3), Q = new Float32Array(n * w * 2), I = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) { const [side, out, y] = pts[j], s = (i0 + i) * DS; put(p, s, 0, 0, F); const x = uv === 'island' ? Road.DIVIDER + side * F.island : side * (F.hw + out), o = (i * w + j); P.set([F.x + F.rx * x + F.ux * y, F.y + F.ry * x + F.uy * y, F.z + F.rz * x + F.uz * y], o * 3); const k = pts[Math.min(w - 2, j)], k2 = pts[Math.min(w - 2, j) + 1], up = Math.abs(k2[2] - k[2]) > .3; N.set(up ? [-side * F.rx, -side * F.ry, -side * F.rz] : [F.ux, F.uy, F.uz], o * 3); Q.set(uv === 'up' ? [s / vEvery, j / (w - 1)] : [j / (w - 1), s / vEvery], o * 2); if (i && j) { const d = o, c = o - 1, b = o - w, a = b - 1; I.push(a, b, c, b, d, c); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(Q, 2)); g.setIndex(I); g.computeBoundingSphere(); const m = flat(g, mat); chunks.push(m); return m;
  }
  for (let i = 0; i < p.N - 1; i += 50) {
    const e = Math.min(p.N - 1, i + 50); strip(i, e, [[-1, 0, 0], [-.5, 0, 0], [0, 0, 0], [.5, 0, 0], [1, 0, 0]].map(q => [q[0], 0, 0]), M.road, 16);
    for (const q of [-1, 1]) { const o = q < 0 ? [[q, HX, -.03], [q, 0, -.03]] : [[q, 0, -.03], [q, HX, -.03]]; strip(i, e, o, M.kerb, 8); strip(i, e, [[q, HX, 0], [q, HX, 1]], M.wall, 6, 'up'); strip(i, e, [[q, HX, 1], [q, HX, 5]], M.wire, 6, 'up'); }
    let deck = 0; for (let j = i; j <= e; j++) deck |= p.kind[j] === 1; if (deck) { for (const q of [-1, 1]) strip(i, e, [[q, HX + .3, .3], [q, HX + .3, -1.9]], M.deck, 8, 'up'); const u = strip(i, e, [[-1, HX + .3, -1.9], [1, HX + .3, -1.9]], M.deck, 8); u.geometry.attributes.normal.array.forEach((v, k, a) => a[k] = -v); }
  }
  const D3 = new T.Object3D(), many = (geo, mat, list, road = 1) => { if (!list.length) return; const m = new T.InstancedMesh(geo, mat, list.length); list.forEach((f, i) => m.setMatrixAt(i, f)); m.frustumCulled = false; m.userData.road = road; scene.add(m); return m; };
  // The same, in patches, so only the ones in view are drawn
  const patches = [], PATCH = 300, scatter = (geo, mat, list) => {
    const by = new Map(); for (const f of list) { const k = Math.floor(f.elements[12] / PATCH) + ',' + Math.floor(f.elements[14] / PATCH); if (!by.has(k)) by.set(k, []); by.get(k).push(f); }
    for (const l of by.values()) { const g = new T.BufferGeometry(), c = new T.Vector3(); for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]); g.setIndex(geo.index); for (const f of l) c.add(new T.Vector3().setFromMatrixPosition(f)); c.multiplyScalar(1 / l.length); g.boundingSphere = new T.Sphere(c, PATCH * .75 + 30); const m = many(g, mat, l); m.frustumCulled = true; patches.push(m); }
  };
  const basis = (o, turn = 0) => { const m = new T.Matrix4().makeBasis(V(o.rx, o.ry, o.rz), V(o.ux, o.uy, o.uz), V(-o.tx, -o.ty, -o.tz)); return turn ? m.multiply(new T.Matrix4().makeRotationY(turn)) : m; };
  // Flyover signs are part of the road, so each driver sees their own
  // approach. The two lanes meet again before the next checkpoint.
  if (p.A.forks.length) {
    const ink = '#081631', cream = '#fff8dc', gold = '#ffcb29', mint = '#4eede3';
    const split = canvasTex(1536, 224, (ctx,w,h) => {
      ctx.fillStyle = ink; ctx.fillRect(0,0,w,h);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 italic 138px "Saira Semi Condensed",Arial,sans-serif';
      for (const side of [-1,1]) {
        ctx.save();
        ctx.translate(w/2,0);
        ctx.fillStyle = side > 0 ? gold : mint;
        ctx.fillRect(side > 0 ? 8 : -w/2+12,12,w/2-20,h-24);
        ctx.fillStyle = ink;
        ctx.fillText(side > 0 ? 'TIGHT' : 'WIDE', side*288, h*.55, 464);
        ctx.scale(side,1);
        ctx.beginPath();
        ctx.moveTo(538,145);ctx.lineTo(634,68);ctx.lineTo(594,68);
        ctx.lineTo(594,31);ctx.lineTo(711,31);ctx.lineTo(711,148);
        ctx.lineTo(674,148);ctx.lineTo(674,96);ctx.lineTo(567,180);
        ctx.closePath();ctx.fill();ctx.restore();
      }
    },false);
    const face = new T.MeshBasicMaterial({map:split});
    const post = new T.MeshLambertMaterial({color:ink});
    const island = canvasTex(512,512,(ctx,w,h)=>{
      ctx.fillStyle='#176550';ctx.fillRect(0,0,w,h);
      for (const start of [0,w-60]) {
        ctx.fillStyle=cream;ctx.fillRect(start,0,60,h);
        ctx.fillStyle='#d83b31';ctx.fillRect(start+6,0,48,h/2);
      }
      ctx.strokeStyle=cream;ctx.lineWidth=20;ctx.lineJoin='round';
      ctx.beginPath();ctx.moveTo(98,88);ctx.lineTo(256,302);ctx.lineTo(414,88);ctx.stroke();
    });
    const median = new T.MeshBasicMaterial({map:island,side:T.DoubleSide});
    for (const {a,b} of p.A.forks) {
      strip(a/DS,b/DS,[[-1,0,.055],[0,0,.055],[1,0,.055]],median,12,'island');
      at(p,a-68,F);
      const group=new T.Group(), w=2*(F.hw+HX)+2;
      const panel=new T.Mesh(new T.PlaneGeometry(w,w*224/1536),face);
      panel.position.y=8;group.add(panel);
      for (const side of [-1,1]) {
        const leg=new T.Mesh(new T.BoxGeometry(.62,9,.62),post);
        leg.position.set(side*(w/2-.4),4.5,0);group.add(leg);
      }
      group.applyMatrix4(basis(F).setPosition(F.x,F.y,F.z));
      group.userData.road=1;scene.add(group);
    }

    // Striped kerbs pick out the apex of each fast bend, even at night.
    const kerb = (color) => new T.MeshBasicMaterial({map:canvasTex(128,256,(ctx,w,h)=>{
      ctx.fillStyle=cream;ctx.fillRect(0,0,w,h);
      ctx.fillStyle=color;ctx.fillRect(0,0,w,h/2);
      ctx.fillStyle=ink;ctx.fillRect(0,0,9,h);ctx.fillRect(w-9,0,9,h);
    }),side:T.DoubleSide});
    const dayKerb=kerb('#db252b'), nightKerb=kerb('#0073a0');
    for (let i=0; i<p.finish/DS; i++) {
      if (Math.abs(p.ky[i])<.005) continue;
      const side=Math.sign(p.ky[i]), start=i;
      while (i+1<p.finish/DS && side*p.ky[i+1]>=.005) i++;
      const night = course === 'full' && i*DS >= p.stages[4].s;
      strip(start,i,[[side,-.6,.045],[side,.65,.045]],night?nightKerb:dayKerb,8);
    }
  }

  // Boards hung from the fence: big arrows in the bends, plain stripes on the straights
  const arrow = dir => canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#ffe11a'; x.fillRect(0, 0, w, h); x.fillStyle = '#120820'; x.lineWidth = 46; x.strokeStyle = '#120820'; x.lineJoin = 'miter'; for (const o of [-46, 46]) { x.beginPath(); x.moveTo(w / 2 + o - dir * 34, 40); x.lineTo(w / 2 + o + dir * 34, h / 2); x.lineTo(w / 2 + o - dir * 34, h - 40); x.stroke(); } x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); }, false);
  const plain = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#7a2ad8'; x.beginPath(); x.arc(w / 2, h / 2 + 34, 58, 0, 7); x.fill(); for (const [a, b] of [[-66, -30], [-24, -66], [24, -66], [66, -30]]) { x.beginPath(); x.ellipse(w / 2 + a, h / 2 + b, 24, 32, a / 200, 0, 7); x.fill(); } x.lineWidth = 14; x.strokeStyle = '#120820'; x.strokeRect(7, 7, w - 14, h - 14); }, false);
  const beforeBoards=scene.children.length;
  const boards = p.boards ||= Race.boards(p), gongTex = canvasTex(256, 256, (x, w) => { x.fillStyle = '#ffc21a'; x.fillRect(0, 0, w, w); x.strokeStyle = '#7a3a00'; for (const [q, l] of [[118, 14], [78, 8]]) { x.lineWidth = l; x.beginPath(); x.arc(w / 2, w / 2, q, 0, 7); x.stroke(); } x.fillStyle = '#e02a1e'; x.beginPath(); x.arc(w / 2, w / 2, 36, 0, 7); x.fill(); }, false), drumTex = canvasTex(256, 256, (x, w) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, w); x.strokeStyle = '#e02a1e'; x.lineWidth = 26; x.beginPath(); x.arc(w / 2, w / 2, 114, 0, 7); x.stroke(); x.fillStyle = '#120820'; x.font = '400 84px "Racing Sans One",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BOOM', w / 2, w / 2 + 4); }, false);
  { const l = { l: [], r: [], p: [], gong: [], drum: [] }, posts = [], B = Race.BOARD; for (const b of boards) { at(p, b.s, F); const hw = F.hw; put(p, b.s, b.side * (hw + HX - b.hx), b.y, F); l[b.kind !== 'sign' ? b.kind : b.turn > 0 ? 'r' : b.turn < 0 ? 'l' : 'p'].push(basis(F).setPosition(F.x, F.y, F.z)); for (const q of [-1, 1]) { put(p, b.s, q * (hw + HX + .1), 2.5, F); posts.push(basis(F).setPosition(F.x, F.y, F.z)); } }
    const g = new T.BoxGeometry(B.sign.hx * 2, B.sign.hy * 2, B.sign.hz * 2), disc = (b, t, side) => many(new T.CylinderGeometry(b.hx, b.hx, b.hz * 2, 28).rotateY(Math.PI / 2).rotateX(Math.PI / 2), [new T.MeshLambertMaterial({ color: side }), new T.MeshBasicMaterial({ map: t }), new T.MeshBasicMaterial({ map: t })], l[b === B.gong ? 'gong' : 'drum']); for (const [k, t] of [['l', arrow(-1)], ['r', arrow(1)], ['p', plain]]) many(g, new T.MeshBasicMaterial({ map: t }), l[k]); disc(B.gong, gongTex, '#c98a00'); disc(B.drum, drumTex, '#e02a1e'); many(new T.BoxGeometry(.18, 5, .18), new T.MeshLambertMaterial({ color: '#eef2fa' }), posts); }
  const signs=new Set(scene.children.slice(beforeBoards));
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
      // Low, wide beach, then shallows. Preserve the road shoulder.
      if (course !== 'short' && l.a === LOOK.coast)
        H[o] = lerp(H[o], 1.6 - 5 * smooth((d - 60) / 40), smooth((d - 30) / 28) * (l.b === LOOK.coast ? 1 : 1 - l.t));
    }
    const TS = 24, gc = new T.Color(), gd = new T.Color(), sand = col('#f6e2a8'), mat = new T.MeshLambertMaterial({ vertexColors: true });
    const hAt = (x, z) => { const u = clamp((x - x0) / C, 0, nx - 1.001), v = clamp((z - z0) / C, 0, nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * (nx + 1) + i; return lerp(lerp(H[o], H[o + 1], a), lerp(H[o + nx + 1], H[o + nx + 2], a), b); };
    for (let J = 0; J < nz; J += TS) for (let I = 0; I < nx; I += TS) { const g = new T.PlaneGeometry(1, 1, Math.min(TS, nx - I), Math.min(TS, nz - J)), w = Math.min(TS, nx - I) + 1, A = g.attributes.position, c = new Float32Array(A.count * 3); for (let k = 0; k < A.count; k++) { const i = I + k % w, j = J + (k / w | 0), o = j * (nx + 1) + i; A.setXYZ(k, x0 + i * C, H[o], z0 + j * C); { const q = lookAt(NK[o] * DS, LK), m = clamp(Math.sin(i * 1.7 + j * .9) * .3 + H[o] / 60, 0, 1); gc.copy(q.a.a).lerp(q.a.b, m); gd.copy(q.b.a).lerp(q.b.b, m); gc.lerp(gd, q.t); if (q.b.sea && H[o] < 3.5) gc.lerp(sand, clamp((3.5 - H[o]) / 2.5, 0, 1)); } c.set([gc.r, gc.g, gc.b], k * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); land.push(flat(g, mat)); }
    hAtAny = hAt;
    // Trees and houses, kept clear of the road, and pillars under every raised stretch
    let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, L = {}, WIDE = { redwood: 34, villa: 40, chalet: 40, windmill: 40, tower: 52, neon: 52, billboard: 34 }, BIG = { tower: [1.1, 1.5], neon: [1.4, 2.6], boat: [1.6, 1.6], crystal: [2, 3] };
    for (let k = 0; k < p.len * .4; k++) { const i = rnd() * p.N | 0, a = rnd() * 6.283, r = 26 + rnd() ** 2 * 330, x = p.x[i] + Math.cos(a) * r, z = p.z[i] + Math.sin(a) * r; let n = rnd(), kind = ''; const props = LOOK[p.stages[stageAt(i * DS)].look].props; for (const q in props) { kind = q; if ((n -= props[q]) < 0) break; }
      const h = hAt(x, z), wet = h < .8; if (wet !== (kind === 'boat')) continue; let d = 1e9; for (let q = 0; q < p.N; q += 3) d = Math.min(d, (x - p.x[q]) ** 2 + (z - p.z[q]) ** 2); if (d < (WIDE[kind] || 24) ** 2) continue;
      const [lo, more] = BIG[kind] || [1.1, .9]; D3.position.set(x, wet ? .2 : h - .3, z); D3.rotation.set(0, rnd() * 6.283, 0); D3.scale.setScalar(lo + rnd() * more); D3.updateMatrix(); (L[kind] ||= []).push(D3.matrix.clone()); }
    // Two separate landscapes along the ancient leg. Local meshes only,
    // so the old modes and the shared prop catalogue stay unchanged.
    const models = Object.create(G);
    if (course !== 'short') {
      const terrace = kit();
      for (let j = 0; j < 6; j++) {
        const w = 60 - 8 * j, y = j * 4;
        terrace.box(j % 2 ? '#a17852' : '#bd956a', w, 4, w * .72, 0, y + 1, 0)
          .box('#96b948', w, .8, w * .72, 0, y + 3, 0);
        for (let k = 0; k < 4; k++)
          terrace.box('#e2c598', 5, 1, 1.8, 0, y + k, w * .36 + 3 - k * .8);
      }
      for (const side of [-1, 1])
        terrace.box('#d6bb89', 3, 7, 4, side * 4, 26, 0, [0, 0, side * .1]);
      models.terrace = terrace.box('#ae855c', 12, 2, 5, 0, 30, 0).done();

      const stone = '#716359', light = '#958276', shade = '#453e40';
      const figure = kit().box(stone, 12, 6, 7, 0, 2, 0)
        .cyl(stone, 4, 5, 8, 0, 7, 0, 8)
        .box(stone, 7, 15, 7, 0, 16, 0, [-.09, 0, 0])
        .box(light, 7, 4, 4, 0, 11, 2)
        .box(shade, 4, .45, 1, 0, 12.4, 4)
        .box(shade, 6.9, 2, 1, 0, 18, 3.5)
        .box(light, 2, 6, 2.4, 0, 16.7, 4.4, [-.23, 0, 0]);
      for (const side of [-1, 1])
        figure.box(light, 4, 1.5, 2, side * 1.8, 19.4, 3.7, [0, 0, side * .15])
          .box(stone, 1, 6, 2, side * 3.7, 15, 0);
      models.moai = figure.done();

      // Check every deck, including roads doubling back behind the landmark.
      const place = (s, offset, kind, size, clearance) => {
        const i = Math.floor(s / DS), angle = p.psi[i];
        const x = p.x[i] + offset * Math.cos(angle), z = p.z[i] + offset * Math.sin(angle);
        for (let q = 0; q < p.N; q += 2)
          if ((p.x[q] - x) ** 2 + (p.z[q] - z) ** 2 < clearance ** 2) return;
        const h = hAt(x, z);
        if (h < .3) return;
        D3.position.set(x, h - .25, z);
        D3.rotation.set(0, Math.atan2(p.x[i] - x, p.z[i] - z) + Math.sign(offset) * .45, 0);
        D3.scale.setScalar(size);
        D3.updateMatrix();
        (L[kind] ||= []).push(D3.matrix.clone());
      };
      const [, plains, forest, ruins, city] = p.stages;
      for (let s = 24; s < plains.s - 80; s += 32) {
        place(s, -34, 'umbrella', 1.45, 26);
        place(s + 12, 39, 'palm', 1.65, 30);
      }
      for (let s = forest.s + 40; s < ruins.s; s += 24)
        for (const side of [-1, 1]) place(s, side * (36 + rnd() * 25), 'redwood', 1 + rnd() * .55, 32);
      const divide = (ruins.s + city.s) / 2;
      for (let s = ruins.s + 140; s < divide - 120; s += 200)
        for (const side of [-1, 1]) place(s, side * 85, 'terrace', 1.25, 72);
      for (let s = divide + 110; s < city.s - 70; s += 240)
        for (const side of [-1, 1]) for (const d of [0, 28, 56])
          place(s + d, side * 52, 'moai', d === 28 ? 1.45 : 1.15, 38);
    }
    for (const k in L) scatter(models[k], propMat, L[k]);
    const pill = []; for (let i = 6; i < p.N - 6; i += 9) { if (p.kind[i] !== 1) continue; let clash = 0; for (let q = 0; q < p.N; q++) if (Math.abs(q - i) > 30 && p.y[q] < p.y[i] - 8 && Math.hypot(p.x[q] - p.x[i], p.z[q] - p.z[i]) < p.hw[q] + 5) clash = 1; if (clash) continue; const g = hAt(p.x[i], p.z[i]) - 2, h = p.y[i] - 1.6 - g; if (h < 4) continue; D3.position.set(p.x[i], g + h / 2, p.z[i]); D3.rotation.set(0, 0, 0); D3.scale.set(1, h, 1); D3.updateMatrix(); pill.push(D3.matrix.clone()); }
    many(new T.CylinderGeometry(1.7, 2.1, 1, 10), M.deck, pill); }
  const sea = new T.Mesh(new T.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#2a9be0' })); if (course !== 'short') scene.add(sea);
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
  const mixed = new T.Color(), haze = col('#ffe5bc');
  function dress(s) { const l = lookAt(s, LK); U.top.value.copy(l.a.top).lerp(l.b.top, l.t); mixed.copy(l.a.hor).lerp(l.b.hor, l.t); mixed.lerp(haze,.52); U.hor.value.copy(mixed); scene.fog.color.copy(mixed);
    const night = lerp(Number(l.a === LOOK.city), Number(l.b === LOOK.city), l.t);
    U.stars.value = U.city.value = night;
    U.cloud.value = .8 * (1 - night);
    U.sunC.value.set('#fff6d0').multiplyScalar(1 - .84 * night);
    U.ridge.value.set('#7fa9c4').lerp(LOOK.city.a, night);
    sea.position.set(cam.position.x, -.6, cam.position.z); }

  /* ---------- Vehicles ---------- */
  const truckG = (() => { const k = kit(); k.box('#ffffff', 2.5, 2.5, 6, 0, 1.85, 1).box('#ffffff', 2.4, 1.05, 1.7, 0, .93, -3.1).box('#22304a', 2.2, 1.24, .1, 0, 1.94, -2.29).box('#ffffff',2.4,.14,1.8,0,2.87,-3.1).box('#3a3d44', 2.3, .3, 7.8, 0, .5, 0).box('#120820', 2.52, .3, 6.02, 0, .95, 1).box('#ffffff', 2.3, 2, .06, 0, 1.95, 4.02).box('#120820', .08, 2.2, .08, 0, 1.95, 4.05); for (const s of [-1, 1]) { k.box(GLOW(1, .6, .05), .5, .42, .2, s * .95, 2.95, 4.02).box(GLOW(1, .6, .05), .5, .42, .2, s * .95, .8, 4.02).box(GLOW(1, .6, .05), .16, .3, .5, s * 1.26, 2.8, 0).box(GLOW(1, .6, .05), .16, .3, .5, s * 1.26, 2.8, 3); for (const z of [-2.8, 1.6, 3]) k.cyl('#17181b', .5, .5, .3, s * 1.1, .5, z, 12, [0, 0, 1.571]); } return k.done(); })();
  const vanG = (() => { const k = kit(); k.box('#ffffff', 2, 1.5, 2.87, 0, 1.25, .835).box('#ffffff', 1.9, .85, 1.3, 0, .92, -1.62).box('#ffffff', 2, .11, 1.65, 0, 2.43, -1.42).box('#22304a', 1.6, .6, .06, 0, 1.55, 2.29).box('#22304a', 2.03, .5, 1.5, 0, 1.6, -.1).box('#120820', 2.04, .22, 4.4, 0, .5, 0).box('#ffffff', 1.5, .16, .06, 0, .98, 2.3); for (const s of [-1, 1]) { k.box(GLOW(.85, .06, .05), .34, .4, .1, s * .8, 1.05, 2.28); for (const z of [-1.4, 1.4]) k.cyl('#17181b', .4, .4, .26, s * .9, .4, z, 12, [0, 0, 1.571]); } return k.done(); })();
  const vehMat = c => { const m = kartMat.clone(); m.color.set(c); m.onBeforeCompile = kartMat.onBeforeCompile; m.customProgramCacheKey = kartMat.customProgramCacheKey; return m; };
  // One shape for each kind of driver, so you can tell them apart by outline alone. Front is -z
  const wheels = (k, w, r, zs) => { for (const q of [-1, 1]) for (const z of zs) k.cyl('#17181b', r, r, .3, q * (w / 2 - .12), r, z, 12, [0, 0, 1.571]); return k; }, tail = (k, x, y, z, a = .4, b = .45) => { for (const q of [-1, 1]) k.box(GLOW(.9, .06, .05), a, b, .12, q * x, y, z); return k; };
  const SHAPE = {
    truck: () => truckG, van: () => vanG,
    // Checks down the side and a lit sign on the roof
    taxi() { const k = kit().box('#ffc400', 2, .75, 4.5, 0, .85, 0).box('#ffc400',1.87,.14,.71,0,2.27,.965).box('#ffc400',1.87,.14,.15,0,2.27,-.93).box('#ffc400',.13,.14,1.5,-.86,2.27,-.13).box('#ffc400',.13,.14,1.5,.86,2.27,-.13).box('#22304a',1.72,.93,.1,0,1.63,1.22).box('#191d29',1.74,.11,2,0,1.21,.12).box('#120820', 2.02, .2, 4.4, 0, .5, 0); for (let i = 0; i < 9; i++) k.box(i % 2 ? '#120820' : '#ffffff', 2.04, .2, .46, 0, 1 + i % 2 * .001, -1.9 + i * .475); for (let i = 0; i < 5; i++) k.box(i % 2 ? '#ffffff' : '#120820', .3, .22, .05, -.6 + i * .3, .95, 2.27); return tail(wheels(k, 2, .38, [-1.4, 1.4]), .85, 1.02, 2.27, .26, .3).done(); },
    // A low wedge with a wing twice as tall as it needs
    weaver() { const k = kit().box('#ff1fa8', 1.9, .42, 4, 0, .5, 0).box('#ff1fa8', 1.8, .3, 1.6, 0, .8, 1).box('#22304a', 1.3, .34, 1.5, 0, 1.02, .2).box('#ffffff', .3, .02, 4, -.35, .72, 0).box('#ffffff', .3, .02, 4, .35, .72, 0).box('#ff1fa8', 2.3, .1, .6, 0, 1.55, 1.8).box('#ffffff', .1, .5, .7, -1.15, 1.5, 1.8).box('#ffffff', .1, .5, .7, 1.15, 1.5, 1.8); for (const q of [-1, 1]) k.box('#120820', .1, .6, .2, q * .7, 1.2, 1.8).cyl(GLOW(1, .5, .1), .14, .14, .2, q * .3, .5, 2.05, 10, [1.571, 0, 0]); return tail(wheels(k, 2, .4, [-1.3, 1.35]), .72, .82, 1.84, .4, .16).done(); },
    // Twice as tall as anything else
    bus() { const k = kit().box('#f01c24',2.6,3.7,8.9,0,2.4,.8).box('#f01c24',2.6,2.12,1.6,0,1.61,-4.45).box('#ffffff', 2.64, .22, 10.52, 0, 2.5, 0).box('#ffffff', 2.4, .1, 10, 0, 4.28, 0).box('#120820', 2.62, .25, 10.4, 0, .55, 0); for (const y of [1.75, 3.35]) { for (let i = y>3?1:0; i < 6; i++) k.box('#9fd8ff', 2.66, .85, 1.2, 0, y, -4 + i * 1.6); k.box('#9fd8ff',2.1,.85,y>3?8.9:10.6,0,y,y>3?.85:0); } return tail(wheels(k, 2.6, .5, [-3.4, 3]), 1.05, .95, 5.27).done(); },
    // Loose stacks on a flat bed, wider than the wheels
    wagon() { const k = kit().box('#c0392b', 2.6, .3, 6.5, 0, .95, 0).box('#c0392b', .2, 1.6, .2, -1.2, 1.7, -3.1).box('#c0392b', .2, 1.6, .2, 1.2, 1.7, -3.1); for (let y = 0; y < 3; y++) for (let z = 0; z < 4; z++) for (const q of [-1, 1]) if (z && (y < 2 || z % 3)) k.box((y + z + (q > 0)) % 2 ? '#ffd84a' : '#f2bb2c', 1.42, .66, 1.42, q * .74 + (y % 2 ? .06 : -.05), 1.45 + y * .7, -2.2 + z * 1.5, [0, (z - y) * .03, 0]).box('#a8641a', 1.44, .67, .08, q * .74 + (y % 2 ? .06 : -.05), 1.45 + y * .7, -2.2 + z * 1.5); for (const z of [-2.1, 2.1]) for (const q of [-1, 1]) k.cyl('#c0392b', .62, .62, .18, q * 1.3, .62, z, 14, [0, 0, 1.571]).cyl('#ffffff', .2, .2, .22, q * 1.3, .62, z, 10, [0, 0, 1.571]); return tail(k, 1.05, .95, 3.28).done(); },
    // A cone as tall as the van
    cone() { const k = kit().box('#ff9ad0', 2.2, .95, 5, 0, .95, 0).box('#ffffff', 2.15, 1.1, 3.7, 0, 1.95, .6).box('#22304a', 1.9, .7, .1, 0, 1.75, -1.28).box('#6fe0d0', 2.2, .5, 1.8, 0, 2, .5).box('#120820', 2.22, .2, 4.8, 0, .5, 0).cone('#d9893a', .85, 1.9, 0, 3.5, .6, 14).ball('#fff3f8', 1, 0, 5, .6, [1, .85, 1], 2).ball('#ff5fa8', .75, 0, 5.75, .6, [1, .8, 1], 2).ball('#e01c30', .3, 0, 6.45, .6, [1, 1, 1], 2); return tail(wheels(k, 2.2, .42, [-1.5, 1.6]), .9, 1.05, 2.53).done(); },
    // On a parade float, looking back at whoever is behind it
    duck() { const k = kit().box('#1fa2ff', 3.4, .7, 4.6, 0, .75, 0).box('#ffffff', 3.44, .2, 4.64, 0, 1, 0).ball('#ffd80a', 1.6, 0, 2.1, -.1, [1, .8, 1.25], 2).ball('#ffd80a', 1.05, 0, 3.6, .5, [1, 1, 1], 2).cone('#ffd80a', .6, 1.3, 0, 2.9, -2, 8).ball('#ff8a1a', .5, 0, 3.4, 1.55, [1.3, .4, 1], 2); for (const q of [-1, 1]) k.ball('#120820', .2, q * .45, 3.95, 1.32, [1, 1.3, .6], 2).ball('#ffffff', .07, q * .45 + .06, 4.05, 1.44, [1, 1, 1], 1).ball('#ffc400', .8, q * 1.45, 2.2, -.2, [.4, .7, 1.3], 2); return tail(wheels(k, 3.2, .4, [-1.5, 1.5]), 1.4, .75, 2.33).done(); },
    // Oncoming: a wall of a face with two huge headlights
    rig() { const k = kit().box('#ff5a00', 2.4, 1.14, 2.2, 0, 1.27, -3.1).box('#ff5a00',2.4,.17,2.3,0,3.22,-3.1).box('#22304a',2.28,1.36,.1,0,2.49,-2.1).box('#ffffff', 2.4, 2.7, 6, 0, 2.05, 1.2).box('#ff5a00', 2.44, .5, 6, 0, 1.7, 1.2).box('#22304a', 2.1, .12, .1, 0, 1.84, -4.22).box('#ffffff', 1.1, .95, .12, 0, 1.45, -4.24).box('#120820', 2.5, .5, .4, 0, .6, -4.25); for (let i = 0; i < 4; i++) k.box('#120820', 1, .09, .14, 0, 1.15 + i * .2, -4.26); for (let i = 0; i < 5; i++) k.box(i % 2 ? '#120820' : '#ffe11a', .5, .4, .06, -1 + i * .5, .62, -4.47); for (const q of [-1, 1]) k.cyl('#ffffff', .52, .52, .16, q * .82, 1.45, -4.24, 20, [1.571, 0, 0]).cyl(GLOW(1, .98, .8), .44, .44, .2, q * .82, 1.45, -4.26, 20, [1.571, 0, 0]).cyl('#c8ccd8', .13, .13, 2.4, q * 1.3, 2.6, -1.95, 8); for (const x of [-.8, 0, .8]) k.box(GLOW(1, .6, .05), .3, .2, .2, x, 3.2, -4.1); return tail(wheels(k, 2.4, .5, [-3, 1.8, 3.2]), .95, .95, 4.22).done(); }
  };
  const shapes = {}, white = vehMat('#ffffff'), glare = new T.MeshBasicMaterial({ map: canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(.3, 'rgba(255,240,170,.5)'); g.addColorStop(1, 'rgba(255,240,170,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }, false), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false });
  // The big yellow arrow that pops up before anyone changes lane
  const arrowM = [-1, 1].map(d => new T.MeshBasicMaterial({ map: arrow(d), side: T.DoubleSide, fog: false })), arrowG = new T.PlaneGeometry(1, 1), taxiM = new T.MeshBasicMaterial({ map: canvasTex(256, 96, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#120820'; x.font = '400 88px "Racing Sans One",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TAXI', w / 2, h / 2 + 5); }, false), side: T.DoubleSide });
  let driverNames;
  const occupants=new Map();
  const steering=new T.TorusGeometry(.255,.035,7,20);
  const trim=new T.MeshStandardMaterial({color:0x232534});
  const post=new T.BoxGeometry(.095,1,.095);
  function seatDriver(c,u){
    const anchor=TrafficDriver.seats[c.kind];
    if(!anchor)return;
    const name=driverNames[c.kind==='taxi'?2:c.kind==='rig'?4:1+c.id%5];
    const z=zoo(name),seat=new T.Group(),head=new T.Mesh(z.head,kartMat);
    u.driver=name;u.seat=seat;u.car=c;
    seat.position.set(...anchor);
    head.position.y=.51;head.scale.setScalar(.76);
    const chest=new T.Mesh(z.torso,kartMat);
    chest.position.set(0,-.56,-.24);
    chest.scale.setScalar(.75);
    const cab=u.cab=new T.Group();
    u.m.add(cab);seat.add(chest,head);cab.add(seat);
    const wheel=new T.Mesh(steering,trim);
    wheel.position.set(anchor[0],anchor[1]+.46,anchor[2]-.52);
    wheel.rotation.x=-.52;cab.add(wheel);
    const frame={rig:[1.12,-4.14,1.78,3.21],truck:[1.12,-3.87,1.4,2.88],
      taxi:[.86,-.94,1.1,2.28],van:[.94,-2.15,1.24,2.45],bus:[1.2,-5.16,2.58,4.25]}[c.kind];
    if(frame)for(const side of [-1,1]){
      const pillar=new T.Mesh(post,trim),[x,z,low,high]=frame;
      pillar.position.set(side*x,(low+high)/2,z);pillar.scale.y=high-low;cab.add(pillar);
    }
  }
  const makeCar = c => {
    const g = new T.Group(), m = new T.Mesh(shapes[c.kind] ||= SHAPE[c.kind](), c.kind === 'van' ? vehMat(PAINTS[c.id % PAINTS.length]) : white), sh = shadow(c.w * 1.4, c.l * 1.15), u = g.userData = { m, clean:m.geometry, hop: 0, vy: 0, rock: 0, up: 0, x: c.x, yaw: 0, l: c.l }; g.add(m, sh); m.rotation.order = 'YXZ';
    if (c.x1 !== undefined && (c.kind === 'weaver' || c.kind === 'bus')) { const b = u.board = new T.Mesh(arrowG, arrowM[0]); b.userData.size = c.kind === 'bus' ? 3.6 : 2.6; b.position.set(0, c.kind === 'bus' ? 5.2 : 2.6, c.kind === 'bus' ? 5.3 : .9); b.visible = false; g.add(b); }
    if (c.kind === 'taxi') { const t = new T.Mesh(arrowG, taxiM); t.scale.set(1.5, .56, 1); t.position.set(0, 2.59, .94); m.add(t); }
    if (c.kind === 'rig') { for (const q of [-1, 1]) { const h = new T.Mesh(arrowG, glare); h.scale.set(2.4, 2.4, 1); h.position.set(q * .82, 1.45, 4.5); g.add(h); } }
    seatDriver(c,u);
    g.matrixAutoUpdate = false; scene.add(g); return g;
  };

  /* ---------- The stretching driver ---------- */
  const N = CrashSim.N, S = CrashSim.CFG.S, SEAT = [[0, 1.17, 0], [0, .55, 0], [0, 0, 0], [-.27, .56, 0], [.27, .56, 0], [-.56, .5, .1], [.56, .5, .1], [-.8, .55, .3], [.8, .55, .3], [-.18, -.2, .42], [.18, -.2, .42], [-.2, -.62, .5], [.2, -.62, .5], [0, .35, -.75]].map(q => [q[0] * S, q[1] * S + .86, q[2] * S]);
  const BONES = [[3, 5, 'arm', .29, 0], [4, 6, 'arm', .29, 0], [5, 7, 'hand', .3, 0], [6, 8, 'hand', .3, 0], [2, 9, 'thigh', .46, -.13], [2, 10, 'thigh', .46, .13], [9, 11, 'shin', .43, 0], [10, 12, 'shin', .43, 0]];
  const a1 = V(), a2 = V(), a3 = V(), bx = V(), by = V(), bz = V(), MM = new T.Matrix4();
  function makeBody(name) {
    const roadPlane={value:new T.Vector4()},g = new T.Group(), z = zoo(name), q = env.ZOO[name], limbs = q.limbs(q), eye = { value: new T.Vector2(1, 1) }, ripple = {value: new T.Vector2()}, mat = kartMat.clone(), mesh = {}, skin=new T.Group(), add = geo => { const m = new T.Mesh(geo, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; skin.add(m); return m; };
    // Eyes bulge and ears trail: the head's points are labelled in fursona.js
    mat.onBeforeCompile = s => { kartMat.onBeforeCompile(s); s.uniforms.roadPlane=roadPlane; s.uniforms.springK = ripple; s.uniforms.eyeK = eye; s.vertexShader = 'attribute float part;uniform vec4 roadPlane;uniform vec2 springK;uniform vec2 eyeK;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
float swell=springK.y*sin(springK.x*21.-position.y*3.7);
transformed.xz*=1.+swell;
transformed.y*=1.-swell*.78;
if(part>.5&&part<2.5){vec3 c=vec3(part<1.5?-.255:.255,.595,-.5);transformed=c+(transformed-c)*vec3(eyeK.x,eyeK.y,1.+(max(eyeK.x,eyeK.y)-1.)*1.5);}
// Compress the last few centimetres of ears, muzzle and paws at the surface.
float clearance=dot(roadPlane,modelMatrix*vec4(transformed,1.));
if(clearance<.095){
  float floorH=.018+.077*exp((clearance-.095)/.077);
  vec3 d=roadPlane.xyz*mat3(modelMatrix);
  transformed+=d*((floorH-clearance)/max(.00001,dot(d,d)));
}
`); }; mat.customProgramCacheKey = () => 'gumdriver';
    mesh.body = add(q.body(q)); mesh.head = add(z.head); mesh.tail = add(z.tail); mesh.limbs = BONES.map(b => add(limbs[b[2]])); const rig=makeToonRig(T); skin.matrixAutoUpdate=false;g.add(skin);rig.attach(skin,mesh.limbs);rig.bindFlex(mesh.body,mesh.limbs); const sh = shadow(1.5, 1.5); sh.matrixAutoUpdate = false; g.add(sh); scene.add(g); g.visible = false;
    // A white ring on the road under the driver, so you can tell how high they are and where they will come down
    const spot = [[.95, 1.75, '#120820'], [1.1, 1.6, '#ffffff']].map(([a, b, c], i) => { const m = new T.Mesh(new T.RingGeometry(a, b, 32), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -3 - i, polygonOffsetUnits: -3 - i })); m.matrixAutoUpdate = false; m.frustumCulled = false; g.add(m); return m; });
    const P = Array.from({ length: N }, () => V());
    let flop;
    // Only the tumbling driver deforms. Leave the seated driver and other
    // racers using the unmodified meshes from the character cache.
    function prepare() {
      if (flop) return;
      mesh.head.geometry = z.head.clone();
      mesh.tail.geometry = z.tail.clone();
      flop = makeFlop(T, mesh.head.geometry, mesh.tail.geometry);
    }
    return { g, P, ripple, prepare, parts:[mesh.head,mesh.body,mesh.tail,...mesh.limbs], forget() { scene.remove(g);mat.dispose();for(const marker of spot)marker.material.dispose(); g.traverse(o => o.isMesh && o.geometry !== z.head && o.geometry !== z.tail && o.geometry.dispose()); },
      // X: 14 points as along, across and up from (s0, x0). pinch: how flat each part is
      pose(X, s0, x0, pinch, stretch, wide = 0, shut = 0, crash) {
        for (let i = 0; i < N; i++) { put(p, s0 + X[i * 3 + 2], x0 + X[i * 3], X[i * 3 + 1], F); P[i].set(F.x, F.y, F.z); }
        a1.subVectors(P[1], P[2]); const l = a1.length() || .001, k = clamp(l / (.55 * S), .4, 2.2), w = S * clamp(1 / Math.sqrt(k), .62, 1.5); a1.multiplyScalar(1 / l); a2.subVectors(P[4], P[3]); a2.addScaledVector(a1, -a2.dot(a1)); if (a2.lengthSq() < 1e-4) a2.set(1, 0, 0); a2.normalize(); a3.crossVectors(a2, a1);
        mesh.body.matrix.makeBasis(bx.copy(a2).multiplyScalar(w), by.copy(a1).multiplyScalar(k * S), bz.copy(a3).multiplyScalar(w)).setPosition(P[2]); mesh.tail.matrix.copy(mesh.body.matrix).setPosition(P[2]);
        const hp = clamp(1 - pinch[0] * .75, .45, 1), hw = 1 / Math.sqrt(hp), up = bz.subVectors(P[0], P[1]).normalize().clone(), hx = a2.clone().addScaledVector(up, -a2.dot(up)).normalize(), hz = V().crossVectors(hx, up); mesh.head.matrix.makeBasis(hx.multiplyScalar(S * hw * 1.05), up.clone().multiplyScalar(S * hp * 1.05), hz.multiplyScalar(S * hw * 1.05)).setPosition(a1.copy(P[0]).addScaledVector(up, -.5 * S * hp));
        prepare();
        const wall=crash.w.kind==='back'?0:-(Math.sign(crash.w.n?.[0])||1);
        const strength=.62+.38*clamp((crash.w.closing||crash.v)/43,0,1);
        const settle=crash.away==null?0:Math.max(0,crash.k/120-crash.away+Race.SET.tell);
        const clock=crash.rec?Race.SET.hold+crash.T+settle:crash.k/120;
        flop.pose(crash,clock,crash.rec,wall,strength);
        rig.flex(crash,clock,crash.rec);
        { const e = 1 + stretch * .55 + wide * .5; eye.value.set(lerp(e, 1.25, shut), lerp(e, .1, shut)); }
        BONES.forEach(([i, j, , L0, off], n) => { a1.copy(P[i]); if (off) a1.addScaledVector(a2, off * S); rig.segment(n, a1, P[j], L0, S, 1 + .5 * (pinch[j] || 0)); });
        rig.solve(P[2],P[1],P[0]);
        put(p, s0 + X[8], x0 + X[6], .07, F); const h = clamp(1.5 - X[7] * .16, .5, 1.4); sh.matrix.copy(basis(F)).multiply(MM.makeRotationX(-Math.PI / 2)).scale(V(h, h, 1)).setPosition(F.x, F.y, F.z);
        // Flatten in the banked road frame, even when landing upside down.
        // Leave the contact shadow and the landing marker on the asphalt.
        roadPlane.value.set(F.ux,F.uy,F.uz,.07-F.x*F.ux-F.y*F.uy-F.z*F.uz);
        skin.matrix.identity();
        const load=RunLanding.squash(crash);
        if(load>0) {
          const ground=basis(F).setPosition(F.x,F.y,F.z), flat=1-.57*load;
          const spread=1/Math.sqrt(flat);
          skin.matrix.copy(ground).scale(V(spread,flat,spread)).multiply(ground.invert());
        }
        // Compress along the face actually hit, including doors and roofs.
        if(crash.sc)for(const e of crash.b?.eps||[]){
          const age=crash.T-e.tp;
          if(e.i>2 || age<0 || age>.17 || e.peak<7 || crash.sc.boxes[e.o-1]?.car===undefined)continue;
          const n=V(e.n[0],e.n[1],-e.n[2]).transformDirection(basis(F));
          const pivot=P[e.i],axis=new T.Quaternion().setFromUnitVectors(V(0,1,0),n);
          const plane=new T.Matrix4().makeRotationFromQuaternion(axis).setPosition(pivot);
          const flat=1-.49*Math.min(1,e.peak/22)*Math.sin(Math.PI*Math.sqrt(age/.17));
          const spread=1/Math.sqrt(flat);
          skin.matrix.copy(plane).scale(V(spread,flat,spread)).multiply(plane.invert());
          break;
        }
        skin.matrixWorldNeedsUpdate=true;
        const big = clamp((X[7] - 1) / 2, 0, 1); spot.forEach((m, i) => { m.visible = big > .02 && !crash.pile && !crash.traffic; m.matrix.copy(sh.matrix).scale(V(big / h, big / h, 1)).setPosition(F.x + F.ux * (.03 + i * .03), F.y + F.uy * (.03 + i * .03), F.z + F.uz * (.03 + i * .03)); });
      } };
  }

  /* ---------- Karts ---------- */
  // A lighter copy of a shape for when it is far off: points in the same small cube become one
  const lite = new WeakMap(), lighter = g => {
    if (lite.has(g)) return lite.get(g); const P = g.attributes.position, n = P.count, ix = g.index, m = ix ? ix.count : n, C = .085, cell = new Map(), rep = new Uint32Array(n), I = [];
    for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) / C) + ',' + Math.round(P.getY(i) / C) + ',' + Math.round(P.getZ(i) / C); if (!cell.has(k)) cell.set(k, i); rep[i] = cell.get(k); }
    for (let i = 0; i < m; i += 3) {
      const a = rep[ix ? ix.getX(i) : i];
      const b = rep[ix ? ix.getX(i + 1) : i + 1];
      const c = rep[ix ? ix.getX(i + 2) : i + 2];
      if (a !== b && b !== c && a !== c) I.push(a, b, c);
    }
    const o = new T.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(I); o.boundingSphere = g.boundingSphere; lite.set(g, o); return o;
  };
  const detail = (A, near) => { if (A.near === near) return; A.near = near; for (const [m, g] of A.heavy) m.geometry = near ? g : lighter(g); };
  let race = null, actors = [], cars = [];
  const QF = new T.Quaternion(), QK = new T.Quaternion(), looseWheel = new T.CylinderGeometry(.5, .5, .5, 14);
  // Reserve the near half of the depth buffer for the tumbling kart in
  // its own pane. Its parts still depth-test against one another. Restore
  // normal depth after each mesh, including when draws are interleaved.
  let foregroundKart = null;
  function protectTumble(k) {
    function before(renderer) {
      if (foregroundKart === k) renderer.getContext().depthRange(0, .5);
    }
    function after(renderer) {
      if (foregroundKart === k) renderer.getContext().depthRange(0, 1);
    }
    k.traverse(o => {
      if (!o.isMesh) return;
      o.onBeforeRender = before;
      o.onAfterRender = after;
    });
  }
  function makeActor(r, name) {
    const g = new T.Group(), k = makeKart(name), u = k.userData; k.scale.setScalar(KART); k.traverse(o => { if (o.material === propMat) o.material = kartMat; }); g.add(k); const sh = shadow(2, 3.8); g.add(sh); scene.add(g);
    if (r.id) k.add(new T.Mesh(kit().box('#15171c', 1.96, .86, .06, 0, .78, 1.5).box('#ffd800', 1.8, .7, .08, 0, .78, 1.53).done(), kartMat));
    const ring = new T.Group(); for (const [a, b, c, y] of [[2.0, 2.7, '#120820', .05], [2.12, 2.58, '#ffffff', .07]]) { const m = new T.Mesh(new T.RingGeometry(a, b, 36), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.rotation.x = -1.571; m.position.y = y; ring.add(m); } g.add(ring);
    const wheels = u.wheels.map((w, i) => { const m = new T.Mesh(w.children[0].geometry, kartMat); m.scale.setScalar(KART * 1.06); m.visible = false; scene.add(m); return m; });
    // What flies off in a crash: the armor, in this kart's colour, and the steering wheel, which the driver does not let go of
    const paint = new T.MeshLambertMaterial({ color: r.id ? PAINT[(r.id - 1) % PAINT.length] : '#ff3a2a' }), dark = new T.MeshLambertMaterial({ color: '#22242c' }), bits = [[1.5, .4, .12], [1.5, .4, .12], [.12, .4, 1.3], [.12, .4, 1.3], [.8, .1, .9], [.5, .3, .5]].map((q, i) => { const m = new T.Mesh(new T.BoxGeometry(...q), i < 5 ? paint : dark); m.visible = false; scene.add(m); return { m, on: 0, r: V() }; }), wheel = { m: new T.Mesh(new T.TorusGeometry(.3, .07, 8, 18), dark), on: 0, r: V() }; wheel.m.visible = false; scene.add(wheel.m); bits.push(wheel);
    const heavy = []; k.traverse(o => { if (o.isMesh && o.geometry.attributes.position.count > 1500) heavy.push([o, o.geometry]); });
    if (r.id) { const t = canvasTex(256, 96, (x, w, h) => { x.fillStyle = '#ffd800'; x.fillRect(0, 0, w, h); x.fillStyle = '#120820'; x.font = '400 88px "Racing Sans One",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(r.name.toUpperCase(), w / 2, h / 2 + 6); }, false), m = new T.Mesh(new T.PlaneGeometry(1.86, .74), new T.MeshBasicMaterial({ map: t })); m.position.set(0, .78, 1.58); k.add(m); }
    protectTumble(k);
    return { r, g, k, u, pieces:RunWreck.pieces(T,scene), shapes:env.ZOO[name], heavy, near: true, sh, ring, wheels, bits, wheel, prints: [], flat: new Float32Array(N), shut: 0, punch: 0, drop: 0, T: 0, body: makeBody(name), squash: 0, lean: 0, cam: V(), look: V(), up: V(0, 1, 0), mix: 0, focus: null, fov: 64, forget() { this.pieces.dispose();scene.remove(g); wheels.forEach(w => scene.remove(w)); for (const b of bits) scene.remove(b.m); for (const q of this.prints) q.parent?.remove(q); this.body.forget(); } };
  }
  const PAINT = ['#1fa2ff', '#ff6ad5', '#35c43a', '#8a4bff', '#ff8a1a'];
  // Loose pieces keep crash time while the crash is on screen, so they hang in the air with the driver
  function toss(A, b, s, x, y, vs, vx, vy) { Object.assign(b, { on: 3, s, x, y, vs, vx, vy, w: 6 + Math.random() * 14 }); b.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); b.m.visible = true; }
  function fall(A, d) { for (const b of A.bits) if (b.on > 0) { b.on -= d; b.vy -= 26 * d; b.s += b.vs * d; b.x += b.vx * d; b.y += b.vy * d; at(p, b.s, F); const lim = F.hw + HX - .3; if (Math.abs(b.x) > lim) { b.x = Math.sign(b.x) * lim; b.vx *= -.6; } if (b.y < .15) { b.y = .15; b.vy = Math.abs(b.vy) * .5; b.vs *= .8; b.vx *= .8; b.w *= .6; } b.r.x += b.w * d; b.r.y += b.w * .7 * d; put(p, b.s, b.x, b.y, F); b.m.position.set(F.x, F.y, F.z); b.m.rotation.set(b.r.x, b.r.y, b.r.z); b.m.scale.setScalar(Math.min(1, b.on * 3)); if (b.on <= 0) b.m.visible = false; } }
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
  const rollAxis = new T.Vector3();
  function poseActor(A, dt, time) {
    const r = A.r, P = r.P, c = r.crash; A.squash *= Math.exp(-dt * 7);
    if (c?.tumble) {
      // Two ballistic arcs, rotating the complete seated rig around its
      // centre. Keep the shadow on the banked road and the camera level.
      const u = c.k / c.span, first = u < .57;
      const t = first ? u / .57 : Math.min(1, (u - .57) / .36);
      const height = 4 * t * (1 - t) * (first ? 2.35 : .94);
      const front = c.w.kind === 'back', side = c.w.n[0] || 1;
      rollAxis.set(front ? 1 : .28, 0, side * (front ? .25 : 1)).normalize();
      seated(A, true);
      A.drop = A.slip = A.lean = 0;
      A.at = null;
      A.g.visible = A.sh.visible = true;
      A.ring.visible = false;
      put(p, P.s, P.x, 0, F);
      A.g.position.set(F.x, F.y, F.z);
      A.g.quaternion.setFromRotationMatrix(basis(F, -P.h));
      A.k.scale.setScalar(KART);
      A.u.body.rotation.set(0,0,0);
      A.k.quaternion.setFromAxisAngle(rollAxis, opts.calm ? .45 * Math.sin(t * Math.PI) : 2 * Math.PI * t);
      A.k.position.set(0,-.75,0).applyQuaternion(A.k.quaternion);
      A.k.position.y += .75 + height * (opts.calm ? .35 : 1);
      return;
    }
    A.pieces.sample(c,c?.T||0,(o,x,y,z)=>{
      put(p,race.base(c)+z,c.x+x,y,F);o.position.set(F.x,F.y,F.z);
    });
    if (c) {
      A.g.visible=true;
      const t = c.k / 120, hold = Race.SET.hold, s0 = race.base(c), from = c.w.kind === 'back' ? c.s + c.w.vf * Math.min(t, hold) : c.s; seated(A, false); A.ring.visible = false; A.sh.visible = false;
      if (!c.rec || !c.rec.length || t <= hold) { // stuck like gum: the kart has stopped, the driver has not
        const e = 1 - (1 - clamp(t / hold, 0, 1)) ** 2.2, aim = c.aim; for (let i = 0; i < N; i++) { const w = [1, .62, .1, .6, .6, .5, .5, .12, .12, .1, .1, .02, .02, .35][i], q = SEAT[i]; const kick = i > 8 ? Math.sin(time * 34 + i * 2) * .16 * e : 0; X0[i * 3] = q[0] + aim * e * w * 1.05; X0[i * 3 + 1] = q[1] + e * w * .6 + Math.sin(time * 60 + i) * .035 * e + kick; X0[i * 3 + 2] = q[2] + e * w * 2.5; } PIN.fill(0); A.flat.fill(0); A.T = 0; A.loose = 0;
        A.body.pose(X0, from, c.x, PIN, e, .4 * e, 0, c); grip(A, from, c.x); at(p, from, F); put(p, from, c.x, 0, F); A.g.matrixAutoUpdate = true; A.g.quaternion.setFromRotationMatrix(basis(F)); A.g.position.set(F.x, F.y, F.z); A.k.position.set(0, 0, 0); A.k.quaternion.set(0, 0, 0, 1); A.k.scale.set(KART * (1 + .25 * e), KART * (1 - .12 * e), KART * (1 - .3 * e)); A.u.body.rotation.set(0, 0, 0);
        A.wheels.forEach((w, i) => { w.visible = false; A.u.wheels[i].visible = true; }); A.stretch = e; A.at = { s: from + X0[5] * .6, x: c.x + X0[3] * .7, y: 1.2 };
      } else {
        const f = frameOf(c), T_ = c.T || 0; const dT = Math.max(0, T_ - A.T); A.T = T_; A.body.ripple.value.x+=dt; A.body.ripple.value.y*=Math.exp(-dt*4); for (let i = 0; i < N; i++) PIN[i] = A.flat[i] = Math.max(Math.min(.95, f[61 + i] * 1.5), A.flat[i] * Math.exp(-dT * 16)); let st = 0;
        if (!A.loose && !c.example) { A.loose = 1; const v = c.v; A.bits.forEach((b, i) => b !== A.wheel && toss(A, b, s0 + (i < 1 ? 1.4 : i < 2 ? -1.4 : 0), c.x + (i === 2 ? -.9 : i === 3 ? .9 : 0), .7, v * (.15 + Math.random() * .4), (Math.random() - .5) * 14 + (c.w.n?.[0] || 0) * 6, 5 + Math.random() * 9)); }
        A.shut = Math.max(0, A.shut - dt * 3.2); const wide = c.next - T_ < .14 ? 1 : .35; fall(A, c.paid ? dt : dT); for (const [a, b] of [[0, 1], [1, 2]]) st = Math.max(st, Math.hypot(f[a * 3] - f[b * 3], f[a * 3 + 1] - f[b * 3 + 1], f[a * 3 + 2] - f[b * 3 + 2]) / (.58 * S) - 1); A.stretch = clamp(st, 0, 1); A.body.pose(f, s0, c.x, PIN, A.stretch, wide, smooth(A.shut * 1.6), c); if (A.wheel.on < 0) grip(A, s0, c.x);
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
    A.k.position.set(0, 0, 0); A.k.quaternion.set(0, 0, 0, 1); const q = A.squash; A.k.scale.set(KART * (1 + q * .22), KART * (1 - q * .16), KART * (1 - q * .1)); A.u.body.rotation.set(-(r.boosting ? .05 : r.braking ? -.06 : 0), 0, A.lean * .1 + (r.wob ? -r.wob.dir * .22 : 0)); A.u.body.position.y = Math.abs(Math.sin(time * 9)) * .03;
    wag(A.k, P.st + slip * .8, P.v, dt, time, r.id * 7); A.g.visible = true; A.ring.visible = r.safe > 0; A.ring.scale.setScalar(.75 + .25 * clamp(r.safe / Race.SET.safe, 0, 1));
  }
  // Persistent damage is built lazily from the race log. Each new dent
  // starts with the previous crushed skin, never the shared vehicle mesh.
  function damaged(u,q){
    if(!q.scars?.length)return shapes[q.kind];
    let count=u.baked||0;
    while(count<q.scars.length){
      const hit=q.scars[count],dir=q.kind==='rig'?-1:1;
      let contact;
      if(hit.point){
        const [x,y,z]=hit.point,[nx,ny,nz]=hit.normal;
        contact={p:[dir*clamp(x,-q.w/2,q.w/2),clamp(y,.1,q.h),-dir*clamp(z,-q.l/2,q.l/2)],
          n:[dir*nx,ny,-dir*nz]};
      }
      u.skin?.pose(q.scars[count-1].power);
      const old=u.skin?.g;
      u.skin=RunWreck.panel(T,old||shapes[q.kind],q,hit.offset||0,hit.ds,contact,hit.front);
      old?.dispose();
      u.baked=++count;
    }
    const hit=q.scars[count-1];
    u.skin.pose(hit.power*smooth((race.t-hit.at+.012)/.14),q.hinge);
    return u.skin.g;
  }
  const remnants=[],barGeo=new T.BoxGeometry(.87,.16,.22),lampGeo=new T.SphereGeometry(.16,8,6);
  const chrome=new T.MeshStandardMaterial({color:0xa8afb3,metalness:.5,roughness:.42});
  const lens=new T.MeshStandardMaterial({color:0xe9360e,emissive:0x721203});
  function roadside(s){
    race.road.scrap.forEach((o,i)=>{
      const visible=!o.spent && Math.abs(s-o.s)<320;
      let g=remnants[i];
      if(!g && visible){
        const a=actors[o.owner],kart=o.scrap==='kart',wheel=o.scrap==='wheel';
        g=remnants[i]=new T.Group();
        const src=kart?a.u.body.children[0]:wheel?a.wheels[o.index]:null;
        const m=src?new T.Mesh(src.geometry,kartMat):o.scrap==='lamp'?new T.Mesh(lampGeo,lens):new T.Mesh(barGeo,chrome);
        if(kart){
          m.scale.set(KART*1.08,KART*.69,KART*.76);
          m.rotation.set(.06,(i%2?1:-1)*.22,-.12);
          m.position.y=.06;
        }else if(wheel){
          m.scale.copy(src.scale);m.rotation.z=Math.PI/2;m.position.y=.16;
        }else {m.rotation.y=i*1.7;m.position.y=.14}
        m.castShadow=true;g.add(m,shadow(o.w*1.3,o.l*1.25));
        put(p,o.s,o.x,.02,F);g.matrixAutoUpdate=false;
        g.matrix.copy(basis(F)).setPosition(F.x,F.y,F.z);scene.add(g);
      }
      if(g)g.visible=visible;
      if(visible && o.roll!==undefined){
        put(p,o.s,o.x,.02,F);
        g.matrix.copy(basis(F)).setPosition(F.x,F.y,F.z);g.matrixWorldNeedsUpdate=true;
        const m=g.children[0];
        m.rotation.set(o.pitch,o.skew,o.roll+(o.scrap==='wheel'?Math.PI/2:0),'YXZ');
        m.position.y=o.lift+.16+Math.abs(Math.sin(o.roll))*o.w*.45;
      }
    });
  }
  // Traffic, as this viewer sees it: during their own crash, the vehicles in the crash move in its slowed second
  function posePassengers(viewer){
    const flights=race.drivers.flying;
    for(const [id,body] of occupants)if(!flights.has(id)){
      body.forget();occupants.delete(id);
    }
    for(const [id,c] of flights){
      if(!c.rec.length)continue;
      let body=occupants.get(id);
      const f=frameOf(c),visible=Math.abs(c.s+f[5]-viewer)<185;
      if(body)body.g.visible=visible;
      if(!visible)continue;
      if(!body){body=makeBody(cars[id].userData.driver);occupants.set(id,body)}
      body.g.visible=true;
      for(let i=0;i<N;i++)PIN[i]=Math.min(.95,f[61+i]*1.5);
      const stretch=clamp(Math.hypot(f[0]-f[3],f[1]-f[4],f[2]-f[5])/(.62*S)-1,0,1);
      body.pose(f,c.s,c.x,PIN,stretch,.8,RunLanding.squash(c),c);
    }
  }
  function poseCars(v,dt,time,observer) {
    const c = v.crash?.tumble ? null : v.crash, own = !observer && c?.sc && c.k / 120 > Race.SET.hold ? c.sc.boxes : null, s0 = c ? race.base(c) : 0;
    const viewer=observer||v.P.s;
    roadside(viewer);posePassengers(viewer);
    // A private skin per struck car. Derive contact from the recorded
    // throw, so rewind and alternate views never bake in future damage.
    const dents=new Map();
    for(const a of actors){
      const shot=a.r.crash;
      if(!shot?.example || !shot.rec?.length || !shot.sc)continue;
      for(const e of shot.b.eps){
        if(e.tp>shot.T || e.peak<7 || e.o<=0 || e.o>=100)continue;
        const b=shot.sc.boxes[e.o-1];
        if(b?.car===undefined || dents.has(b.car))continue;
        dents.set(b.car,{shot,e,b});
      }
    }
    cars.forEach((g, i) => {
      const q = race.cars[i], b = !q.stopped && own?.find(b => b.car === q.id), stuck = !b && c?.w.car === q && q.v < 0, tell = b && c.paid ? smooth(1 - (c.away - c.k / 120) / Race.SET.tell) : 0, zip = b && Math.abs(q.x - c.bx) > 2.4 ? tell : 0, X = b ? lerp(b.x + c.x, q.x, zip) : q.x, s = b ? lerp(s0 + b.z + b.vz * (c.T || 0), race.posOf(q), zip) : stuck ? c.s + (q.l + Race.KART.l) / 2 + c.w.vf * Math.min(c.k / 120, Race.SET.hold) : race.posOf(q), u = g.userData;
      if(u.seat)u.seat.visible=!q.ejected && Math.abs(s-viewer)<115;
      if(q.hinge && u.cab){
        u.cab.rotation.y=q.hinge;
        u.cab.position.set(1.95*Math.sin(q.hinge),0,1.95*(Math.cos(q.hinge)-1));
      }
      if(q.scars && Math.abs(s-viewer)<340)u.m.geometry=damaged(u,q);
      // Scrubbing the demo must never change the race.
      if(c?.example && c.w.car===q){
        if(u.dent?.crash!==c){
          u.dent?.g.dispose();
          u.dent={crash:c,...RunWreck.panel(T,shapes[q.kind],q,c.x-q.x,c.w.ds)};
        }
        u.dent.pose(Math.min(1,.5+c.w.closing/85));u.m.geometry=u.dent.g;
      }else if(u.dent){
        u.m.geometry=shapes[q.kind];
        if(!actors.some(a=>a.r.crash===u.dent.crash)){u.dent.g.dispose();u.dent=null}
      }
      const hit=dents.get(q.id);
      if(hit){
        const {shot,e,b}=hit;
        const source=u.dent && c?.w.car===q?u.dent.g:shapes[q.kind];
        if(u.bodyDent?.event!==e || u.bodyDent.source!==source){
          u.bodyDent?.g.dispose();
          u.bodyDent={event:e,source,...RunWreck.panel(T,source,q,0,undefined,RunWreck.contact(shot,e,b,q))};
        }
        u.bodyDent.pose(Math.min(1,e.peak/26)*smooth(Math.min(1,(shot.T-e.tp+.008)/.068)));
        u.m.geometry=u.bodyDent.g;
      }else if(u.bodyDent){
        if(u.m.geometry===u.bodyDent.g)u.m.geometry=shapes[q.kind];
        u.bodyDent.g.dispose();u.bodyDent=null;
      }
      g.visible = s > 5 && s < p.len - 10 && Math.abs(s - viewer) < 900; if (!g.visible) { u.seen = 0; return; } put(p, s, X, u.hop = Math.max(0, u.hop + u.vy * dt), F); g.matrix.copy(basis(F)).setPosition(F.x, F.y, F.z);
      // Hit by a flying driver: it hops, rocks and settles
      if (dt > 0) { u.vy = u.hop > 0 ? u.vy - 26 * dt : Math.max(0, u.vy); u.rock *= Math.exp(-dt * 2.4); }
      // Leaning into it: how fast it is moving across the road turns and tips it
      const side = u.seen && dt > 0 ? clamp((X - u.x) / dt, -9, 9) : 0; u.seen = 1; if (dt > 0) { u.x = X; u.yaw += (side - u.yaw) * Math.min(1, dt * 8); } const Y = q.kind === 'rig' ? Math.PI : 0;
      if(q.stopped){
        const roll=q.roll||0,pitch=q.pitch||0;
        u.m.rotation.set(pitch,Y+q.skew,roll,'YXZ');
        // Rotate about the mass centre. Lift the lowest oriented corner
        // off the road even during a roof-first bounce.
        const h=q.h/2,up=V(0,h,0).applyQuaternion(u.m.quaternion);
        const support=Math.abs(Math.cos(pitch))*(Math.abs(Math.cos(roll))*h+
          Math.abs(Math.sin(roll))*q.w*.5)+Math.abs(Math.sin(pitch))*q.l*.5;
        u.m.position.set(-up.x,(q.lift||0)+support-up.y,-up.z);
        if(q.kind==='rig')for(const child of g.children)if(child.material===glare)child.visible=false;
      }else if (q.kind === 'duck') { u.m.rotation.set(Math.sin(time * 2.1) * .03, -u.yaw * .05 + Math.sin(time * 1.3) * .1, Math.sin(time * 2.6) * .07); u.m.position.y = Math.abs(Math.sin(time * 2.6)) * .12; }
      else if (q.kind === 'wagon') u.m.rotation.set(0, -u.yaw * .05, Math.sin(time * 1.9 + q.id) * .045 + u.yaw * .04); else if (q.kind === 'taxi') u.m.rotation.set((20 - q.v) * .012, 0, Math.sin(time * 9 + q.id) * .008); else u.m.rotation.set(0, Y - u.yaw * .055, u.yaw * (q.kind === 'bus' ? .03 : .02));
      if (!q.motion && u.rock > .004) { u.m.rotation.z += Math.sin(time * 17) * u.rock; u.m.rotation.x += Math.cos(time * 14) * u.rock * .5; }
      const B = u.board; if (B) { u.up += ((q.sig ? 1 : 0) - u.up) * Math.min(1, dt * 14); B.visible = u.up > .03; if (B.visible) { if (q.sig) B.material = arrowM[q.sig > 0 ? 1 : 0]; const z = B.userData.size * u.up * (1 + .12 * Math.sin(time * 14)); B.scale.set(z, z, 1); } }
    });
    for (const A of actors) if (A.r !== v && !A.r.crash) { const b = own?.find(b => b.racer === A.r.id); if (b) { put(p, s0 + b.z + b.vz * (c.T || 0), b.x + c.x, 0, F); A.g.position.set(F.x, F.y, F.z); A.shifted = 1; } }
  }

  /* ---------- Cameras ---------- */
  const e1 = V(), e2 = V(), e3 = V(), u1 = V(), UP = V(0, 1, 0);
  function chase(A, s, x, v, o, l, u, back = 7, high = 3.5) {
    // Follow the selected branch as it opens, especially on a narrow split screen.
    const branch = smooth(at(p, s, F).island / 3);
    put(p, Math.max(1, s - back), x * (.86 + .13 * branch), high, F);
    o.set(F.x, F.y, F.z);
    put(p, s + clamp(v * .42, 13, 34), x * (.5 + .35 * branch), .9, F); l.set(F.x, F.y, F.z); at(p, s, F); const calm = opts.calm, most = calm ? 6 : 20, roll = clamp(F.bank * 57.3 * (calm ? .25 : .6), -most, most) / 57.3; u.set(F.rx, 0, F.rz).normalize().multiplyScalar(Math.sin(roll)).addScaledVector(UP, Math.cos(roll));
  }
  // The cutaway owns its transforms, visibility, sky uniforms and light rig.
  // Reuse immutable track buffer attributes, including the exact banked wall.
  const surroundings=scene.children.filter(o=>o.isMesh || o.isGroup);
  // Each driver can be in a different cutaway at the same instant. Never reuse
  // the other driver's transforms, elastic body, deformed panels or frame cache.
  const layers = [];
  function impactLayer(id) {
    if (!layers[id]) {
      const stageSky = new T.Mesh(sky.geometry, sky.material.clone());
      stageSky.frustumCulled = false;
      stageSky.renderOrder = -10;
      layers[id] = { stageSky, localScenery: new T.Group(), nearby: new T.Group(),
        replicas: new WeakMap(), render: makeImpactView(T, R3) };
    }
    return layers[id];
  }
  function clonePart(src, replicas) {
    if(replicas.has(src)) return replicas.get(src);
    let dst;
    if(src.isInstancedMesh) {
      dst=new T.InstancedMesh(src.geometry,src.material,src.count);
      // Overhead signs may be between the crash camera and the kart.
      if(!signs.has(src)) dst.instanceMatrix=src.instanceMatrix;
      dst.instanceColor=src.instanceColor;
    } else dst=src.isMesh?new T.Mesh(src.geometry,src.material):new T.Group();
    dst.frustumCulled=src.frustumCulled; dst.renderOrder=src.renderOrder;
    if(src.matrixAutoUpdate) src.updateMatrix();
    dst.matrixAutoUpdate=false;dst.matrix.copy(src.matrix);
    dst.receiveShadow=!!src.isMesh;
    for(const child of src.children) if(child.isMesh || child.isGroup) dst.add(clonePart(child, replicas));
    replicas.set(src,dst);
    return dst;
  }
  const bounded=new Set([...land,...patches,...chunks]);
  function capture(c, layer, driver) {
    const { localScenery, stageSky, nearby, replicas } = layer;
    const replica = src => clonePart(src, replicas);
    layer.snapshot?.dent?.g.dispose();
    let dent;
    const f=put(p,c.s,c.x,0,{}),origin=V(f.x,f.y,f.z);
    const frame=basis(f).setPosition(origin).scale(V(KART,KART,KART)),inverse=frame.clone().invert();
    localScenery.clear();nearby.clear();
    roadside(c.s);
    for(const g of remnants)if(g?.visible)localScenery.add(replica(g));
    localScenery.matrixAutoUpdate=false;localScenery.matrix.copy(inverse);
    localScenery.matrixWorldNeedsUpdate=true;
    for(const obj of surroundings) {
      if(obj===sky) continue;
      if(bounded.has(obj)) {
        const sphere=obj.geometry.boundingSphere;
        if(sphere && sphere.center.distanceTo(origin)>sphere.radius+1050) continue;
      }
      const clone=replica(obj);
      if(signs.has(obj)) {
        const tmp=new T.Matrix4(), center=V();
        clone.count=0;
        for(let i=0;i<obj.count;i++) {
          obj.getMatrixAt(i,tmp);center.setFromMatrixPosition(tmp).applyMatrix4(inverse);
          if(Math.abs(center.x)<3.8 && center.z>-10 && center.z<1.2) continue;
          clone.setMatrixAt(clone.count++,tmp);
        }
        clone.instanceMatrix.needsUpdate=true;
      }
      if(obj===sea) clone.matrix.makeTranslation(origin.x,-.6,origin.z);
      localScenery.add(clone);
    }
    const saved=sea.position.clone();
    dress(c.s); sea.position.copy(saved);
    for(const [k,u] of Object.entries(U)) {
      const out=stageSky.material.uniforms[k];
      if(out.value?.copy) out.value.copy(u.value); else out.value=u.value;
    }
    stageSky.quaternion.setFromRotationMatrix(basis(f)).invert();
    const moving=[];
    function vehicle(src,s,x,speed,yaw=0,isTarget=false) {
      const q=put(p,s,x,0,{}), node=new T.Group();
      node.matrixAutoUpdate=false;
      const base=inverse.clone().multiply(basis(q,yaw).setPosition(q.x,q.y,q.z));
      for(const child of src.children) {
        if(!child.visible && !isTarget) continue;
        const copy=replica(child);
        if(child===src.userData.m) {
          const seat=src.userData.seat;
          if(seat)replica(seat).visible=!src.userData.car.ejected;
          const original=shapes[race.cars[c.w.car?.id]?.kind];
          if(isTarget && original) {
            const previous=c.w.car.scars?.length>1?src.userData.skin?.g:null;
            dent=RunWreck.panel(T,previous||original,c.w.car,c.x-c.w.car.x,c.w.ds);
            copy.geometry=dent.g;
          }else copy.geometry=src.userData.skin?.g||src.userData.clean;
        }
        if(child.matrixAutoUpdate) child.updateMatrix();
        copy.matrix.copy(child.matrix);
        if(copy.isMesh) copy.castShadow=!child.material.transparent;
        node.add(copy);
      }
      moving.push({node,base,speed,isTarget});nearby.add(node);
    }
    for(const q of race.cars) {
      const hit=c.w.car===q;
      if(!hit && Math.abs(q.s-c.s)>155) continue;
      const s=hit && c.w.kind==='back'?c.s+(q.l+Race.KART.l)*.5:hit?c.s+(c.w.ds??0):q.s;
      const car=cars[q.id];
      if(!car) continue;
      vehicle(car,s,q.x,q.v,0,hit);
      if(q.kind==='rig') nearby.children[nearby.children.length-1].children[0].matrix.makeRotationY(Math.PI);
    }
    for(const a of actors) {
      if (a === driver) continue;
      const q=a.r.P;
      if(a.r.crash || Math.abs(q.s-c.s)>100) continue;
      const root=new T.Group(), body=replica(a.k);
      body.matrix.makeScale(KART,KART,KART);root.add(body);
      const b=put(p,q.s,q.x,0,{});
      moving.push({node:root,base:inverse.clone().multiply(basis(b,-q.h).setPosition(b.x,b.y,b.z)),speed:q.v});
      root.matrixAutoUpdate=false; nearby.add(root);
    }
    return {dent,localScenery,nearby,stageSky,moving,inverse,scale:KART,
      fog:new T.Fog(scene.fog.color,scene.fog.near/KART,scene.fog.far/KART),
      cameraSide:c.x>0?-1:1,light:U.sunD.value.clone().transformDirection(inverse),sunColor:U.sunC.value.clone()};
  }
  // Both cameras use the kart's road basis, including banking and elevation.
  // Recompute the local frame from the live kart, so a turn away still works.
  function drawImpact(c,box,opacity=1,driver=actors[0]) {
    const layer = impactLayer(driver.r.id);
    if (layer.key !== c) {
      layer.snapshot = capture(c, layer, driver);
      layer.key = c;
    }
    const { snapshot } = layer;
    const phase=RunLanding.phase(c,opts.crash==="short");
    let exit=null;
    if(!c.previewOnly && phase>.56) {
      const toLocal=snapshot.inverse;
      driver.body.g.updateMatrixWorld(true);
      exit={phase,parts:driver.body.parts,eye:cam.position.clone().applyMatrix4(toLocal),
        target:driver.look.clone().applyMatrix4(toLocal),
        up:cam.up.clone().transformDirection(toLocal),fov:cam.fov};
    }
    layer.render(driver,c,box,opts.shake,opts.calm,snapshot,opacity,
      null,exit);
  }
  function prewarm(panes) {
    // Grid and distance variants use the same shaders as the tumble.
    for (const actor of actors) for (const [, geometry] of actor.heavy) lighter(geometry);
    this.draw(panes, 0, 0);
  }
  function example(kind) {
    const pile=kind==='pile';
    if(pile)kind='back';
    const car=kind==='back'?(race.cars.find(q=>q.kind==='van')||race.cars[0]):null;
    const s=car?car.s-(car.l+Race.KART.l)*.5:Math.min(p.finish-50,Math.max(140,actors[0].r.P.s+120));
    const hw=at(p,s,{}).hw+Race.EDGE;
    const targets=pile?[-1,1].map((d,i)=>({x:d*1.9,y:.75,z:-12,hx:.7,hy:.75,hz:1.4,c:1,s:0,vz:74,racer:i+1})):null;
    const taxi=pile&&race.cars.find(q=>q.kind==='taxi');
    if(taxi)targets.push({car:taxi.id,x:-.25,y:taxi.h/2+.1,z:19,hx:taxi.w/2,hy:taxi.h/2,hz:taxi.l/2,c:1,s:0,vz:8});
    const c=RunLanding.record({k:0,example:true,s,x:car?car.x:hw,aim:0,v:68,seed:car?817:813,targets,
      w:{car,kind,vf:pile?24:car?car.v:0,closing:pile?44:car?Math.max(36,68-car.v):18,n:car?[0,-1]:[-1,0]}},hw+Race.WALL);
    if(pile){
      c.sc={boxes:[...c.boxes,{car:car.id,x:0,z:(car.l+Race.KART.l)*.5,vz:8}]};c.pile={root:0,count:1};c.children=[];
      for(const hit of c.b.ricochets){
        const b=c.boxes[hit.box],id=b.racer;
        if(!id || c.children[id] || hit.peak<Race.debrisLimit(hit.part))continue;
        c.pile.count++;
        // Transform the shared traffic into this driver's launch frame.
        const traffic=c.sc.boxes.filter(q=>q.car!==undefined).map(q=>({
          ...q,x:q.x-b.x,z:q.z+q.vz*(hit.t+.095)-b.z-b.vz*hit.t,
          hx:q.hx??car.w/2,hy:q.hy??car.h/2,hz:q.hz??car.l/2,y:q.y??car.h/2+.1,c:1,s:0
        }));
        const child=c.children[id]=RunLanding.record({example:true,pile:c.pile,start:hit.t,targets:traffic,
          x:c.x+b.x,s:race.base(c)+b.z+b.vz*hit.t,v:39,seed:817+id,
          w:{kind:'debris',n:[hit.side,0],closing:Math.min(48,hit.peak)}},hw+Race.WALL);
        child.sc={boxes:child.boxes};
      }
    }
    return c;
  }
  function drawReplay(c,box) {
    const phase=RunLanding.phase(c);
    c.T=0;
    if(phase<=.56)return drawImpact(c,box);
    // Sample the isolated recording without advancing the race or its clock.
    const A=actors[0],r=A.r;
    c.T=Math.min(c.rec.length/120,.42*phase+Math.max(0,phase-1)*(190/120-.42));
    if(c.pile)c.T=Math.min(c.rec.length/120,.15*phase+Math.max(0,phase-1)*.82);
    const f=frameOf(c);
    A.flat.fill(0);A.mix=1;A.T=c.T;A.wheel.on=0;A.wheel.m.visible=false;
    A.r={...r,crash:c,P:{...r.P,s:race.base(c)+f[5],x:c.x+f[3]}};
    const saved=[];
    try {
      c.children?.forEach((child,id)=>{
        const a=actors[id];saved.push([a,a.r]);
        if(c.T<child.start){
          const b=c.targets[id-1];
          a.r={...a.r,P:{...a.r.P,s:race.base(c)+b.z+b.vz*c.T,x:child.x,v:b.vz}};
          return;
        }
        const age=c.T-child.start;
        child.T=Math.max(0,age-.095);
        child.k=1+Math.floor(Math.min(1,age/.095)*48)+Math.round(child.T*120);
        a.flat.fill(0);a.T=child.T;a.wheel.on=0;a.wheel.m.visible=false;
        a.r={...a.r,crash:child,P:{...a.r.P,s:child.s,x:child.x}};
      });
      this.draw([{id:0,box}],0,c.T);
    } finally { A.r=r;for(const [a,original] of saved)a.r=original; }

  }

  const opts = { calm: false, shake: true, crash: 'full' };

  const inv = new T.Matrix4();
  function aim(A, dt, box) {
    if(box.drivers||box.slam){
      const points=[...occupants.values()].map(b=>b.P[1]);
      const t=box.slam||box.drivers,zoom=smooth((t-110)/40);
      put(p,442,-2,2.1,F);
      const target=V(F.x,F.y,F.z);
      let span=0;
      if(points.length){
        const mid=V();for(const q of points)mid.add(q);
        mid.multiplyScalar(1/points.length);target.lerp(mid,zoom);
        for(const q of points)span=Math.max(span,q.distanceTo(mid));
      }
      const truck=box.slam && occupants.get(1);
      const focus=truck?smooth((t-156)/64):0;
      if(truck){
        const a=truck.P[1],b=actors[1].r.crash?.rec?.length?actors[1].body.P[1]:a;
        const pair=smooth((t-325)/20);
        target.lerp(a.clone().lerp(b,.5*pair),focus);
        span=lerp(span,a.distanceTo(b)*.5*pair,focus);
      }
      const distance=Math.max(9.4-zoom*1.1,(span+2.5)*2.1*box.h/box.w,span*1.45+4);
      const arc=smooth((t-115)/50),low=smooth((t-176)/47);
      const rot=basis(F),eye=V(-.86+.74*arc-.72*focus,.19+.56*(arc-low)+.12*focus,.46+.48*arc-.42*focus)
        .normalize().multiplyScalar(distance).applyMatrix4(rot);
      cam.position.copy(target).add(eye);cam.up.set(F.ux,F.uy,F.uz);cam.lookAt(target);
      cam.fov=54;cam.aspect=box.w/box.h;cam.updateProjectionMatrix();cam.updateMatrixWorld();
      return;
    }
    if(box.roll){
      const t=box.roll,car=race.cars[0],driver=actors[1],q=driver.at;
      const chase=smooth((t-165)/72),follow=smooth((t-247)/62);
      const s=lerp(lerp(442,car.s,chase),q?.s??car.s,follow);
      const x=lerp(lerp(-2,car.x-1,chase),q?.x??car.x,follow);
      const h=lerp(2.15+(car.lift||0)*.56,q?.y??1.5,follow);
      const distance=(13.2-5*chase+1.6*follow)*Math.max(1,1.58*box.h/box.w);
      const side=lerp(.86,.47,chase);
      put(p,s-distance*Math.sqrt(1-side*side),x+distance*side,h+distance*.33,F);
      cam.position.set(F.x,F.y,F.z);cam.up.set(F.ux,F.uy,F.uz);
      put(p,s,x,h,F);cam.lookAt(F.x,F.y,F.z);
      cam.fov=55;cam.aspect=box.w/box.h;cam.updateProjectionMatrix();cam.updateMatrixWorld();
      return;
    }
    if(box.roadside){
      const s=box.roadside;
      const distance=Math.max(1,1.65*box.h/box.w)*(1+.55*smooth((s-434)/8));
      put(p,s-6.6*distance,8.5,6.3*distance,F);
      cam.position.set(F.x,F.y,F.z);cam.up.set(F.ux,F.uy,F.uz);
      put(p,s,-3,1.35,F);cam.lookAt(F.x,F.y,F.z);
      cam.fov=58;cam.aspect=box.w/box.h;cam.updateProjectionMatrix();cam.updateMatrixWorld();
      return;
    }
    const r = A.r, P = r.P, c = r.crash?.tumble ? null : r.crash, k = opts.calm ? 0 : opts.shake ? 1 : 0; let want = 0, s = P.s, v = P.v;
    if(c?.example)want=1;
    else if (c) { const t = c.k / 120, away = c.away || 3, view = opts.crash === 'full' ? c.away ? away - .3 : 99 : opts.crash === 'short' ? 1.9 : 0; want = t < view || c.dead && opts.crash !== 'off' ? 1 : 0; s = P.s; v = c.v * .75; if (want && A.mix < .02) A.focus = null; }
    A.mix = want > A.mix ? Math.min(want, A.mix + dt * 5) : Math.max(want, A.mix - dt * 3.2);
    const boost = r.boosting ? 1 : 0, back = 6.6 + v / 82 * .9 + (A.pull = lerp(A.pull || 0, boost * .8, Math.min(1, dt * 4))); chase(A, s, c ? clamp(c.x, -4, 4) : P.x, v, e1, e2, u1, back);
    // The view leads the road a little late, so a slide shows the kart's flank
    let fov = lerp(60, 70, clamp(v / 82, 0, 1)) + A.pull * 4;
    const follow=c?.rec?.length && (c.example || opts.crash==='full') && A.at;
    if(follow) {
      // Track the centre of the head, chest and hips directly. A damped
      // road-distance target falls several metres behind a fast launch.
      const f=frameOf(c),m=smooth(A.mix);
      const x=c.x+(f[0]+f[3]+f[6])/3, z=race.base(c)+(f[2]+f[5]+f[8])/3;
      const h=Math.max(.48,(f[1]+f[4]+f[7])/3);
      const side=c.x>0?-1:1, hw=at(p,z,F).hw;
      const radius=(opts.calm?5.5:4.7)*Math.max(1,.98*box.h/box.w);
      const lateral=clamp(x+side*radius*.87,-hw+.38,hw-.38);
      const behind=Math.sqrt(Math.max(1,radius*radius-(lateral-x)**2));
      put(p,z-behind,lateral,1.06+h*.83,F);
      e1.lerp(e3.set(F.x,F.y,F.z),m);
      put(p,z,x,h+.11,F);e2.lerp(e3.set(F.x,F.y,F.z),m);
      u1.lerp(e3.set(F.ux,F.uy,F.uz),m);
      fov=lerp(fov,44,m);
      if(c.pile){
        const group=actors.filter(o=>o.at && o.r.crash?.pile===c.pile).map(o=>o.at);
        for(const flight of race.drivers.flying.values())if(flight.pile===c.pile){
          const f=flight.rec.at(-1);
          group.push({x:flight.x+f[3],s:flight.s+f[5],y:f[4]});
        }
        c.children?.forEach((child,id)=>{
          if(c.T<child.start)group.push({x:child.x,s:actors[id].r.P.s,y:1.2});
        });
        if(group.length>1){
          const range=k=>{const v=group.map(o=>o[k]);return [Math.min(...v),Math.max(...v)]};
          const [xl,xr]=range('x'),[lo,hi]=range('s'),[bottom,top]=range('y');
          const cx=(xl+xr)/2,cz=(lo+hi)/2,cy=(bottom+top)/2+.32;
          const span=Math.hypot(xr-xl,hi-lo),aspect=box.w/box.h;
          const dist=Math.max(5.6,(span+3.9)/aspect*1.14,(top-bottom+4)*1.12)+span*.35;
          const blend=c.example?1:smooth(Math.min(1,(c.groupMix=(c.groupMix||0)+dt*4)));
          put(p,cz-dist*.87,cx+side*Math.min(hw*.55,dist*.39),cy+dist*.46,F);
          e1.lerp(e3.set(F.x,F.y,F.z),blend*m);
          put(p,cz,cx,cy,F);e2.lerp(e3.set(F.x,F.y,F.z),blend*m);
          fov=lerp(fov,53,blend*m);
        }
      }
    } else if (A.mix > 0 && A.at) {
      const q = A.at, f = A.focus ||= { s: q.s, x: q.x, y: q.y }, g = Math.min(1, dt * 20); f.s += (q.s - f.s) * g; f.x += (q.x - f.x) * g; f.y += (q.y - f.y) * g; const m = smooth(A.mix), side = f.x > 0 ? -1 : 1;
      at(p, f.s, F); { const up = clamp((f.y - 2) / 6, 0, 1); put(p, Math.max(1, f.s - 5 - up * 1.6), clamp(f.x + side * (3.1 - up), -F.hw, F.hw), Math.max(1.3, f.y * (.5 + up * .32) + 1.5), F); } e3.set(F.x, F.y, F.z); e1.lerp(e3, m); put(p, f.s + .3, f.x, f.y + .15, F); e3.set(F.x, F.y, F.z); e2.lerp(e3, m); A.punch *= Math.exp(-dt * 7); fov = lerp(fov, 52 - A.punch * (opts.calm ? 0 : 9), m);
    }
    if (!A.look.lengthSq()) A.look.copy(e2); const lag = A.mix > 0 ? 1 : Math.min(1, dt * 16); A.look.lerp(e2, lag); A.up.lerp(u1, c?.example?1:Math.min(1, dt * 5)).normalize();
    const shake = A.shake || 0;
    const tall = box.w / box.h < 1 ? 14 : 0; A.fov = lerp(A.fov, fov + tall, c?.example?1:Math.min(1, dt * 8)); cam.position.copy(e1); if (k && shake > .01) { cam.position.x += Math.sin(shake * 91) * shake * .22; cam.position.y += Math.cos(shake * 73) * shake * .22; }
    cam.up.copy(A.up); cam.lookAt(A.look); cam.fov = A.fov; cam.aspect = box.w / box.h; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }

  /* ---------- Puffs and sparks ---------- */
  const NP = 320, pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 4), pz = new Float32Array(NP), part = Array.from({ length: NP }, () => ({ l: 0 })); let pi = 0; const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('c', new T.BufferAttribute(pc, 4)); pg.setAttribute('z', new T.BufferAttribute(pz, 1)); const dots = new T.Points(pg, env.dots.clone()); dots.frustumCulled = false; dots.userData.road = 1; scene.add(dots);
  const puff = (q, n, spread, speed, life, size, grow, c, a, fall = 0) => { for (let i = 0; i < n; i++) { Object.assign(part[pi], { x: q.x + (Math.random() - .5) * spread, y: q.y + Math.random() * spread * .5, z: q.z + (Math.random() - .5) * spread, vx: (Math.random() - .5) * speed, vy: Math.random() * speed * .7, vz: (Math.random() - .5) * speed, l: life, L: life, s: size, g: grow, c, a, f: fall }); pi = (pi + 1) % NP; } };
  function motes(dt) { for (let i = 0; i < NP; i++) { const q = part[i]; if (q.l > 0) { q.l -= dt; q.vy -= q.f * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.s += q.g * dt; } const k = q.l > 0 ? q.l / q.L : 0; pp[i * 3] = q.x || 0; pp[i * 3 + 1] = q.y || 0; pp[i * 3 + 2] = q.z || 0; pz[i] = k ? q.s : 0; if (k) pc.set([...q.c, q.a * k], i * 4); else pc[i * 4 + 3] = 0; } for (const n of ['position', 'c', 'z']) pg.attributes[n].needsUpdate = true; }
  const spot = (A, side = 0) => { const r = A.r; if (A.at) put(p, A.at.s, A.at.x, A.at.y, F); else put(p, r.P.s + .3, r.P.x + side * .8, .5, F); return { x: F.x, y: F.y, z: F.z }; };

  return {
    scene, cam, path: p, opts, drawImpact, drawReplay, example, prewarm, get race(){return race;},
    get actors() { return actors; }, get looks() { return looks; },
    load(r, names) {
      driverNames=names;
      for (const layer of layers) if (layer) {
        layer.snapshot?.dent?.g.dispose();
        layer.key = layer.snapshot = null;
      }
      for(const b of occupants.values())b.forget();
      occupants.clear();

      for(const g of remnants)if(g)scene.remove(g);remnants.length=0; for (const a of actors) a.forget(); for (const c of cars) {c.userData.dent?.g.dispose();c.userData.bodyDent?.g.dispose();c.userData.skin?.g.dispose();scene.remove(c);} race = r; actors = r.racers.map((q, i) => makeActor(q, names[i])); cars = r.cars.map(makeCar); for (const q of part) q.l = 0; },
    // What just happened, as light and dust
    event(e) {
      const A = actors[e.id]; if (!A) return; let shake = A.shake || 0;
      if (e.type === 'rub' || e.type === 'knock') { puff(spot(A, e.side), e.type === 'knock' ? 12 : 5, .5, 9, .4, .28, 0, [1, .85, .3], 1, 14); A.squash = Math.max(A.squash, e.type === 'knock' ? .8 : .35); shake = Math.max(shake, e.type === 'knock' ? .5 : .15); }
      if (e.type === 'bang') { A.squash = 1; puff(spot(A), 10, .8, 8, .5, .9, 2, [1, 1, 1], .8); shake = .8; }
      if (e.type === 'crash') { A.body.ripple.value.set(0,0); A.printed = null; puff(spot(A), 26, 1, 14, .6, .4, 0, [1, .8, .2], 1, 14); puff(spot(A), 8, 1.8, 7, .5, 1, 3, [.95, .95, 1], .3); shake = 0; }
      if (e.type === 'hit') {
        const c = A.r.crash, b = c?.sc?.boxes[e.box], hard = clamp(e.peak / 22, 0, 1); A.body.ripple.value.set(0,hard*.24); A.shut = Math.max(A.shut, .5 + hard * .5); A.punch = Math.max(A.punch, hard);
        if (A.wheel.on < 0 && e.peak > 8 && e.what !== 'own kart' && c?.rec) { const f = frameOf(c), s0 = race.base(c); toss(A, A.wheel, s0 + f[23], c.x + f[21], Math.max(.4, f[22]), c.v * .4, (Math.random() - .5) * 8, 9); }
        if (b && b.car !== undefined && e.peak > 6) { const u = cars[b.car].userData; u.rock = Math.min(.3, u.rock + .06 + hard * .2); u.vy = Math.max(u.vy, 2 + hard * 4); }
        if (b && e.peak > 7 && (b.board !== undefined || b.car !== undefined) && !A.printed?.has(e.box)) { (A.printed ||= new Set()).add(e.box); print(A, b, frameOf(c), c.T || 0); }
        if (e.what === 'gong' || e.what === 'drum') puff(spot(A), 22, .6, 13, .5, .5, 0, [1, .8, .1], 1, 4);
        puff(spot(A), Math.min(10, 3 + e.peak * .3 | 0), .4, 7, .35, .45, .6, [1, .95, .5], 1, 6); shake = Math.max(shake, Math.min(.9, e.peak * .03)); }
      if(e.type==='roadHit'){
        const u=cars[e.car].userData;u.rock=e.hard?.24:.08;u.vy=e.hard?0:.85;
        put(p,e.s,e.x,.65,F);
        const origin={x:F.x,y:F.y,z:F.z};
        if(e.hard && e.target>=0)cars[e.target].userData.rock=.14;
        puff(origin,e.hard?42:9,1.6,14,.72,.48,.1,[1,.55,.08],1,16);
        if(e.hard)puff(origin,12,1.2,4,1.3,1.4,1,[.27,.24,.22],.75);
      }
      if(e.type==='ricochet'){
        const u=cars[e.car]?.userData;
        if(u){u.rock=.26;u.vy=3.6}
        const rival=actors[e.racer];
        if(rival){rival.squash=.8;puff(spot(rival),12,1,6,.4,.45,.2,[1,.8,.3],1,8)}
      }
      if (e.type === 'shunt') { A.drop = .34; puff(spot(A), 16, .8, 10, .5, .4, 0, [1, .8, .2], 1, 10); shake = 1; }
      if (e.type === 'back') puff(spot(A), 14, 1.5, 6, .4, .8, 2, [.6, 1, .8], .8);
      A.shake = shake;
    },
    // panes: [{ id, box }] with boxes in page pixels
    draw(panes, dt, time) {
      U.time.value = time;
      for (const A of actors) { A.shake = (A.shake || 0) * Math.exp(-dt * 6); poseActor(A, dt, time); const P = A.r.P; if (P.drift && dt > 0 && Math.random() < dt * 60) for (const q of [-1, 1]) puff(spot(A, q * 1.1), 1, .2, 2, .6, .5, 2.4, [.95, .95, 1], .55); if (A.r.boosting && dt > 0 && Math.random() < dt * 90) { put(p, P.s - 1.6, P.x, .5, F); puff({ x: F.x, y: F.y, z: F.z }, 2, .5, 2, .16, .6, 1.5, [.5, .85, 1], .95); } }
      // A streak behind a driver in the air
      if (dt > 0) for (const A of actors) if (A.r.crash && A.at && A.at.y > 1.6 && !A.r.crash.paid) { put(p, A.at.s, A.at.x, A.at.y, F); puff({ x: F.x, y: F.y, z: F.z }, 1, .15, .4, .55, .7, 0, [1, 1, 1], .6); }
      motes(dt);
      // Culling in one pane must never hide a distant player in the next.
      for (const a of actors) a.inWorld = a.g.visible;
      const multi = panes.length > 1;
      if (multi) R3.setScissorTest(true);
      for (const { id, box, split, shot } of panes) {
        if (multi) {
          R3.setViewport(box.x, box.H - box.y - box.h, box.w, box.h);
          R3.setScissor(box.x, box.H - box.y - box.h, box.w, box.h);
          for (const a of actors) a.g.visible = a.inWorld;
        }
        const A = actors[id], c = split ? shot : A.r.crash;
        const phase=c && !c.tumble?RunLanding.phase(c,opts.crash==='short'):1;
        const active=!box.roadside && (split || id===0) && c && (split || c.w.kind!=='debris') && (c.example||opts.crash!=='off') && phase<1;
        const opacity=active?smooth((1-phase)/.066):0;
        // Keep following the live ragdoll offscreen during the breakdown.
        // Once the preview is opaque, only one scene needs a full render.
        if (active && opacity>=.999) {
          aim(A,dt,box);
          drawImpact(c,box,1,A);
          continue;
        }
        if (panes.length === 1) R3.setViewport(box.x, box.H-box.y-box.h, box.w, box.h);
        for (const o of actors) if (o.shifted) { o.shifted = 0; put(p, o.r.P.s, o.r.P.x, 0, F); o.g.position.set(F.x, F.y, F.z); } poseCars(A.r, dt, time,box.roadside); aim(A, dt, box); const near = (l, d) => { for (const m of l) { const b = m.geometry.boundingSphere; m.visible = b.center.distanceTo(cam.position) < d + b.radius; } }; near(patches, 850); near(chunks, 1300); near(land, 1500); dress(box.roadside||A.r.P.s);
        for (const o of actors) for (const b of o.bits) if (b.on) b.m.visible = b.m.position.distanceTo(cam.position) > 3.4; // never let a loose piece fill the view
        for (const o of actors) detail(o, o === A || o.g.position.distanceTo(cam.position) < 16);
        for (const o of actors) o.g.visible = o.g.visible && o.g.position.distanceTo(cam.position) < 600;
        const tumble = !box.roadside && c?.tumble;
        const kartDistance = tumble ? cam.position.distanceTo(A.g.position) : 0;
        for (const g of cars) {
          if (!g.visible) continue;
          const e = g.matrix.elements;
          const d = Math.hypot(e[12] - cam.position.x, e[13] - cam.position.y, e[14] - cam.position.z);
          if (d < Math.max(5.5, g.userData.l / 2 + 2.6)) g.visible = false;
          // Include the ends of long, angled vehicles as the kart passes through.
          else if (tumble && d < kartDistance + g.userData.l) foregroundKart = A.k;
        }
        // Nothing may stand between the camera and a driver in the air
        if (!box.roadside && A.at && A.mix > .5) cars.forEach((g, i) => { if (!g.visible) return; const q = race.cars[i]; inv.copy(g.matrix).invert(); a1.copy(cam.position).applyMatrix4(inv); a2.copy(e2).applyMatrix4(inv); for (let k = 0; k < 9; k++) { a3.lerpVectors(a1, a2, k * .1); if (Math.abs(a3.x) < q.w / 2 && Math.abs(a3.z) < q.l / 2 && a3.y > 0 && a3.y < q.h) { g.visible = false; return; } } });
        for (const o of actors) if (o !== A && !o.r.crash) { const d = o.r.P.s - A.r.P.s, near = o.g.position.distanceTo(cam.position) < 4.2 || !A.r.crash && d < -1.8 && d > -11 && Math.abs(o.r.P.x - A.r.P.x) < 2.6; o.k.visible = !near; }
        dots.material.uniforms.h.value = box.h * R3.getPixelRatio() * .9; sky.position.copy(cam.position); hemi.color.set('#c6dfff'); hemi.groundColor.set('#786c62'); looks?.light(); if (looks) looks.draw(undefined, panes.length > 1 || c?.example || box.roadside ? box : undefined); else R3.render(scene, cam); for (const o of actors) o.k.visible = true;
        foregroundKart = null;
        if(active) drawImpact(c,box,opacity,A);
      }
      if (multi) {
        R3.setScissorTest(false);
        R3.setViewport(0, 0, innerWidth, innerHeight);
      }
    }
  };
};
