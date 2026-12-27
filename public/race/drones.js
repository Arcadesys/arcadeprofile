// Drones: weak filler racers that make the road feel full. They follow the gaps in traffic, can never block you,
// and tumble away when anything touches them. They have no driver and no name, so they never read as a rival.
window.makeDrones = ({ T, scene, kit, mat, shadowMat, count = 40 }) => {
  const SIZE = { w: 1.05, l: 1.7 };
  // A low tub on fat wheels with a ball on a stick: simple from every side
  const k = kit();
  k.box('#ff9a3c', .8, .34, 1.45, 0, .42, 0).box('#ff9a3c', .56, .26, .6, 0, .68, .12).box('#10131a', .62, .2, .06, 0, .46, .75)
    .cyl('#10131a', .035, .035, .75, 0, 1.1, .2, 5).ball('#fff4d8', .15, 0, 1.5, .2, [1, 1, 1], 1);
  for (const x of [-.46, .46]) for (const z of [-.5, .5]) k.cyl('#10131a', .27, .27, .24, x, .27, z, 10, [0, 0, 1.571]);
  const body = new T.InstancedMesh(k.done(), mat, count), flat = new T.PlaneGeometry(1.7, 2.5); flat.rotateX(-1.5708);
  const shade = new T.InstancedMesh(flat, shadowMat, count), O = new T.Object3D(), list = [];
  for (const m of [body, shade]) { m.frustumCulled = false; m.count = 0; scene.add(m); }
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const place = (d, g) => { d.g = g; d.want = rnd(-15, 125); d.t = rnd(3, 8); d.lane = rnd(-.8, .8); d.x = d.lane * 7; d.hit = 0; d.y = 0; d.vx = 0; d.seed = rnd(0, 9); return d; };

  return {
    list, size: SIZE,
    fill(v) { list.length = 0; for (let i = 0; i < count; i++) list.push(place({ v }, i < 8 ? -8 - i * 4 : 18 + i * 3.5)); },
    // Call when the player they run around changes: every drone's distance moves by m metres
    shift(m) { for (const d of list) d.g += m; },
    clear() { list.length = 0; body.count = shade.count = 0; },
    // me: { v, x, w, l } the player. gapNear(g): the traffic gap a drone g metres ahead should aim for, or null. edge: half the road width
    // solids: [{ g, x, w, l }] cars and rivals. onHit(d) runs when the player knocks one away
    step(dt, me, edge, gapNear, solids, still, onHit) {
      for (const d of list) {
        if (d.hit) { // tumbling out of the way
          d.hit += dt; d.y += d.vy * dt; d.vy -= 22 * dt; if (d.y < 0) { d.y = 0; d.vy *= -.45; } d.x += d.vx * dt; d.g += (d.v - me.v) * dt; d.v *= 1 - dt * .8;
          if (d.hit > 1.6) place(d, Math.random() < .6 ? rnd(210, 300) : rnd(-60, -40)).v = me.v; continue;
        }
        if ((d.t -= dt) < 0) { d.t = rnd(3, 8); d.want = rnd(-15, 125); d.lane = rnd(-.8, .8); }
        const tv = still ? 0 : Math.max(38, me.v + clamp((d.want - d.g) * .25, -15, 12)); d.v += clamp(tv - d.v, -40 * dt, 26 * dt); d.g += (d.v - me.v) * dt;
        const gap = gapNear(d.g), tx = gap ? gap.x + d.lane * Math.max(0, gap.h - .7) : d.lane * edge; d.vx += (clamp((tx - d.x) * 2.2, -11, 11) - d.vx) * Math.min(1, dt * 5); d.x += d.vx * dt;
        if (d.g < -90 || d.g > 330) { place(d, d.g < 0 ? rnd(210, 300) : rnd(-60, -40)).v = me.v; continue; }
        if (still) continue;
        if (me.solid && Math.abs(d.g) < (SIZE.l + me.l) / 2 && Math.abs(d.x - me.x) < (SIZE.w + me.w) / 2) { this.knock(d, d.x - me.x, me.v + 9); onHit(d); continue; }
        for (const c of solids) if (Math.abs(c.g - d.g) < (SIZE.l + c.l) / 2 && Math.abs(c.x - d.x) < (SIZE.w + c.w) / 2) { this.knock(d, d.x - c.x, Math.max(c.v, d.v * .7)); break; }
      }
    },
    knock(d, side, v) { d.hit = .001; d.vy = rnd(6, 9); d.vx = (Math.sign(side) || 1) * rnd(7, 12); d.v = v; d.spin = rnd(5, 11) * (Math.sign(side) || 1); },
    // off: how far the player they run around is ahead of the one looking. where(g, x) gives the world position and heading for a spot on the road
    draw(where, camBack, meX, off = 0) {
      let n = 0; for (const d of list) {
        const g = d.g + off; if (g < -1.4 && g > -camBack - 3 && Math.abs(d.x - meX) < 1.6) continue; // never between you and the camera
        const p = where(g, d.x); if (!p) continue;
        O.position.set(p.x, p.y + d.y + .02, p.z); O.rotation.set(d.hit ? d.hit * d.spin * .7 : p.pitch, -p.th - d.vx * .03, d.hit ? -d.hit * d.spin : 0, 'YXZ'); O.updateMatrix(); body.setMatrixAt(n, O.matrix);
        O.position.y = p.y + .08; O.rotation.set(p.pitch, -p.th, 0, 'YXZ'); O.updateMatrix(); shade.setMatrixAt(n, O.matrix); n++;
      }
      body.count = shade.count = n; body.instanceMatrix.needsUpdate = shade.instanceMatrix.needsUpdate = true;
    }
  };
};
