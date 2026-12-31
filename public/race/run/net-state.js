// Browser replica of the authority's draw state. No AI, damage or scoring runs
// here. Keep actor, car and impact identities stable for the renderer's caches.
(function (root) {
  'use strict';
  const Race = typeof module === 'undefined' ? root.RunRace : require('./race');
  const Road = typeof module === 'undefined' ? root.RunRoad : require('./road');
  const {lerp, clamp} = Road;

  function create(race, id, round) {
    let tick = -1, arrived = 0;
    const cars = new Set(), targets = [], surface = {};
    function receive(packet, now) {
      if (packet.round !== round || packet.tick <= tick) return false;
      tick = race.tick = packet.tick;
      arrived = now;
      race.t = packet.time;
      for (const car of packet.cars) {
        Object.assign(race.cars[car.id], car);
        cars.add(car.id);
      }
      for (const o of packet.scrap) Object.assign(race.road.scrap[-1-o.id] ||= {}, o);
      packet.racers.forEach(({P, crash, ...rest}, i) => {
        const r = race.racers[i], last = targets[i];
        const snap = !last || rest.state !== r.state || Math.abs(P.s - last.to.s) > 15;
        targets[i] = {from:snap ? P : last.to, to:P};
        if (snap) Object.assign(r.P, P);
        r.crash = crash && {...crash, fromK:r.crash?.targetK ?? crash.k, targetK:crash.k};
        Object.assign(r, rest);
      });
      return true;
    }

    function draw(now, dt, controls) {
      if (tick < 0) return;
      const age = Math.max(0, now - arrived), f = Math.min(1, age / 50);
      for (const car of race.cars) {
        if (!cars.has(car.id)) Race.ride(race.p, car, Math.max(0, race.t - (1 - f) * .05));
      }
      for (const r of race.racers) {
        const c = r.crash;
        if (c) c.k = lerp(c.fromK, c.targetK, f);
        const {from, to} = targets[r.id];
        if (r.state !== 'run' || id !== r.id || race.t < 0 || age > 150) {
          for (const key in to) r.P[key] = lerp(from[key], to[key], f);
          continue;
        }
        // Predict only the local kart between updates. Never predict a crash,
        // a pickup or an award. Ease the visual error out over a few frames.
        const p = r.P, steps = Math.max(1, Math.ceil(dt * Race.HZ));
        const intent = {...controls, boost:controls.boost && r.boost > 0};
        for (let j = 0; j < steps; j++) {
          Race.drive(p, intent, Road.at(race.p, p.s, surface), dt / steps);
        }
        const blend = 1 - Math.exp(-dt * 16);
        const ahead = Math.min(80, age) / 1000;
        for (const key in to) {
          if (key === 'drift') { p[key] = to[key]; continue; }
          const v = key === 's' ? to.v * Math.cos(to.h) : key === 'x' ? to.v * Math.sin(to.h) : 0;
          const target = to[key] + v * ahead;
          p[key] = lerp(p[key], target, key === 'st' ? blend * .15 : blend);
        }
        p.x = clamp(p.x, -surface.hw - Race.EDGE, surface.hw + Race.EDGE);
      }
    }
    return {receive, draw};
  }
  if (typeof module !== 'undefined') module.exports = {create};
  else root.RunReplica = {create};
})(globalThis);
