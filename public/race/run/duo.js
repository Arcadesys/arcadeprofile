// Two local drivers share one RunRace. Nothing in a camera can advance its clock.
(function (root) {
  'use strict';
  const bindings = [
    ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'],
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter']
  ];
  const finished = r => r.state === 'done' || r.state === 'out';

  function input(slot, keys, pad) {
    const [left, right, boost, brake, slide] = bindings[slot];
    const held = code => keys[code] ? 1 : 0;
    const button = i => pad?.buttons[i]?.pressed ? 1 : 0;
    const axis = pad?.axes[0] || 0;
    const steer = held(right) - held(left) + button(15) - button(14);
    return {
      st: Math.max(-1, Math.min(1, steer || (Math.abs(axis) > .2 ? axis : 0))),
      boost: held(boost) || button(2) || button(7),
      brake: held(brake) || button(1) || button(6),
      slide: held(slide) || button(0) || button(5)
    };
  }

  // Give both passes identical dimensions, including on odd-sized windows.
  // That keeps the post-processing targets reusable between players.
  function layout(w, h) {
    const wide = w >= h;
    const width = wide ? Math.floor((w - 6) / 2) : w;
    const height = wide ? h : Math.floor((h - 6) / 2);
    return [0, 1].map(id => ({ id, box: {
      x: id * (w - width), y: id * (h - height), w: width, h: height, H: h
    }}));
  }

  // Elastic driver animation caches poses by object identity. Keep one stable
  // read-through view per impact, slowing only the close-up and its fragments.
  // The live throw, input window, collision solver and recovery stay in RunRace.
  function camera(hz, hold) {
    let original, shot;
    return crash => {
      if (!crash) { original = shot = null; return null; }
      if (original !== crash) {
        original = crash;
        shot = Object.create(crash);
      }
      const age = crash.k / hz;
      const t = Math.min(age, Math.min(.75, age) * .48 + Math.max(0, age - .75) * 1.3);
      shot.k = t * hz;
      shot.T = (crash.T || 0) * Math.max(0, t - hold) / Math.max(.001, age - hold);
      return shot;
    };
  }

  function create(Race, path, seed, rivals, body) {
    const racers = [{ name: 'Player 1', body }, { name: 'Player 2', body }, ...rivals.slice(1, 5)];
    const race = Race.make({ path, seed, racers });
    const drivers = race.racers.slice(0, 2);
    const seats = drivers.map(() => ({ camera: camera(Race.HZ, Race.SET.hold), slide: false, tap: 0 }));
    function reset() {
      for (const seat of seats) { seat.slide = false; seat.tap = 0; }
    }
    function step(controls) {
      const inputs = seats.map((seat, i) => {
        const action = controls[i];
        if (action.slide && !seat.slide) seat.tap = 30;
        seat.slide = !!action.slide;
        if (drivers[i].P.drift || drivers[i].state !== 'run') seat.tap = 0;
        const tap = seat.tap > 0;
        if (tap) seat.tap--;
        return { st: action.st, brake: action.brake, boost: action.boost, tap };
      });
      race.step(inputs);
    }
    function panes(w, h) {
      return layout(w, h).map(pane => {
        const r = drivers[pane.id];
        pane.split = true;
        pane.shot = seats[pane.id].camera(r.state === 'crash' ? r.crash : null);
        return pane;
      });
    }
    return { race, drivers, step, panes, reset, complete: () => drivers.every(finished) };
  }

  const api = { create, input, layout, finished };
  if (typeof module !== 'undefined') module.exports = api;
  else root.RunDuo = api;
})(globalThis);
