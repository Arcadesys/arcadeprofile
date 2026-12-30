// Dismounts: in a big crash the people in the car fly out, flop along the road and score for everything they hit.
// Each body is 13 weights joined by sticks. If this file is missing, a crash is just the car tumbling.
window.makeDolls = ({ scene, kit, mat, ground, nearest, NR, at, DS, cars, live, headOf, tailOf, puff }) => {
  const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const PART = ['Head', 'Chest', 'Bottom', 'Shoulder', 'Shoulder', 'Elbow', 'Elbow', 'Hand', 'Hand', 'Knee', 'Knee', 'Foot', 'Foot'];
  const WORTH = [2, 1.3, 1.6, 1, 1, .8, .8, .6, .6, .8, .8, .6, .6];
  const POSE = [[0, 1.17, 0], [0, .55, 0], [0, 0, 0], [-.27, .56, 0], [.27, .56, 0], [-.56, .5, -.1], [.56, .5, -.1], [-.8, .55, -.3], [.8, .55, -.3], [-.18, -.2, -.42], [.18, -.2, -.42], [-.2, -.62, -.5], [.2, -.62, -.5]];
  const STICKS = [[0, 1], [1, 2], [1, 3], [1, 4], [3, 4], [2, 3], [2, 4], [0, 3], [0, 4], [3, 5], [4, 6], [5, 7], [6, 8], [2, 9], [2, 10], [9, 11], [10, 12]];
  // Pairs that may not fold closer than this, so limbs stay limbs
  const APART = [[9, 10, .28], [11, 12, .26], [11, 2, .45], [12, 2, .45], [7, 1, .36], [8, 1, .36], [7, 8, .22], [9, 1, .5], [10, 1, .5], [5, 0, .5], [6, 0, .5], [11, 1, .7], [12, 1, .7], [7, 0, .5], [8, 0, .5]];
  // What the roadside is made of: radius, height, name, bounciness
  const SOLID = { palm: [.4, 7.6, 'palm tree'], cypress: [.8, 8, 'cypress'], tree: [.6, 6.5, 'tree'], sakura: [.6, 6, 'cherry tree'], snowpine: [.9, 8, 'pine tree'], redwood: [1.5, 30, 'redwood'], bush: [1, 1.1, 'bush', .2], cactus: [.5, 4.4, 'cactus', .8], boulder: [1.6, 1.8, 'boulder'], mesa: [11, 28, 'mesa'], pole: [.15, 1.4, 'marker post'], umbrella: [1.5, 2.9, 'beach umbrella', 1.15], villa: [4.4, 7, 'villa'], chalet: [4.4, 6, 'chalet'], vine: [1.4, 1.5, 'grape vine', .2], windmill: [2.6, 11, 'windmill'], tower: [7.6, 46, 'skyscraper'], neon: [7.6, 46, 'skyscraper'], lamp: [.2, 8, 'lamp post'], neonlamp: [.2, 7.8, 'neon lamp'], billboard: [2.6, 9.8, 'billboard'], lantern: [.5, 2.8, 'stone lantern'], pagoda: [4, 16, 'pagoda'], stack: [3, 12, 'sea stack'], column: [1, 8.5, 'ancient column'], temple: [6.5, 11, 'temple'], pyramid: [13, 14, 'pyramid'], obelisk: [.8, 9, 'obelisk'], torch: [.3, 3.4, 'torch'], crystal: [1.2, 5.4, 'ice crystal'], spike: [1.6, 6, 'lava spike'], deadtree: [.4, 5.4, 'dead tree'], block: [1.7, 1.5, 'road block'], arrL: [1, 2.6, 'road sign'], arrR: [1, 2.6, 'road sign'] };
  const TALL = c => c.l > 7 ? 3.4 : c.l > 4.8 ? 2.2 : 1.5;

  /* ---------- The ground exactly as it is drawn ---------- */
  const CELL = 12, grid = new Map(), corner = (i, j) => { const k = i + ',' + j; let h = grid.get(k); if (h === undefined) grid.set(k, h = ground(i * CELL, j * CELL)); return h; };
  const S = {};
  function surface(x, z) {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), u = x / CELL - i, v = z / CELL - j;
    const a = corner(i, j), b = corner(i + 1, j), c = corner(i, j + 1), d = corner(i + 1, j + 1), land = lerp(lerp(a, b, u), lerp(c, d, u), v);
    const n = nearest(x, z), q = n.d - n.edge, road = q < .85 ? 0 : q < 7 ? -.02 - (q - .85) * .016 : q < 19 ? -.12 - (q - 7) * .115 : -99;
    S.q = q; S.side = n.sg; S.th = n.p.th[n.i]; S.road = n.y; S.lat = n.d * n.sg; S.edge = n.edge; S.p = n.p; S.s = n.s; S.wild = land > n.y + road;
    S.sx = (lerp(b, d, v) - lerp(a, c, v)) / CELL; S.sz = (lerp(c, d, u) - lerp(a, b, u)) / CELL;
    S.y = Math.max(land, n.y + road); return S;
  }

  /* ---------- Bodies ---------- */
  const limb = (c, r, l, end, er) => kit().cyl(c, r * .85, r, l, 0, l / 2, 0, 8).ball(c, r, 0, 0, 0, [1, 1, 1], 1).ball(end, er, 0, l, 0, [1, 1, 1.25], 1).done();
  const person = (hair, long) => { const k = kit().ball('#eab68e', .2, 0, 0, 0, [1, 1.12, 1], 2).ball(hair, .215, 0, .05, .045, [1, 1.05, 1], 2).ball('#eab68e', .04, 0, -.02, -.21, [1, 1, 1], 1); for (const s of [-1, 1]) k.ball('#1c1420', .03, s * .075, .03, -.185, [1, 1.2, .6], 1); if (long) k.ball(hair, .17, 0, -.14, .12, [1.1, 1.4, .7], 1); return k.done(); };
  const LOOK = {
    driver: { shirt: '#2f6fd0', legs: '#2b3350', skin: '#eab68e', shoe: '#f4f4f0', size: 1.3, thick: .085, wide: .25, headR: .22, headAt: 0, head: () => person('#2c1c18') },
    passenger: { shirt: '#ffffff', legs: '#e0457a', skin: '#f0c09a', shoe: '#c4161a', size: 1.24, thick: .078, wide: .23, headR: .22, headAt: 0, head: () => person('#ffce48', 1) }
  };
  const looks = new Map();
  function lookOf(who, z) {
    let l = looks.get(who); if (l) return l;
    const o = LOOK[who] || { shirt: z.shirt, legs: z.legs || z.fur, skin: z.skin || z.fur, shoe: z.shoe || z.pale, size: 1.12, thick: .13, wide: .36, headR: .5, headAt: -.5, head: () => headOf(who), tail: () => tailOf(who) };
    const t = o.thick, torso = z?.body ? z.body(z) : kit().ball(o.shirt, o.wide, 0, .42, 0, [1, 1, .74], 2).ball(o.shirt, o.wide * .92, 0, .2, 0, [1, 1, .76], 2).ball(o.legs, o.wide * .9, 0, 0, 0, [1, .8, .82], 2).done();
    l = { ...o, geo: { torso, head: o.head(), tail: o.tail?.(), arm: limb(o.shirt, t, .29, o.shirt, t), hand: limb(o.skin, t * .85, .3, o.skin, t * 1.35), thigh: limb(o.legs, t * 1.25, .46, o.legs, t * 1.1), shin: limb(o.legs, t, .43, o.shoe, t * 1.5), ...z?.limbs?.(z) } };
    looks.set(who, l); return l;
  }
  const UP = V(0, 1, 0), X = V(), Y = V(), Z = V(), M = new T.Matrix4(), D = V(), toe = V(), knee = V();
  class Doll {
    constructor(who, z, seat, yaw, vel, spin, scale = 1) {
      const l = this.l = lookOf(who, z), s = this.s = l.size * scale, c = Math.cos(yaw), n = Math.sin(yaw);
      this.p = POSE.map(([x, y, zz], i) => { if (!i && l.headR < .4) y -= .2; return V(seat.x + (x * c + zz * n) * s, seat.y + y * s, seat.z + (-x * n + zz * c) * s); });
      const mid = this.p[1]; this.q = this.p.map(p => { D.copy(p).sub(mid).cross(spin).add(vel).multiplyScalar(-1 / 120); return p.clone().add(D); });
      this.len = STICKS.map(([a, b]) => this.p[a].distanceTo(this.p[b])); this.r = PART.map((_, i) => i ? (i < 3 ? l.wide * .8 : l.thick * 1.25) * s : l.headR * s); this.cool = PART.map(() => 0); this.wet = 0;
      const g = this.g = new T.Group(), add = geo => { const m = new T.Mesh(geo, mat); m.scale.setScalar(s); m.frustumCulled = false; g.add(m); return m; };
      this.torso = add(l.geo.torso); this.head = add(l.geo.head); if (l.geo.tail) this.tail = add(l.geo.tail);
      this.bits = [[3, 5, 'arm'], [4, 6, 'arm'], [5, 7, 'hand'], [6, 8, 'hand'], [2, 9, 'thigh'], [2, 10, 'thigh'], [9, 11, 'shin'], [10, 12, 'shin']].map(([a, b, k], i) => ({ a, b, k, m: add(l.geo[k]), hip: i === 4 ? -.13 : i === 5 ? .13 : 0 }));
      scene.add(g);
    }
    pose(time) {
      const p = this.p, s = this.s; Y.copy(p[1]).sub(p[2]).normalize(); X.copy(p[4]).sub(p[3]); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z);
      this.torso.position.copy(p[2]); this.torso.quaternion.setFromRotationMatrix(M);
      if (this.tail) { this.tail.position.copy(p[2]).addScaledVector(Z, .1 * s); this.tail.quaternion.copy(this.torso.quaternion); this.tail.rotateX(Math.sin(time * 11) * .3); }
      for (const b of this.bits) { D.copy(p[b.a]).addScaledVector(X, b.hip * s); b.m.position.copy(D); D.subVectors(p[b.b], D).normalize(); if (b.k === 'arm' || b.k === 'hand') { b.m.quaternion.setFromUnitVectors(UP, D); continue; } toe.crossVectors(X, D).normalize(); knee.crossVectors(D, toe); b.m.quaternion.setFromRotationMatrix(M.makeBasis(knee, D, toe)); }
      const side = D.copy(X); Y.copy(p[0]).sub(p[1]).normalize(); Z.crossVectors(side, Y).normalize(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z);
      this.head.position.copy(p[0]).addScaledVector(Y, this.l.headAt * s); this.head.quaternion.setFromRotationMatrix(M);
    }
  }

  /* ---------- One dismount ---------- */
  let dolls = [], props = [], hits = [], t = 0, total = 0, count = 0, still = 0, start = V(), slow = 0, jolt = 0, off = V(), fresh = 0, lava = false, sea = false, splashed = 0, kicked = false, soft = false;
  // Aftertouch: `prey` is the rival you are flying at, `slams` the ones you have hit this fall
  let prey = null, along = 0, diff = 0, slams = 0, held = 0, lean = 0, bumps = [], fly = { s: 0, x: 0, v: 0, land: 1 };
  // GRIP: how hard you can home in on a rival, sideways speed and push. REACH: how far from a rival still counts as a hit, in metres (more for another player, who will not slow down)
  const GRIP = { side: 5, push: 14 }, REACH = .2, met = new Map();
  const MAXSLAM = 3, ahead = c => c.p.base + c.s - fly.s;
  const N = V(), O = V(), vel = V(), look = V();
  function gather(p) {
    props = []; const m = new T.Matrix4();
    for (const L of live()) for (const g of L.p.chunks.values()) for (const o of g.children) {
      const k = o.isInstancedMesh && SOLID[o.userData.ty]; if (!k) continue;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); const e = m.elements, s = Math.hypot(e[0], e[1], e[2]); if (Math.hypot(e[12] - p.x, e[14] - p.z) < 420) props.push({ x: e[12], y: e[13], z: e[14], r: k[0] * s, h: k[1] * s, name: k[2], e: k[3] ?? .5 }); }
    }
  }
  function touch(d, i, n, pen, o, name, e, grip, dt) {
    const p = d.p[i], q = d.q[i]; vel.copy(p).sub(q).multiplyScalar(1 / dt).sub(o); const vn = vel.dot(n); p.addScaledVector(n, pen);
    if (vn < 0) {
      vel.addScaledVector(n, -vn); vel.multiplyScalar(1 - grip); vel.addScaledVector(n, vn < -2 ? -vn * e : 0).add(o); q.copy(p).addScaledVector(vel, -dt);
      const hard = -vn;
      if (hard > 3.5 && d.cool[i] <= 0) {
        d.cool[i] = .16; const n2 = Math.round(12 * Math.pow(Math.min(hard, 60), 1.5) * WORTH[i]); if (!soft) total += n2; count++; hits.push({ part: PART[i], name, n: n2, hard, soft, car: o.lengthSq() > 0 });
        if (hard > 15 && fresh <= 0) { slow = .1; fresh = .45; } jolt = Math.max(jolt, Math.min(1.2, hard / 22));
        for (let k = 0; k < Math.min(7, hard / 4); k++) { const a = Math.random() * 6.28, f = 2 + Math.random() * 5; puff(p.x, p.y + .1, p.z, Math.cos(a) * f, 1 + Math.random() * 4, Math.sin(a) * f, .45, .34, 0, [1, .85, .3], 1, -9); }
      }
    } else q.addScaledVector(n, pen);
  }
  // Where the body is on the road, how fast it goes, and which rival it can reach. Steering picks the one on that side
  function aim(dt, steer) {
    const p = dolls[0].p[2], q = dolls[0].q[2]; surface(p.x, p.z); const sn = Math.sin(S.th), cs = Math.cos(S.th), up = (p.y - q.y) / dt, high = Math.max(0, p.y - S.road - .8);
    fly = { s: S.p.base + S.s, x: S.lat, v: ((p.x - q.x) * sn - (p.z - q.z) * cs) / dt, side: ((p.x - q.x) * cs + (p.z - q.z) * sn) / dt, land: (up + Math.sqrt(up * up + 34 * high)) / 17 };
    held = steer ? .6 : held - dt; let best = 1e9, was = prey; prey = null;
    if (!dolls[0].wet && slams < MAXSLAM && Math.abs(fly.x) < S.edge + 9) for (const c of cars) if (c.role && !c.wr) { const g = ahead(c); if (g < -3 || g > 60) continue; const k = Math.abs(c.x - fly.x - steer * 4) * 1.5 + g * .2 - (c === was ? 3 : 0) - (c.role === 'human' ? 6 : 0); if (k < best) { best = k; prey = c; } }
    diff = prey ? prey.x - fly.x : 0;
    // Rivals slow down to meet you, see `pace`. Another player will not, so steering at one also carries you up the road to them
    along = prey?.role === 'human' && held > 0 ? clamp((prey.v + ahead(prey) / Math.max(.4, fly.land) - fly.v) * 6, -10, 110) : 0;
    // Steering towards a rival homes in on them. Otherwise you have the air to yourself
    if (prey && (steer * diff > 0 || held > 0 && Math.abs(diff) < 1)) return Math.max(-GRIP.push, Math.min(GRIP.push, (Math.max(-GRIP.side, Math.min(GRIP.side, diff * 3.2)) + (prey.vx || 0) - fly.side) * 8));
    return steer * fly.side > 16 ? 0 : steer * 34;
  }
  // A body landing on a rival: you bounce up for another go, at them or at someone else
  function slam(c) {
    bumps.push(c); met.set(c, t); slams++; slow = .16; fresh = .45; still = 0; jolt = 1.2; if (slams >= MAXSLAM) return; const f = Math.max(fly.v, c.v + 5), sn = Math.sin(S.th), cs = Math.cos(S.th);
    for (const d of dolls) for (let i = 0; i < 13; i++) d.q[i].set(d.p[i].x - (sn * f + cs * fly.side * .3) / 120, d.p[i].y - (11 + Math.random()) / 120, d.p[i].z - (-cs * f + sn * fly.side * .3) / 120);
  }
  function step(dt, steer, kick) {
    t += dt; slow -= dt; fresh -= dt; if (kick) kicked = true;
    const near = []; for (const c of cars) if (!c.wr) { const b = at(c.p, c.s), cs = Math.cos(b.th), sn = Math.sin(b.th), x = b.x + cs * c.x, z = b.z + sn * c.x; if (Math.hypot(x - dolls[0].p[2].x, z - dolls[0].p[2].z) < 45) near.push({ c, x, z, y: b.y, cs, sn, w: c.w / 2, l: c.l / 2, h: TALL(c), v: c.v, vx: c.vx || 0, name: c.role ? c.name : c.l > 7 ? 'truck' : c.l > 4.8 ? 'van' : 'car' }); }
    let speed = 0; const push = aim(dt, steer);
    for (const d of dolls) {
      surface(d.p[2].x, d.p[2].z); const sx = (Math.cos(S.th) * push + Math.sin(S.th) * along) * dt * dt, sz = (Math.sin(S.th) * push - Math.cos(S.th) * along) * dt * dt, drag = d.wet ? .965 : .9992;
      for (let i = 0; i < 13; i++) {
        const p = d.p[i], q = d.q[i]; d.cool[i] -= dt; let vx = (p.x - q.x) * drag + sx, vy = (p.y - q.y) * drag - (d.wet && p.y < .1 ? -5 : 17) * dt * dt, vz = (p.z - q.z) * drag + sz;
        if (kick) { vy += 10.5 * dt; vx += Math.sin(S.th) * 7 * dt; vz -= Math.cos(S.th) * 7 * dt; } q.copy(p); p.x += vx; p.y += vy; p.z += vz;
      }
      for (let k = 0; k < 7; k++) {
        STICKS.forEach(([a, b], i) => { D.subVectors(d.p[b], d.p[a]); const l = D.length() || 1e-4, f = (l - d.len[i]) / l * .5; d.p[a].addScaledVector(D, f); d.p[b].addScaledVector(D, -f); });
        for (const [a, b, m] of APART) { D.subVectors(d.p[b], d.p[a]); const l = D.length() || 1e-4, w = m * d.s; if (l < w) { const f = (l - w) / l * .5; d.p[a].addScaledVector(D, f); d.p[b].addScaledVector(D, -f); } }
      }
      for (let i = 0; i < 13; i++) {
        const p = d.p[i], q = d.q[i], r = d.r[i]; surface(p.x, p.z); O.set(0, 0, 0);
        const inTun = S.p.tun && S.s > S.p.tun[0] && S.s < S.p.tun[1], c = Math.cos(S.th), n = Math.sin(S.th), rail = S.edge + 5.6, lat = Math.abs(S.lat);
        if (inTun) { const a = S.lat / (S.edge + 7 - r), b = (p.y - S.road + .4) / (9.4 - r), m = Math.hypot(a, b); if (m > 1 && b > 0) { N.set(-a * c, -b, -a * n).normalize(); touch(d, i, N, Math.min(1.5, (m - 1) * 8), O, 'tunnel wall', .5, .1, dt); } }
        else if (p.y - r < S.road + .8 && Math.abs(lat - rail) < r + .12) {
          const was = Math.abs((q.x - p.x) * c * S.side + (q.z - p.z) * n * S.side + lat) < rail ? -1 : 1, top = S.road + .85 - (p.y - r);
          if (top < .3) N.set(0, 1, 0); else N.set(c * S.side * was, 0, n * S.side * was); touch(d, i, N, top < .3 ? top : r + .12 - (lat - rail) * was, O, 'guard rail', .55, .08, dt);
        }
        if (sea && S.y < 0 && p.y < .2) { if (!d.wet) { d.wet = 1; if (!splashed++) { const b = 2500; total += b; count++; hits.push({ part: 'Splash', name: lava ? 'lava' : 'sea', n: b, hard: 20 }); } for (let k = 0; k < 34; k++) { const a = Math.random() * 6.28, f = 1 + Math.random() * 5; puff(p.x, .3, p.z, Math.cos(a) * f, 5 + Math.random() * 9, Math.sin(a) * f, .9, .7, 1, lava ? [1, .5, .1] : [.85, .95, 1], .9, -16); } } continue; }
        const pen = S.y + r - p.y; if (pen > 0) { if (S.wild) N.set(-S.sx, 1, -S.sz).normalize(); else N.set(0, 1, 0); touch(d, i, N, Math.min(pen * N.y, 1.2), O, S.q < .5 ? 'road' : S.q < 1 ? 'curb' : 'ground', S.q < .9 ? .46 : .34, S.q < .9 ? .035 : .06, dt); }
        for (const o of props) {
          const dx = p.x - o.x, dz = p.z - o.z, R = o.r + r; if (dx > R || dx < -R || dz > R || dz < -R || p.y > o.y + o.h + r || p.y < o.y - 1) continue; const m = Math.hypot(dx, dz) || 1e-3; if (m >= R) continue;
          const top = o.y + o.h + r - p.y; O.set(0, 0, 0); if (top < R - m || (o.e > 1 && p.y > o.y + 1.6)) N.set(0, 1, 0); else N.set(dx / m, .12, dz / m).normalize(); touch(d, i, N, Math.min(1.2, Math.min(top, R - m)), O, o.name, o.e, .06, dt);
        }
        for (const o of near) {
          const dx = p.x - o.x, dz = p.z - o.z, a = dx * o.cs + dz * o.sn, b = dx * o.sn - dz * o.cs, pa = o.w + r - Math.abs(a), pb = o.l + r - Math.abs(b), pc = o.y + o.h + r - p.y; if (pa <= 0 || pb <= 0 || pc <= 0) continue;
          O.set(o.sn * o.v + o.cs * o.vx, 0, -o.cs * o.v + o.sn * o.vx);
          if (pc < pa && pc < pb) N.set(0, 1, 0); else { if (pa < pb) N.set(o.cs * Math.sign(a), .3, o.sn * Math.sign(a)); else N.set(o.sn * Math.sign(b), .45, -o.cs * Math.sign(b)); N.normalize(); }
          soft = !!o.c.role; touch(d, i, N, Math.min(.8, pa, pb, pc), O, o.name, .6, .1, dt); soft = false;
        }
        // Nothing may leave faster than a cannonball
        D.subVectors(p, q); const v = D.length(), top = 85 * dt; if (v > top) q.copy(p).addScaledVector(D, -top / v);
      }
      speed = Math.max(speed, D.subVectors(d.p[2], d.q[2]).length() / dt);
    }
    if (t > .25 && slams < MAXSLAM) hit: for (const o of near) if (o.c.role && !(t - met.get(o.c) < .5)) for (const d of dolls) { const p = d.p[2], dx = p.x - o.x, dz = p.z - o.z; const reach = o.c.role === 'human' ? 1.4 : REACH; if (Math.abs(dx * o.cs + dz * o.sn) < o.w + reach && Math.abs(dx * o.sn - dz * o.cs) < o.l + reach && p.y < o.y + o.h + .5) { slam(o.c); break hit; } }
    still = speed < 2.2 || dolls[0].wet ? still + dt : 0;
    return t > .8 && still > (dolls[0].wet ? 1.1 : .4) || t > (slams ? 6.5 : 5.5) || slams >= MAXSLAM && t > 3 && still > .1;
  }
  return {
    get on() { return dolls.length > 0; }, get total() { return total; }, get count() { return count; }, get time() { return t; },
    // Slow at the moment of the crash and on the hardest hits, close to full speed in between
    get rate() { return t < .22 ? .3 : slow > 0 ? .22 : .92; },
    get far() { return dolls.length ? Math.hypot(dolls[0].p[2].x - start.x, dolls[0].p[2].z - start.z) : 0; },
    get at() { return dolls[0].p[2]; }, get bodies() { return dolls; },
    throw(crew, yaw, v, side, theme) {
      this.clear(); lava = theme.name === 'Ember Caldera'; sea = !!theme.sea; t = total = count = still = slow = fresh = jolt = splashed = slams = held = lean = 0; hits = []; bumps = []; met.clear(); prey = null;
      const sn = Math.sin(yaw), cs = Math.cos(yaw);
      for (const [i, c] of crew.entries()) {
        const f = v * (.62 + Math.random() * .1 - i * .08), up = 7.6 + v * .045 + Math.random() * 2.5, sd = side * .45 + (i ? 3.5 : -1) * (Math.random() * .6 + .5);
        dolls.push(new Doll(c.who, c.zoo, c.seat, -yaw, V(sn * f + cs * sd, up, -cs * f + sn * sd), V((Math.random() - .5) * 5 + cs * 6, (Math.random() - .5) * 7, (Math.random() - .5) * 5 + sn * 6), c.scale));
      }
      start.copy(dolls[0].p[2]); gather(start); off.set(0, 0, 0);
    },
    // Which way to steer (-1, 0, 1) to hit the rival being aimed at
    get prey() { return prey; }, get side() { return Math.abs(diff) < 1 ? 0 : Math.sign(diff); }, get slams() { return slams; },
    // A few rivals bunch up ahead of a flying body, and the one you aim at arrives where you come down. The rest hang back out of reach, however big the pack is
    pace(c, i) { const g = ahead(c); return c === prey && held > 0 ? Math.max(8, Math.min(90, fly.v - g / Math.max(.3, fly.land))) : Math.max(12, Math.min(90, fly.v + ((i < 3 ? 18 + i * 11 : -12 - i * 5) - g) * .8)); },
    step, takeBumps() { const b = bumps.filter(c => !c.wr); bumps = []; return b; }, takeHits() { const h = hits; hits = []; return h; }, takeJolt() { const j = jolt; jolt = 0; return j; },
    road() { surface(dolls[0].p[2].x, dolls[0].p[2].z); return { p: S.p, s: S.s }; },
    // Follow from behind, along the road, so the next thing to be hit is always in view
    camera(cam, dt, shake) {
      const p = dolls[0].p[2]; if (!off.lengthSq()) { off.copy(cam.position).sub(p); look.copy(p); }
      surface(p.x, p.z); const far = (dolls[0].s < 1 ? 5.4 : 7.2) + (prey ? 3 : 0); D.set(-Math.sin(S.th) * far, far * .36, Math.cos(S.th) * far); off.lerp(D, 1 - Math.exp(-dt * 5)); cam.position.copy(p).add(off);
      const y = surface(cam.position.x, cam.position.z).y; cam.position.y = Math.max(cam.position.y, Math.max(y, 0) + 1.1);
      cam.position.x += (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake; look.lerp(p, 1 - Math.exp(-dt * 30)); D.copy(p); D.y -= .35;
      // Lean the view towards the rival you are flying at, so both stay in the picture
      lean += ((prey ? 1 : 0) - lean) * Math.min(1, dt * 4); D.x += Math.sin(S.th) * 9 * lean; D.z -= Math.cos(S.th) * 9 * lean; D.y += .5 * lean; cam.up.set(0, 1, 0); cam.lookAt(D);
    },
    // Call when a character's description changes, so its next fall uses the new parts
    forget(who) { const l = looks.get(who); if (l) for (const k of ['arm', 'hand', 'thigh', 'shin', 'torso']) l.geo[k].dispose(); looks.delete(who); },
    pose(time) { for (const d of dolls) d.pose(time); },
    // Online: `pack` is this fall as numbers to send, `puppet` takes them in for someone else's, and `follow` moves the body towards the last ones received
    pack(id) { return { p: dolls[0].p.flatMap(v => [v.x, v.y, v.z].map(n => Math.round(n * 100) / 100)), f: [fly.s, fly.x, fly.v, fly.land].map(n => Math.round(n * 100) / 100), y: prey ? id(prey) : 0, h: held > 0 ? 1 : 0 }; },
    puppet(o, c) { const d = dolls[0], first = !d.to; d.to = o.p; prey = c; held = o.h ? .6 : 0; if (o.f?.length === 4 && o.f.every(Number.isFinite)) fly = { s: o.f[0], x: o.f[1], v: o.f[2], land: o.f[3] }; if (first) this.follow(1); },
    follow(k) { const d = dolls[0]; if (d?.to) d.p.forEach((v, i) => { v.x += (d.to[i * 3] - v.x) * k; v.y += (d.to[i * 3 + 1] - v.y) * k; v.z += (d.to[i * 3 + 2] - v.z) * k; }); },
    clear() { for (const d of dolls) scene.remove(d.g); dolls = []; props = []; grid.clear(); }
  };
};
