// Armor: seven moulded plastic panels round the nose and sides of a kart. Each panel is a sheet of points held in place by springs and
// tied to its neighbours. A knock throws the points nearest to it the way the hit was going. What moves too far to spring back stays
// there, so panels cave in, crease and buckle where they were hit, and the next hit carries on from that shape. A worn panel loses one
// of its two ends and drags on the road, and a spent one comes off. How much is left, and what that means for crashing, is up to index.html.
// Parts: 0 1 2 nose left, middle, right. 3 4 left side front, back. 5 6 right side front, back.
window.makeBumpers = ({ T, scene, mat }) => {
  // U points along a panel and W across it, from the inner lip over the top and down to the bottom edge: distance out, height
  const U = 10, SECTION = [[-.1, .62], [-.06, 1.12], [.16, 1.1], [.46, .62], [.3, .2]], W = SECTION.length, N = U * W, PARTS = 7, VERTS = ((U - 1) * (W - 1) * 2 + (W - 2) * 2) * 3;
  const CLEAN = [.8, .8, .82], GOUGE = [.95, .52, 0];
  // mount, free, loose: how firmly the lip, the rest, and a panel's hanging end are held. damp: how soon it stops shaking. give: how far a
  // point can move and still spring back, m. push: how hard a knock throws the points. size: how wide a dent is, and how much a harder hit widens it. far: the most a point can end up from where it was moulded
  const CRUSH = { mount: 420, free: 230, loose: 14, damp: 8, give: .035, push: .34, most: 17, size: [.34, .011], gouge: [.16, .3], far: .8 };
  // Half width, nose, tail and height of the outline the panels follow, and how far in they can be crushed at the sides, wheels and nose
  const SHAPE = { kart: { w: 1.34, f: -2.42, b: 1.7, tall: 1, side: .97, wheel: 1.3, nose: -1.85 }, car: { w: 1.02, f: -2.3, b: 1.8, tall: .85, side: .82, wheel: .92, nose: -1.9 } };
  const path = (s, i, t) => {
    if (i === 1) return [(t - .5) * .74 * s.w, s.f];
    if (i < 3) { const k = i ? 1 : -1, u = i ? t : 1 - t, a = Math.max(0, u - .35) / .65; return [k * s.w * (.39 + .61 * Math.sin(Math.min(1, u * 1.15) * 1.571)), s.f + .75 * a * a]; }
    const k = i < 5 ? -1 : 1, z0 = s.f + .82, mid = (z0 + s.b) / 2, back = i % 2 === 0; return [k * s.w, back ? mid + .03 + t * (s.b - mid - .03) : z0 + t * (mid - z0 - .03)];
  };
  // The panel as it was moulded. Point u, w is at u * W + w
  const sheet = (s, i) => { const l = [];
    for (let u = 0; u < U; u++) { const t = u / (U - 1), [x, z] = path(s, i, t), p = path(s, i, Math.max(0, t - .05)), q = path(s, i, Math.min(1, t + .05)), k = i > 2 && i < 5 ? -1 : 1, len = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = k * (q[1] - p[1]) / len, nz = -k * (q[0] - p[0]) / len; for (const [o, y] of SECTION) l.push([x + nx * o, y * s.tall * (i < 3 ? .8 : 1), z + nz * o]); }
    return l; };
  const FACES = (() => { const l = []; for (let u = 0; u < U - 1; u++) for (let w = 0; w < W - 1; w++) { const a = u * W + w, b = a + 1, c = a + W, d = c + 1; if ((u + w) % 2) l.push(a, b, c, b, d, c); else l.push(a, b, d, a, d, c); } for (const e of [0, (U - 1) * W]) for (let w = 1; w < W - 1; w++) l.push(e, e + w, e + w + 1); return l; })();
  const TIES = (() => { const l = []; for (let u = 0; u < U; u++) for (let w = 0; w < W; w++) { const a = u * W + w; if (u < U - 1) l.push([a, a + W]); if (w < W - 1) l.push([a, a + 1]); if (u < U - 1 && w < W - 1) l.push([a, a + W + 1]); } return l; })();
  const geo = n => { const g = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * VERTS * 3), 3)); return g; };
  // Write a panel into a geometry as flat facets, so every crease shows. dents: how far each point has been pushed, which scrapes the white off and shows the amber plastic under it
  function skin(g, part, X, dents) {
    const P = g.attributes.position.array, M = g.attributes.normal.array, C = g.attributes.color.array; let o = part * VERTS * 3; if (!X) { P.fill(0, o, o + VERTS * 3); return; }
    for (let f = 0; f < FACES.length; f += 3) {
      const a = X[FACES[f]], b = X[FACES[f + 1]], c = X[FACES[f + 2]], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]], l = Math.hypot(...n) || 1;
      const d = dents ? (dents[FACES[f]] + dents[FACES[f + 1]] + dents[FACES[f + 2]]) / 3 : 0, k = Math.max(0, Math.min(1, (d - CRUSH.gouge[0]) / (CRUSH.gouge[1] - CRUSH.gouge[0])));
      for (const q of [a, b, c]) for (let i = 0; i < 3; i++, o++) { P[o] = q[i]; M[o] = n[i] / l; C[o] = CLEAN[i] + (GOUGE[i] - CLEAN[i]) * k; }
    }
  }
  const fresh = g => { for (const k in g.attributes) g.attributes[k].needsUpdate = true; };

  /* ---------- Loose pieces ---------- */
  const scrap = Array.from({ length: 24 }, () => { const m = new T.Mesh(geo(1), mat); m.visible = false; m.frustumCulled = false; scene.add(m); return { m, l: 0, v: [0, 0, 0], w: [0, 0, 0], y: 0 }; }); let next = 0;
  // X: the panel's points in the space of `from`. vel: how fast it leaves, in the world
  function toss(from, X, dents, vel) {
    const q = scrap[next++ % scrap.length], c = [0, 0, 0]; for (const x of X) for (let k = 0; k < 3; k++) c[k] += x[k] / X.length; skin(q.m.geometry, 0, X.map(x => x.map((v, k) => v - c[k])), dents); fresh(q.m.geometry);
    from.updateWorldMatrix(true, false); from.matrixWorld.decompose(q.m.position, q.m.quaternion, q.m.scale); q.y = q.m.position.y; q.m.position.set(...c).applyMatrix4(from.matrixWorld);
    q.v = vel.slice(); q.w = [0, 1, 2].map(() => (Math.random() - .5) * 18); q.l = 2.6; q.m.visible = true;
  }
  const turn = new T.Quaternion(), ax = new T.Vector3();
  function fly(dt) { if (dt > 0) for (const q of scrap) if (q.l > 0) {
    q.l -= dt; const p = q.m.position; q.v[1] -= 22 * dt; p.x += q.v[0] * dt; p.y += q.v[1] * dt; p.z += q.v[2] * dt;
    if (p.y < q.y + .12 && q.v[1] < 0) { p.y = q.y + .12; q.v[1] *= -.45; q.v[0] *= .75; q.v[2] *= .75; for (let k = 0; k < 3; k++) q.w[k] *= .6; }
    const w = ax.set(...q.w).length(); if (w > .01) q.m.quaternion.premultiply(turn.setFromAxisAngle(ax.multiplyScalar(1 / w), w * dt)); if (q.l <= 0) q.m.visible = false; else if (q.l < .4) q.m.scale.multiplyScalar(Math.max(.5, 1 - dt * 6)); } }

  /* ---------- One kart's set ---------- */
  function rig(parent) {
    const m = new T.Mesh(geo(PARTS), mat); m.frustumCulled = false; parent.add(m); let shape = '', panel = [], stir = 0; const has = Array(PARTS).fill(1);
    // H: as moulded. B: the shape it has been bent to. X, V: where each point is now, and its speed. soft: weak spots, so it folds unevenly
    const build = i => { const H = sheet(SHAPE[shape], i), copy = () => H.map(x => x.slice()); panel[i] = { H, B: copy(), X: copy(), V: H.map(() => [0, 0, 0]), dents: H.map(() => 0), soft: H.map((_, n) => (n % W ? .6 : .35) + Math.random() * .8), len: TIES.map(([a, b]) => Math.hypot(H[a][0] - H[b][0], H[a][1] - H[b][1], H[a][2] - H[b][2])), free: 0 }; stir = 1; };
    const inward = i => i < 3 ? [0, 1] : [i < 5 ? 1 : -1, 0];
    // Panels crush up against the kart, not through it
    const stop = (X, i) => { const s = SHAPE[shape]; if (i < 3) { if (X[2] > s.nose && Math.abs(X[0]) < s.side) X[2] = s.nose; } else { const k = i < 5 ? -1 : 1, lim = X[2] > .5 || Math.abs(X[2] + 1.2) < .45 ? s.wheel : s.side; if (X[0] * k < lim) X[0] = lim * k; } };
    const me = {
      mesh: m,
      // A knock on part i. power: closing speed, m/s. at: 0 to 1 along the part. dx, dz: the way it pushes, if not straight in and a little back
      hit(i, power, at = .5, dx, dz) {
        const c = panel[i]; if (!c) return; const [ix, iz] = inward(i), px = dx ?? ix, pz = dz ?? (i < 3 ? iz : .4), P = c.X[Math.round(at * (U - 1)) * W + 3], size = CRUSH.size[0] + CRUSH.size[1] * power, hard = Math.min(CRUSH.most, power * CRUSH.push); stir = 1.5;
        for (let n = 0; n < N; n++) { const X = c.X[n], d = Math.hypot(X[0] - P[0], (X[1] - P[1]) * .7, X[2] - P[2]) / size, k = Math.exp(-d * d) * hard * c.soft[n], V = c.V[n]; V[0] += px * k; V[2] += pz * k;
          // The plastic it displaces has to go somewhere: a ring round the dent buckles up and out
          const r = Math.exp(-((d - 1.5) ** 2) * 5) * hard * .6 * (c.soft[n] - .35); V[0] -= ix * r; V[2] -= iz * r; V[1] += r * .8 - k * .3; }
        if (!c.free) c.end = at < .5 ? -1 : 1;
      },
      // left: how much of each part remains, 0 to 1. move: the kart's own speed in the world, so lost pieces carry on with it
      step(dt, id, left, sway, move) {
        if (id !== shape) { shape = id; for (let i = 0; i < PARTS; i++) build(i); }
        for (let i = 0; i < PARTS; i++) { const l = left[i], was = has[i]; if (l === was) continue; stir = Math.max(stir, 1); if (l > was + .01) build(i); else if (l <= 0) { const o = inward(i); toss(m, panel[i].X, panel[i].dents, [move[0] * .8 - move[3] * o[0] * 5 + move[4] * o[1] * 3, 4 + Math.random() * 3, move[2] * .8 - move[4] * o[0] * 5 - move[3] * o[1] * 3]); } has[i] = l; if (l < .3 && !panel[i].free) panel[i].free = panel[i].end || 1; }
        if (!(stir > 0) || !(dt > 0) && stir < 1) return; stir -= dt; const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, g = m.geometry;
        for (let i = 0; i < PARTS; i++) { if (has[i] <= 0) { skin(g, i); continue; } const c = panel[i]; if (c.free) stir = Math.max(stir, .5);
          for (let t = 0; t < n; t++) {
            for (let j = 0; j < N; j++) { const X = c.X[j], V = c.V[j], B = c.B[j], H = c.H[j], u = j / W | 0, hung = c.free && (c.free > 0 ? u >= U / 2 : u < U / 2), k = hung ? CRUSH.loose : j % W ? CRUSH.free : CRUSH.mount, dm = Math.exp(-CRUSH.damp * (hung ? .4 : 1) * h);
              for (let a = 0; a < 3; a++) V[a] = (V[a] + (B[a] - X[a]) * k * h) * dm; if (hung) { V[1] -= 12 * h; V[0] += sway * h * 1.5; }
              for (let a = 0; a < 3; a++) X[a] += V[a] * h; if (X[1] < .12) { X[1] = .12; V[1] = Math.abs(V[1]) * .4; } stop(X, i);
              // Pushed further than it can spring back: it stays there
              if (!hung) { const e = [X[0] - B[0], X[1] - B[1], X[2] - B[2]], l = Math.hypot(...e); if (l > CRUSH.give) { const f = 1 - CRUSH.give / l; for (let a = 0; a < 3; a++) B[a] += e[a] * f; } const d = [B[0] - H[0], B[1] - H[1], B[2] - H[2]], q = c.dents[j] = Math.hypot(...d); if (q > CRUSH.far) for (let a = 0; a < 3; a++) B[a] = H[a] + d[a] * CRUSH.far / q; } }
            // Neighbours drag each other along. The sheet folds easily but hardly stretches
            for (let r = 0; r < 2; r++) TIES.forEach(([p, q], y) => { const A = c.X[p], Q = c.X[q], d = [Q[0] - A[0], Q[1] - A[1], Q[2] - A[2]], l = Math.hypot(...d) || 1, hi = c.len[y] * 1.22, lo = c.len[y] * .5, f = l > hi ? (l - hi) / l / 2 : l < lo ? (l - lo) / l / 2 : 0; if (f) for (let a = 0; a < 3; a++) { A[a] += d[a] * f; Q[a] -= d[a] * f; } }); }
          skin(g, i, c.X, c.dents); }
        fresh(g);
      }
    };
    return me;
  }
  // Rivals have a clean set, with a bar across the back because that is the side you see
  const back = s => Array.from({ length: U }, (_, u) => { const t = u / (U - 1) - .5; return SECTION.map(([o, y]) => [-t * 2 * s.w, y * .8, s.b + .35 + o]); }).flat();
  const plain = {}, spare = id => plain[id] ??= (() => { const s = SHAPE[id], g = geo(5), bar = back(s); [3, 4, 5, 6].forEach((p, k) => skin(g, k, sheet(s, p))); skin(g, 4, bar); return { g, bar, s }; })();
  const forRival = id => new T.Mesh(spare(id).g, mat);
  // They come off already crumpled
  const crumple = X => { const u = Math.random() * U | 0, a = (Math.random() - .5) * 1.1, b = (Math.random() - .5) * 1.1, D = X.map(() => 0); return [X.map((x, n) => { const d = ((n / W | 0) - u) / 2.2, k = Math.exp(-d * d) * (.5 + Math.random()); D[n] = k * .4; return [x[0] + a * k, x[1] + (Math.random() - .3) * .3 * k, x[2] + b * k]; }), D]; };
  const shed = (from, id, vel) => { const { s, bar } = spare(id); for (const X of [bar, sheet(s, 3 + (Math.random() * 2 | 0)), sheet(s, 5 + (Math.random() * 2 | 0))]) toss(from, ...crumple(X), [vel[0] + (Math.random() - .5) * 9, 4 + Math.random() * 4, vel[2] + (Math.random() - .5) * 9]); };

  /* ---------- The read-out ---------- */
  // The word goes by the weakest of the three sides. The kart from above with its bumpers round it. A thick white block is sound, a thin yellow one is nearly gone, and an empty outline is bare
  const BOX = [[10, 10, 42, 32], [56, 10, 36, 32], [96, 10, 42, 32], [10, 48, 30, 56], [10, 110, 30, 56], [108, 48, 30, 56], [108, 110, 30, 56]];
  function icon(box) {
    box.innerHTML = '<svg viewBox="0 0 148 176" aria-hidden="true"><rect x="2" y="2" width="144" height="172" rx="16" fill="#14081f" stroke="#fff" stroke-width="3"/><rect x="50" y="52" width="48" height="112" rx="14" fill="#5a5470"/><circle cx="74" cy="112" r="16" fill="#fff"/>' + BOX.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#14081f" stroke="#fff" stroke-width="2" stroke-dasharray="5 5"/><rect class="b" rx="5" stroke="#14081f" stroke-width="3"/>`).join('') + '</svg><b></b>';
    const bars = [...box.querySelectorAll('.b')], word = box.querySelector('b'); let old = '';
    return left => { const now = left.map(l => l <= 0 ? 0 : l > .6 ? 2 : 1).join('') + left.map(l => Math.round(l * 9)).join(''); if (now === old) return; old = now;
      BOX.forEach(([x, y, w, h], i) => { const n = +now[i], k = n === 2 ? 1 : .5, e = bars[i], s = i < 3 ? { x, y: y + h * (1 - k), width: w, height: h * k } : { x: i < 5 ? x + w * (1 - k) : x, y, width: w * k, height: h }; e.style.display = n ? '' : 'none'; e.setAttribute('fill', n === 2 ? '#fff' : '#ffe11a'); for (const a in s) e.setAttribute(a, s[a]); });
      const face = l => l.reduce((a, b) => a + b, 0) / l.length, low = Math.min(face(left.slice(0, 3)), face(left.slice(3, 5)), face(left.slice(5))); word.textContent = low > .7 ? 'Tough' : low > .35 ? 'Worn' : low > 0 ? 'Weak' : 'Bare'; };
  }
  // Red Vector has one colour, so scrapes there are dark instead
  const tint = dark => GOUGE.splice(0, 3, ...(dark ? [.12, .1, .1] : [.95, .52, 0]));
  return { tint, rig, fly, forRival, shed, icon, PARTS };
};
