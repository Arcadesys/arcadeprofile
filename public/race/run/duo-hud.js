// The HUD uses the renderer's rectangles, so the divider also covers odd pixels.
window.makeDuoHud = function (root) {
  const layer = document.createElement('div');
  layer.id = 'duo';
  layer.hidden = true;
  root.append(layer);
  const divider = document.createElement('div');
  divider.className = 'divider';
  layer.append(divider);
  const set = (el, value) => { if (el.textContent !== value) el.textContent = value; };
  const rank = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
  const panels = [0, 1].map(i => {
    const panel = document.createElement('section');
    panel.setAttribute('aria-label', 'Player ' + (i + 1));
    panel.innerHTML = `
      <div class="duo-top">
        <div class="pilot">P${i + 1} <strong></strong></div>
        <div class="seconds"></div><div class="distance"></div>
      </div>
      <div class="callout" hidden></div>
      <div class="duo-bottom"><div class="boost"></div><div class="speed"></div></div>`;
    layer.append(panel);
    const find = s => panel.querySelector(s);
    return { panel, place: find('strong'), clock: find('.seconds'), distance: find('.distance'),
      message: find('.callout'), boost: find('.boost'), speed: find('.speed'), until: 0 };
  });
  function event(e, now) {
    const ui = panels[e.id];
    if (!ui) return;
    let note;
    if (e.type === 'pay' || e.type === 'gate') note = '+' + e.s.toFixed(1) + ' s';
    if (e.type === 'price' || e.type === 'shunt') note = '−' + e.s.toFixed(1) + ' s';
    if (e.type === 'wobble') note = e.dir > 0 ? 'Steer left' : 'Steer right';
    if (e.type === 'save') note = 'Saved!';
    if (e.type === 'lane') note = 'Keep right';
    if (note) { ui.note = note; ui.until = now + 1.2; }
  }
  function draw(session, panes, mode) {
    const { race, drivers } = session;
    layer.hidden = false;
    const b = panes[0].box, next = panes[1].box;
    const bounds = (node, x, y, w, h) => Object.assign(node.style,
      { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    if (next.x) bounds(divider, b.w, 0, next.x - b.w, b.h);
    else bounds(divider, 0, b.h, b.w, next.y - b.h);
    for (const { id, box, shot } of panes) {
      const ui = panels[id], r = drivers[id], done = RunDuo.finished(r);
      bounds(ui.panel, box.x, box.y, box.w, box.h);
      set(ui.place, rank(race.place(r)));
      set(ui.clock, Math.ceil(Math.max(0, r.clock) - 1e-6) + 's');
      ui.clock.classList.toggle('urgent', r.clock < 10);
      set(ui.distance, (Math.max(0, race.p.finish - r.P.s) / 1000).toFixed(1) + ' km');
      const impact = shot && mode !== 'off' && RunLanding.phase(shot, mode === 'short') < 1;
      set(ui.boost, shot && !shot.paid ? 'Clock held' : 'Boost ' + Math.round(r.boost * 100) + '%');
      set(ui.speed, shot ? impact ? 'Slow motion' : 'Crash' : Math.round(r.P.v * 3.6) + ' km/h');
      ui.speed.hidden = ui.boost.hidden = done;
      let note = race.t < 0 ? String(Math.ceil(-race.t)) : race.t < .65 ? 'GO!' : '';
      if (done) note = r.state === 'out' ? 'Out of time' : 'Finished!';
      else if (shot && !shot.paid) note = shot.k < 16 ? (id ? 'Aim ← / →' : 'Aim A / D') : '';
      else if (race.t < ui.until && ui.note) note = ui.note;
      ui.message.hidden = !note;
      ui.message.classList.toggle('result', done);
      if (note) set(ui.message, note);
    }
  }
  function hide() {
    layer.hidden = true;
    for (const ui of panels) { ui.note = ''; ui.until = 0; }
  }
  return { draw, event, hide };
};
