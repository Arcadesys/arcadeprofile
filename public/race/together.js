// Playing together: two to four people on one screen. This file is the join screen, who holds which controls,
// each player's part of the screen, and the results. The racing itself is in index.html, under "Racers".
// Big text and strong contrast throughout, and every player is marked by a number as well as a colour.
window.makeTogether = api => {
  const { T, F, creator } = api, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const button = (text, cls, f) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = () => { b.blur(); f(); }; return b; };
  const MAX = 4, COLOR = ['#ffffff', '#4fe0ff', '#ff9ad8', '#8dff6a'], GAP = 8;
  const set = (e, t) => { if (e.textContent !== t) e.textContent = t; };

  /* ---------- Controls: each player has a gamepad, or half of the keyboard ---------- */
  const KEYS = {
    wasd: { name: 'Keyboard: W A S D', l: 'KeyA', r: 'KeyD', g: 'KeyW', b: 'KeyS', d: ['Space'], n: ['ShiftLeft'], how: 'W gas, S brake, A D steer. Space: slide. Left Shift: boost.' },
    arrows: { name: 'Keyboard: arrows', l: 'ArrowLeft', r: 'ArrowRight', g: 'ArrowUp', b: 'ArrowDown', d: ['Enter', 'Slash'], n: ['ShiftRight'], how: 'Arrows drive. Enter: slide. Right Shift: boost.' }
  };
  const padAt = i => [...(navigator.getGamepads?.() || [])].find(g => g && g.connected && g.index === i);
  const PADHOW = 'Right trigger: gas. Left trigger: brake. B: slide. Bumper: boost.';
  function input(seat) {
    const dev = seat.dev, k = api.key; let st = 0, g, b, d, n;
    if (dev.pad === undefined) { const q = KEYS[dev.keys]; st = (k[q.r] ? 1 : 0) - (k[q.l] ? 1 : 0); g = k[q.g]; b = k[q.b]; d = q.d.some(c => k[c]); n = q.n.some(c => k[c]); }
    else { const p = padAt(dev.pad); if (p) { const B = i => p.buttons[i]?.pressed, x = p.axes[0] || 0; if (Math.abs(x) > .14) st = Math.max(-1, Math.min(1, x * 1.15)); if (B(14)) st = -1; if (B(15)) st = 1; g = p.buttons[7]?.value > .2 || B(0); b = p.buttons[6]?.value > .2; d = B(1) || B(2); n = B(4) || B(5); } }
    const t = !!(d || b), tap = t && !dev.was; dev.was = t; return { st, gas: !!g, brake: !!b, tap, boost: !!n };
  }

  /* ---------- Who can be picked: saved fursonas first, then ready-made animals ---------- */
  const label = id => F.O.species.find(o => o[0] === id)[1];
  const READY = [['fox', '#e8202c'], ['wolf', '#2f6fe0'], ['cat', '#ff6ab8'], ['bunny', '#4ac8ff'], ['redpanda', '#18b8a0'], ['raccoon', '#ff8a1c'], ['husky', '#7a3ae0'], ['dragon', '#38b26a'], ['shark', '#3a6ae8'], ['otter', '#c8a020'], ['deer', '#a0522d'], ['protogen', '#30343c']]
    .filter(([id]) => F.O.species.some(o => o[0] === id)).map(([id, c]) => ({ id, spec: { ...F.fromSpecies(id), name: label(id), kart: c, topC: c } }));
  const choices = () => [...creator.list.map((spec, i) => ({ id: 'mine' + i, spec })), ...READY];

  /* ---------- Look ---------- */
  document.head.append(Object.assign(el('style'), { textContent: `
.tg{position:fixed;inset:0;z-index:4;background:#14081f;color:#fff;display:flex;flex-direction:column;gap:12px;padding:16px 24px;overflow:auto;touch-action:auto;font:700 26px/1.25 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.tg[hidden]{display:none}.tg h2{font-size:clamp(36px,6vh,64px);text-shadow:none}.tg p{margin:0}
.tg button{font:inherit;color:#fff;background:#3a2456;border:3px solid #b79be0;border-radius:12px;min-height:64px;padding:8px 22px}
.tg button.main{background:#ffe11a;border-color:#ffe11a;color:#14081f}.tg button:focus-visible{outline:6px solid #ffe11a;outline-offset:3px}.tg button.main:focus-visible{outline-color:#fff}
.tg .seats{flex:1 0 auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;min-height:0}
.tg .seat{border:6px dashed #7a5fa6;border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;text-align:center;min-height:0;font-size:22px;line-height:1.2}
.tg .seat.in{border:8px solid var(--c);background:#26143c}.tg .seat.set{background:var(--c);color:#14081f}
.tg .n{background:var(--c);color:#14081f;border:5px solid #14081f;border-radius:16px;min-width:1.5em;font-size:40px;line-height:1.15;padding:0 12px}
.tg .seat img{width:min(100%,19vh);border-radius:14px;background:#a9c6ec}.tg .seat b{font-size:32px;line-height:1.1;overflow-wrap:anywhere}
.tg .pick{display:flex;gap:10px;width:100%}.tg .pick button{flex:1;font-size:32px;min-height:48px;padding:0}
.tg .say{font-size:34px;color:#ffe11a}.tg .bar{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.tg .rank{display:grid;gap:12px;flex:1;align-content:start}
.tg .rank{gap:8px}.tg .rank div{display:grid;grid-template-columns:auto auto minmax(0,1fr) auto;gap:20px;align-items:center;background:#26143c;border:5px solid var(--c);border-radius:16px;padding:8px 18px}
.tg .rank div:first-child{background:var(--c);color:#14081f}
.tg .rank img{width:clamp(64px,10vh,130px);border-radius:12px;background:#a9c6ec}.tg .rank strong{font-size:clamp(40px,8vh,72px);min-width:2.1em}.tg .rank b{display:block;font-size:clamp(34px,5.5vh,50px);line-height:1.1;overflow-wrap:anywhere}.tg .rank span{font-size:clamp(24px,3.6vh,30px)}
.pane{position:fixed;overflow:hidden;pointer-events:none;color:#fff;font:700 calc(4.4*var(--u))/1.1 "Saira Semi Condensed",system-ui,sans-serif;text-shadow:-2px -2px 0 #14081f,2px -2px 0 #14081f,-2px 2px 0 #14081f,2px 2px 0 #14081f,0 0 8px #14081f}
body:has(.dim:not([hidden])) .pane,.pane[hidden]{display:none}.pane div{position:absolute}
.pane .num{font-family:"Racing Sans One",Impact,sans-serif;font-weight:400}
.pane .pl{left:2.5%;top:1.5%;font-size:calc(14*var(--u));line-height:1;color:#ffe11a}
.pane .ck{right:2.5%;top:1.5%;font-size:calc(14*var(--u));line-height:1;padding:0 .12em;border-radius:.12em}.pane .ck.low{background:#d00018;color:#fff}
.pane .vl{left:2.5%;bottom:calc(4% + 9*var(--u));font-size:calc(5*var(--u))}
.pane [data-h=delta]{right:2.5%;top:calc(3% + 14*var(--u));font-size:calc(8*var(--u));opacity:0}.pane [data-h=delta].on{opacity:1}
.pane [data-h=pop]{left:3%;right:3%;top:calc(3% + 15*var(--u));text-align:center;font-size:calc(6.6*var(--u));line-height:1.05;white-space:pre-line;opacity:0}.pane [data-h=pop].on{opacity:1}
.pane .nt{left:3%;right:3%;top:calc(3% + 15*var(--u));text-align:center;font-size:calc(6.6*var(--u));color:#ffe11a}
.pane .id{left:2.5%;bottom:2.5%;display:flex;gap:.3em;align-items:center;font-size:calc(6*var(--u));max-width:48%}
.pane .id i,.board i{font-style:normal;background:var(--c);color:#14081f;text-shadow:none;border:3px solid #14081f;border-radius:.2em;padding:0 .3em}
.pane .bo{right:2.5%;bottom:2.5%;width:42%;text-align:right;font-size:calc(5*var(--u))}.pane .bo u{display:block;margin-top:.15em;height:calc(4*var(--u));border:3px solid #fff;background:#14081f;box-shadow:0 0 0 2px #14081f}.pane .bo u s{display:block;height:100%;background:#4fc4ff}
.pane .bo.full u s{background:#ffe11a}
.pane .bu{left:2.5%;bottom:calc(4% + 15*var(--u));width:calc(15*var(--u));text-align:center;font-size:calc(5.5*var(--u));line-height:1}.pane .bu svg{display:block;width:100%}
.pane [data-h=drift]{left:3%;right:3%;bottom:calc(4% + 11*var(--u));text-align:center;font-size:calc(5.6*var(--u));color:#ffe11a;white-space:pre-wrap;opacity:0}.pane [data-h=drift].on{opacity:1}
.pane .done.cheer{--k:calc(1.05*var(--u));top:14%}.pane .done.cheer strong{font-size:calc(24*var(--k))}.pane .cheer[hidden]{display:none}
.pane [hidden]{display:none}
.board{background:#14081f;padding:3%;display:flex;flex-direction:column;justify-content:center;gap:4%}.board p{margin:0;font-size:calc(9*var(--u));display:flex;gap:.4em;white-space:nowrap}
.split{position:fixed;background:#14081f;pointer-events:none}
@media(max-width:900px){.tg{font-size:20px;padding:12px}.tg .seats{grid-template-columns:repeat(2,minmax(0,1fr))}.tg .seat img{width:min(60%,20vh)}.tg .say{font-size:24px}.tg .n{font-size:36px}.tg .seat b{font-size:26px}}` }));

  /* ---------- Join screen ---------- */
  let people = [], on = false, open_ = false, results = false, shownAt = 0, solo = null, asked = null, raceId = 'dash';
  const root = el('section', 'tg'), head = el('h2', 'num', 'Who is playing?'), say = el('p', 'say'), wrapS = el('div', 'seats'), bar = el('div', 'bar');
  root.hidden = true; root.setAttribute('aria-label', 'Play together'); say.setAttribute('role', 'status');
  const bGo = button('Start race', 'main', () => go()), bMode = button('', '', () => mode()), bBoost = button('', '', () => { api.nextBoost(); draw(); });
  bar.append(bGo, bMode, bBoost, button('Make a fursona (Y)', '', () => make(null)), button('Back to title', '', () => quit())); root.append(head, say, wrapS, bar);
  const out = el('section', 'tg'), outHead = el('h2', 'num'), outRule = el('p', 'say'), rank = el('div', 'rank'), outBar = el('div', 'bar'); out.hidden = true; out.setAttribute('aria-label', 'Results');
  outBar.append(button('Race again (A)', 'main', () => again()), button('Change racers (B)', '', () => change()), button('Back to title', '', () => quit())); out.append(outHead, outRule, rank, outBar); document.body.append(root, out);

  const same = (a, b) => a.pad !== undefined ? a.pad === b.pad : a.keys === b.keys, find = dev => people.find(p => same(p.dev, dev)), taken = id => people.some(p => p.id === id);
  const specOf = p => (choices().find(c => c.id === p.id) || choices()[0]).spec, nameOf = p => creator.title(specOf(p));
  const ready = () => people.length > 1 && people.every(p => p.set);
  function join(dev) { if (people.length >= MAX) return; people.push({ dev, id: choices().find(c => !taken(c.id)).id, set: false, wins: 0 }); api.jingle([72, 79]); draw(); }
  function turn(p, d) { if (p.set) return; const l = choices(); let i = l.findIndex(c => c.id === p.id); do i = (i + d + l.length) % l.length; while (taken(l[i].id) && l[i].id !== p.id); p.id = l[i].id; draw(); }
  function yes(dev) { const p = find(dev); if (!p) join(dev); else if (!p.set) { p.set = true; api.jingle([76, 83]); draw(); } else if (ready()) go(); }
  function no(dev) { const p = find(dev); if (!p) { if (!people.length) quit(); return; } if (p.set) p.set = false; else people.splice(people.indexOf(p), 1); draw(); }
  function mode() { const l = ['dash', ...api.MODES.map(m => m.id)]; raceId = l[(l.indexOf(raceId) + 1) % l.length]; api.setRace(raceId); draw(); }
  // The creator belongs to whoever asked for it, and the character they make is theirs
  function make(dev) { asked = dev && find(dev); creator.open(dev?.pad ?? null); }
  function made(spec) { hush(); const i = creator.list.indexOf(spec); if (spec && i >= 0) { const p = asked, id = 'mine' + i; if (p && !taken(id)) { p.id = id; p.set = false; } } for (const p of people) if (!choices().some(c => c.id === p.id)) p.id = choices().find(c => !taken(c.id)).id; asked = null; draw(); }
  function draw() {
    wrapS.textContent = '';
    for (let i = 0; i < MAX; i++) {
      const p = people[i], c = el('div', 'seat' + (p ? ' in' : '') + (p?.set ? ' set' : '')); c.style.setProperty('--c', COLOR[i]); wrapS.append(c);
      if (!p) { if (i === people.length) c.append(el('p', '', 'To join, press:'), el('b', '', 'A'), el('p', '', 'on a controller'), el('b', '', 'Space or Enter'), el('p', '', 'on the keyboard')); continue; }
      const im = el('img'); im.alt = ''; im.src = creator.portrait(specOf(p), 384); c.append(el('span', 'n num', i + 1), im, el('b', '', nameOf(p)));
      if (!p.set) { const k = el('div', 'pick'), l = button('◀', '', () => turn(p, -1)), r = button('▶', '', () => turn(p, 1)); l.setAttribute('aria-label', 'Previous character'); r.setAttribute('aria-label', 'Next character'); k.append(l, r); c.append(k); }
      c.append(el('p', '', p.set ? '✓ READY' : p.dev.pad !== undefined ? 'A when ready' : p.dev.keys === 'wasd' ? 'Space when ready' : 'Enter when ready'), el('p', '', p.dev.pad !== undefined ? PADHOW : KEYS[p.dev.keys].how));
    }
    set(say, ready() ? 'Everyone is ready. Press again to start! ' + api.race().rule + '.' : people.length < 2 ? 'Two to four players. Everyone needs a controller, or half of the keyboard.' : 'Pick a racer, then press ready. ' + api.race().rule + '.');
    const r = api.race(); bGo.disabled = people.length < 2; bGo.style.opacity = bGo.disabled ? .5 : 1; set(bMode, 'Race: ' + r.name); set(bBoost, 'Boost: ' + api.boostName());
  }
  const showOnly = id => { for (const s of ['title', 'pause', 'over']) document.getElementById(s).hidden = s !== id; };
  function open() {
    if (open_ || creator.isOpen || api.online()) return; hush(); if (!on) solo = { look: api.lookNow(), race: api.race().id }; on = true; open_ = true; results = false; showOnly(null); out.hidden = true; root.hidden = false; for (const p of people) p.set = false;
    document.getElementById('hud').hidden = true; api.setRace(raceId); draw(); document.activeElement?.blur();
  }
  function clear() { for (const s of api.seats()) drop(s); panes.forEach(p => p.box.remove()); panes = []; splits.forEach(s => s.remove()); splits = []; board?.remove(); board = null; document.getElementById('swap').hidden = true; api.stop(); api.look(solo.look); api.idle(); }
  function quit() { const racing = !open_; open_ = false; results = false; root.hidden = out.hidden = true; if (racing) clear(); on = false; if (solo) api.setRace(solo.race); showOnly('title'); document.getElementById('start').focus({ preventScroll: true }); }
  function change() { clear(); open(); }

  /* ---------- Race ---------- */
  let panes = [], splits = [], board = null;
  // Two people sit side by side, so everything keeps its full height. Three or four get a quarter each
  function boxes(n) {
    const W = innerWidth, H = innerHeight, wide = W >= H, cols = n > 2 || wide ? 2 : 1, rows = n > 2 || !wide ? 2 : 1, w = (W - GAP * (cols - 1)) / cols, h = (H - GAP * (rows - 1)) / rows, small = n > 2 || !wide;
    return Array.from({ length: n > 2 ? 4 : 2 }, (_, i) => ({ x: (i % cols) * (w + GAP), y: Math.floor(i / cols) * (h + GAP), w, h, H, cam: small ? { ...api.CAM.kart, back: 6, up: 4, ahead: 24 } : api.CAM.kart, fov: small ? 50 : w / h < .7 ? 74 : 68 }));
  }
  const put = (e, b) => { Object.assign(e.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' }); e.style.setProperty('--u', Math.min(b.w / 100, b.h / 60) + 'px'); };
  let sized = '';
  function layout() {
    const n = panes.length, id = n + 'x' + innerWidth + 'x' + innerHeight, b = boxes(n); if (id === sized) return b; sized = id; panes.forEach((p, i) => put(p.box, b[i])); if (board) put(board, b[3]);
    splits.forEach(s => s.remove()); splits = []; const line = (x, y, w, h) => { const s = el('div', 'split'); Object.assign(s.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); document.body.append(s); splits.push(s); };
    if (n > 2 || innerWidth >= innerHeight) line(b[0].w, 0, GAP, innerHeight); if (n > 2 || innerWidth < innerHeight) line(0, b[0].h, innerWidth, GAP); return b;
  }
  function pane(i, name) {
    const box = el('div', 'pane'), q = {}, add = (n, cls) => { const e = q[n] = el('div', cls); box.append(e); return e; }; box.style.setProperty('--c', COLOR[i]);
    add('place', 'pl num'); add('clock', 'ck num'); add('value', 'vl'); add('note', 'nt num'); for (const h of ['delta', 'pop', 'drift']) add(h, 'num').dataset.h = h;
    q.bumpers = api.icon(add('bump', 'bu')); const id = add('id', 'id'); id.append(el('i', 'num', i + 1), el('span', '', name)); const bo = add('boost', 'bo'), u = el('u'); q.label = el('span'); q.fill = el('s'); u.append(q.fill); bo.append(q.label, u);
    const done = add('done', 'done num'); done.hidden = true; done.className = 'done cheer'; done.append(el('span'), el('b', 'num'), el('strong', 'num')); document.body.append(box); return { box, q };
  }
  const plateTex = (i, round) => { const c = el('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); if (round) { x.beginPath(); x.moveTo(90, 190); x.lineTo(166, 190); x.lineTo(128, 250); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 20; x.strokeStyle = '#000'; x.stroke(); x.fillStyle = COLOR[i]; x.fill(); x.beginPath(); x.arc(128, 104, 92, 0, 7); x.fillStyle = COLOR[i]; x.fill(); x.lineWidth = 16; x.stroke(); } else { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.fillStyle = COLOR[i]; x.fillRect(12, 26, 232, 204); } x.fillStyle = '#000'; x.font = '900 ' + (round ? 160 : 210) + 'px system-ui,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, 128, round ? 112 : 138); return new T.CanvasTexture(c); };
  const drop = s => { if (s.badge) { s.badge.parent?.remove(s.badge); s.badge = null; } };
  const plates = [], badges = [], plateG = new T.PlaneGeometry(1.8, .8);
  // A numbered plate on the back of the kart, and a numbered marker over it in everyone else's view
  const dressed = (seat, kart, hero) => dress(seat, seat.i, kart, hero);
  function dress(seat, i, kart, hero) {
    plates[i] ??= new T.MeshBasicMaterial({ map: plateTex(i) }); badges[i] ??= new T.SpriteMaterial({ map: plateTex(i, true), fog: false, depthTest: false, depthWrite: false });
    if (kart) { const p = new T.Mesh(plateG, plates[i]); p.position.set(0, .78, 1.6); kart.add(p); } drop(seat); const b = seat.badge = new T.Sprite(badges[i]); b.layers.set(1); b.renderOrder = 8; b.visible = false; hero.add(b);
  }
  function flag(seat, yes, dist) { const b = seat.badge; if (!b) return; b.visible = !!yes; if (yes) { const w = Math.max(1, Math.min(7, dist * (panes.length > 2 ? .13 : .1))); b.scale.set(w, w, 1); b.position.y = 1.9 + w / 2; } }
  function go() {
    if (people.length < 2) return; const names = people.map(nameOf); panes.forEach(p => p.box.remove()); api.karts();
    people.forEach((p, i) => { p.name = names.indexOf(names[i]) !== i || names.lastIndexOf(names[i]) !== i ? 'Player ' + (i + 1) : names[i]; }); panes = people.map((p, i) => pane(i, p.name)); board?.remove(); board = null; sized = '';
    if (people.length === 3) { board = el('div', 'pane board'); for (let i = 0; i < 3; i++) board.append(el('p', 'num')); document.body.append(board); }
    api.seatUp(people.map((p, i) => ({ name: p.name, dev: { ...p.dev, was: true }, ui: panes[i].q, hero: F.asHero(specOf(p)), dressed }))); open_ = false; root.hidden = true; document.getElementById('swap').hidden = false; again();
  }
  function again() { hush(); results = false; out.hidden = true; api.setRace(raceId); for (const p of panes) p.q.done.hidden = true; document.querySelector('#pause h2').textContent = 'Paused'; api.start(); }
  function paint(dt) {
    const l = []; layout();
    for (const s of api.seats()) {
      const v = api.as(s, () => api.stat(dt)), { q } = panes[s.i], race = api.race(); l.push({ i: s.i, v, name: s.name });
      set(q.place, api.nth(v.place)); set(q.clock, String(Math.ceil(v.clock))); q.clock.classList.toggle('low', v.clock < 10 && !v.ended); set(q.value, race.id === 'dash' ? '' : race.label + ' ' + api.pts2(v.value)); set(q.note, v.note);
      set(q.label, v.label); q.fill.style.width = v.boost * 100 + '%'; q.boost.classList.toggle('full', v.boost >= 1);
      if (v.out) { const w = api.watched(); q.done.hidden = false; api.cheerFor(q.done, w, w ? (v.win ? 'You made it! Cheer for' : 'You are out. Cheer for') : ''); }
      q.bumpers(v.bumpers); for (const n of ['boost', 'bump', 'value', 'clock', 'note', 'drift', 'pop', 'delta']) q[n].hidden = !!v.out;
      if (!v.fall) q.drift.hidden = true; // slide and slipstream read-outs would sit on top of the kart, so only the crash tips stay
    }
    if (board) { l.sort((a, b) => a.v.place - b.v.place); l.forEach((o, i) => { const e = board.children[i], t = api.nth(o.v.place) + '|' + o.name + o.i; if (e.dataset.t === t) return; e.dataset.t = t; e.textContent = ''; e.style.setProperty('--c', COLOR[o.i]); e.append(el('span', '', api.nth(o.v.place)), el('i', '', o.i + 1), el('span', '', o.name)); }); }
  }

  /* ---------- Results ---------- */
  function order() {
    const r = api.race(), l = api.seats().map(s => ({ p: people[s.i], i: s.i, name: s.name, v: api.as(s, () => api.stat(0)) })), fail = o => r.finish && !o.v.win;
    return l.sort((a, b) => fail(a) - fail(b) || (fail(a) ? b.v.dist - a.v.dist : r.more ? b.v.value - a.v.value : a.v.value - b.v.value));
  }
  function end() {
    if (results) return; results = true; shownAt = performance.now(); hush(); const l = order(), r = api.race(); l[0].p.wins++; set(outHead, l[0].name + ' wins!'); set(outRule, r.name + '. ' + r.rule + '.'); rank.textContent = '';
    l.forEach((o, i) => { const d = el('div'), t = el('section'), w = el('span', '', o.p.wins + (o.p.wins === 1 ? ' win' : ' wins') + ' tonight'), im = el('img'); im.alt = ''; im.src = creator.portrait(specOf(o.p), 384); d.style.setProperty('--c', COLOR[o.i]);
      const what = r.finish && !o.v.win ? 'Ran out of time' : r.id === 'dash' ? 'Finished ' + api.nth(o.v.value) + ' of 12' : r.label + ' ' + api.pts2(o.v.value);
      t.append(el('b', '', (o.i + 1) + '  ' + o.name), el('span', '', what + '. ' + o.v.downs + (o.v.downs === 1 ? ' takedown, ' : ' takedowns, ') + o.v.crashes + (o.v.crashes === 1 ? ' crash' : ' crashes'))); d.append(el('strong', 'num', api.nth(i + 1)), im, t, w); rank.append(d); });
    out.hidden = false; api.jingle([72, 76, 79, 84, 88, 91]);
  }
  const settled = () => performance.now() - shownAt > 1200; // so a button still held from the race does not skip the results

  /* ---------- Menus by keyboard and gamepad ---------- */
  addEventListener('keydown', e => {
    if (!open_ && !results) return; if (e.metaKey || e.ctrlKey || e.altKey || e.code === 'Tab') return; e.stopImmediatePropagation(); const c = e.code, b = document.activeElement?.tagName === 'BUTTON' && (root.contains(document.activeElement) || out.contains(document.activeElement));
    if (b && (c === 'Enter' || c === 'Space')) return; e.preventDefault(); if (e.repeat) return;
    if (results) { if (!settled()) return; if (c === 'Enter' || c === 'Space') again(); if (c === 'Escape') change(); return; }
    if (c === 'Escape') { quit(); return; } if (c === 'KeyG') mode(); if (c === 'KeyB') bBoost.click(); if (c === 'KeyF') make(people.map(p => p.dev).find(d => d.keys) || null);
    for (const [k, q] of Object.entries(KEYS)) { const dev = { keys: k }, p = find(dev); if (c === q.d[0]) yes(dev); if (!p) continue; if (c === q.l) turn(p, -1); if (c === q.r) turn(p, 1); if (c === q.b) no(dev); }
  }, true);
  addEventListener('keyup', e => { api.key[e.code] = 0; }, true);
  let held = {}; const hush = () => { held = {}; };
  function pads() {
    const list = [...(navigator.getGamepads?.() || [])].filter(g => g?.connected), racing = on && !open_ && !results;
    if (racing && api.mode === 'run') for (const s of api.seats()) if (s.dev?.pad !== undefined && !s.out && !padAt(s.dev.pad)) { api.pause(true); document.querySelector('#pause h2').textContent = s.name + ' lost their controller. Reconnect it to keep driving.'; break; }
    for (const g of list) {
      const B = i => !!g.buttons[i]?.pressed, x = g.axes[0] || 0, now = { a: B(0), b: B(1), x: B(2), y: B(3), st: B(9), l: B(14) || x < -.6, r: B(15) || x > .6 }, was = held[g.index], dev = { pad: g.index }; held[g.index] = now; if (!was) continue;
      const hit = k => now[k] && !was[k];
      if (open_) { const p = find(dev); if (hit('a')) yes(dev); else if (hit('b')) no(dev); else if (hit('st')) { if (ready()) go(); else yes(dev); } else if (hit('x')) mode(); else if (hit('y') && p) make(dev); else if (p && hit('l')) turn(p, -1); else if (p && hit('r')) turn(p, 1); }
      else if (results) { if (settled()) { if (hit('a') || hit('st')) again(); else if (hit('b')) change(); } }
      else if (racing) { if (hit('st')) { if (api.mode === 'pause') document.querySelector('#pause h2').textContent = 'Paused'; api.pause(api.mode !== 'pause'); } }
      else if (hit('y') && api.mode === 'title') open();
      if (creator.isOpen) return;
    }
  }
  document.getElementById('swap').onclick = change;
  return { dress, undress: drop, el, button, COLOR, choices, open, made, input, flag, paint, pads, end, draw(f) { const b = layout(); for (const s of api.seats()) f(s, b[s.i]); }, get isOpen() { return open_; }, get isOn() { return on; }, get people() { return people; } };
};
