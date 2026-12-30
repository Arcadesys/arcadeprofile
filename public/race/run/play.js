// The new race on the page: controls, the display, sounds, the screens before and after, and the loop that runs it.
window.makeRunPlay = env => {
  'use strict';
  const { sound } = env, clamp = RunRoad.clamp, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const SAVE = 'time-extended-options', opts = { body: 'aim', rival: false, crash: reduced ? 'short' : 'full', shake: !reduced, course: 'full', calm: reduced };
  try { Object.assign(opts, JSON.parse(localStorage.getItem(SAVE)) || {}); } catch { /* no saved options */ }
  const touchy = matchMedia('(pointer:coarse)').matches;

  /* ---------- Page ---------- */
  const css = el('style'); css.textContent = `
body.running>:not(#run):not(#gl){display:none!important}
#run{position:fixed;inset:0;z-index:20;--h:min(1vh,.98vw);font-family:"Racing Sans One",Impact,sans-serif;color:#fff;pointer-events:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#run[hidden],#run [hidden]{display:none!important}
#run .p{position:absolute;background:#120820;border-radius:calc(1.4*var(--h));line-height:1;white-space:nowrap}
#run small{font:700 calc(5.6*var(--h))/1.1 "Saira Semi Condensed",Arial,sans-serif;letter-spacing:.01em;display:block}
#rc{left:50%;top:calc(1.5*var(--h));transform:translateX(-50%);border:calc(.9*var(--h)) solid #120820;padding:calc(.6*var(--h)) calc(3*var(--h));font-size:calc(14.5*var(--h));display:flex;align-items:center;gap:calc(2*var(--h))}
#rc.low{background:#c00018;border-color:#fff;font-size:calc(20*var(--h))}#rc.last{background:#c00018;border-color:#fff;font-size:calc(24*var(--h))}
#rc i{display:none;gap:calc(1.6*var(--h))}#rc i b{width:calc(2*var(--h));height:calc(10*var(--h));background:#fff}#rc.held i{display:flex}
#rg,#rl{top:calc(2.5*var(--h));padding:calc(1*var(--h)) calc(2.4*var(--h));font-size:calc(13*var(--h));text-align:center}
#rg{left:calc(50% + 21*var(--h));background:#ffe11a!important;color:#120820}#rl{right:calc(50% + 21*var(--h));background:#c00018!important;border:calc(.8*var(--h)) solid #fff}#rl.count{background:#120820!important}
#rp{left:calc(2*var(--h));top:calc(2*var(--h));padding:calc(1.2*var(--h)) calc(2.2*var(--h));font-size:calc(12*var(--h));color:#ffe11a}#rp small{color:#fff}
#rf{right:calc(2*var(--h));top:calc(2*var(--h));padding:calc(1.6*var(--h)) calc(2.2*var(--h));font-size:calc(7*var(--h))}
#run .bars{display:flex;gap:calc(.8*var(--h));margin-top:calc(1*var(--h))}#run .bars i{width:calc(5*var(--h));height:calc(4*var(--h));border:calc(.5*var(--h)) solid #fff}#run .bars i.f{background:#ffe11a}#rs .bars i.f{background:#7fe3ff}#rf{text-align:right}#rf .bars i{width:calc(3.4*var(--h))}#rf .bars i.now{height:calc(6.5*var(--h));margin-top:calc(-1.2*var(--h))}#rt.word{font-size:calc(19*var(--h));color:#ffe11a}#run.touch #rt.word{font-size:calc(15*var(--h))}
#rm{left:calc(2*var(--h));bottom:calc(2*var(--h));padding:calc(1.2*var(--h)) calc(2.2*var(--h));font-size:calc(12*var(--h));color:#ffe11a}
#rs{right:calc(2*var(--h));bottom:calc(2*var(--h));padding:calc(1.2*var(--h)) calc(2.2*var(--h));font-size:calc(11*var(--h));text-align:right}
#rt{left:50%;top:calc(23.5*var(--h));transform:translateX(-50%);padding:calc(1.4*var(--h)) calc(3.4*var(--h));font-size:calc(10*var(--h));text-align:center}#rc.low~#rt{top:calc(26*var(--h))}#rc.last~#rt{top:calc(29.5*var(--h))}#rt.big,#rc~#rt.big{top:calc(29*var(--h));font-size:calc(30*var(--h));color:#ffe11a}#rt.good{background:#ffe11a;color:#120820}
#rt.low,#rc~#rt.low{top:auto;bottom:calc(5*var(--h))}
#rv{border:calc(1*var(--h)) solid #fff;background:none!important;border-radius:0!important}#rv small{position:absolute;left:0;bottom:0;background:#120820;padding:calc(1*var(--h)) calc(2*var(--h))}
#run.touch #rm{bottom:auto;top:calc(26*var(--h))}#run.touch #rs{bottom:auto;top:calc(29*var(--h))}
#rk{--w:min(104px,29vw)}#rk :is(div,button){padding:0;color:white;position:absolute;pointer-events:auto;bottom:18px;width:var(--w);height:var(--w);border-radius:50%;background:#120820;border:4px solid #fff;display:grid;place-items:center;font-size:27px;touch-action:none}#rk div.on{background:#ffe11a;color:#120820}
#rk .l{left:14px}#rk .r{left:calc(var(--w) + min(26px,7vw))}#rk .s{right:130px}#rk .b{right:14px}#rk .q{top:calc(46.5*var(--h));left:14px;bottom:auto;height:min(60px,13.5vh);border-radius:14px}
@media(max-aspect-ratio:1/1){#run{--h:min(1vh,.86vw)}#rg,#rl{left:50%;right:auto;transform:translateX(-50%);top:calc(27*var(--h))}#rt,#rc.low~#rt,#rc.last~#rt{top:calc(52*var(--h))}#rk .q{top:calc(68*var(--h));left:auto;right:14px;height:60px}}
@media(max-width:560px){#rk .s{right:14px;bottom:calc(32px + var(--w))}}#run.touch #rt.low{bottom:140px}@media(max-width:560px){#run.touch #rt.low{bottom:260px}}
#rx{position:absolute;inset:0;pointer-events:auto;background:#120820e6;display:flex;flex-direction:column;gap:2.4vh;align-items:center;justify-content:safe center;padding:3vh 4vw;overflow:auto;text-align:center}
#rx h2{font-size:min(15vh,12vw);font-weight:400;line-height:1;margin:0;color:#ffe11a}#rx p{font:700 min(5.4vh,5.6vw)/1.25 "Saira Semi Condensed",Arial,sans-serif;margin:0;max-width:24em}
#rx .row{display:flex;flex-wrap:wrap;gap:1.6vh 1.6vw;justify-content:center}
#rx button{font:400 min(5.6vh,6vw)/1.1 "Racing Sans One",Impact,sans-serif;padding:.45em .9em;border-radius:.4em;border:4px solid #fff;background:#2c1650;color:#fff;cursor:pointer}#rx button.go{background:#ffe11a;color:#120820;border-color:#ffe11a;font-size:min(9vh,9vw)}#rx button:focus-visible{outline:6px solid #7fe3ff;outline-offset:4px}`;
  const root = el('div'); root.id = 'run'; root.hidden = true; if (touchy) root.classList.add('touch'); document.head.append(css); document.body.append(root);
  const plate = (id, html = '') => { const e = el('div', 'p'); e.id = id; e.innerHTML = html; root.append(e); return e; };
  const H = { view: plate('rv', '<small></small>'), place: plate('rp', '<span></span><small></small>'), clock: plate('rc', '<i><b></b><b></b></i><span></span>'), loss: plate('rl', '<small></small><span></span>'), gain: plate('rg', '<span></span><small></small>'), left: plate('rf', '<span></span><small></small><div class="bars">' + '<i></i>'.repeat(5) + '</div>'), mult: plate('rm', '<span></span><div class="bars">' + '<i></i>'.repeat(5) + '</div>'), speed: plate('rs', '<span></span><div class="bars">' + '<i></i>'.repeat(4) + '</div>'), tell: plate('rt') };
  let duo = null;
  const duoHud = makeDuoHud(root);
  const pads = el('div'); pads.id = 'rk'; root.append(pads); const screen_ = el('div'); screen_.id = 'rx'; root.append(screen_); screen_.setAttribute('role', 'dialog');
  const set = (e, sel, t) => { const q = sel ? e.querySelector(sel) : e; if (q.textContent !== t) q.textContent = t; };

  /* ---------- Controls ---------- */
  const key = {}, hand = { l: 0, r: 0, s: 0, b: 0 }; let tap = 0, slidHeld = 0;
  if (touchy) for (const [c, k, name] of [['l', 'l', 'Left'], ['r', 'r', 'Right'], ['s', 's', 'Slide'], ['b', 'b', 'Boost'], ['q', 'q', 'Pause']]) {
    // Wait for release before opening the menu so a tap cannot also hit Resume.
    if (k === 'q') {
      const pauseButton = el('button', c, name);
      pauseButton.onclick = () => pause(true);
      pads.append(pauseButton);
      continue;
    }
    const d = el('div', c, name), on = v => e => { e.preventDefault(); hand[k] = v; d.classList.toggle('on', !!v); }; d.addEventListener('pointerdown', on(1)); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) d.addEventListener(n, on(0)); pads.append(d); }
  const down = (...k) => k.some(c => key[c]) ? 1 : 0;
  function input() {
    let st = down('ArrowRight', 'KeyD') - down('ArrowLeft', 'KeyA') + hand.r - hand.l, slide = down('Space') || hand.s, boost = down('ShiftLeft', 'ShiftRight', 'ArrowUp', 'KeyW') || hand.b, brake = down('ArrowDown', 'KeyS');
    for (const g of navigator.getGamepads?.() || []) if (g) { const a = g.axes[0] || 0; if (Math.abs(a) > .2) st += a; st += (g.buttons[15]?.pressed ? 1 : 0) - (g.buttons[14]?.pressed ? 1 : 0); slide ||= g.buttons[0]?.pressed || g.buttons[5]?.pressed; boost ||= g.buttons[2]?.pressed || g.buttons[7]?.pressed; brake ||= g.buttons[1]?.pressed || g.buttons[6]?.pressed; }
    if (slide && !slidHeld) tap = 30; slidHeld = slide; return { st: clamp(st, -1, 1), slide, boost: boost ? 1 : 0, brake: brake ? 1 : 0 };
  }
  addEventListener('keydown', e => {
    if (replay || !on || e.metaKey || e.ctrlKey || env.busy()) return; e.stopImmediatePropagation(); const inPage = !screen_.hidden;
    if (e.code === 'KeyM' && !e.repeat) toggleSound();
    if (!duo && e.code === 'KeyV' && !e.repeat) {
      option('rival', !opts.rival);
      const button = screen_.querySelector('[data-setting="rival"]');
      if (button) button.textContent = NAMES.rival();
    }
    if (inPage && e.code === 'Escape' && state === 'options') { title(); return; }
    if (inPage && state === 'setup' && e.code === 'Escape') { title(); return; }
    if (inPage) { const l = [...screen_.querySelectorAll('button')], i = l.indexOf(document.activeElement), step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code]; if (step) { e.preventDefault(); l[(i + step + l.length) % l.length]?.focus(); } if ((e.code === 'Escape' || e.code === 'KeyP') && state === 'pause') pause(false); if (e.code === 'Enter' && i < 0) { e.preventDefault(); l[0]?.click(); } return; }
    if (/Arrow|Space/.test(e.code)) e.preventDefault(); key[e.code] = 1; if (!e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) pause(true);
  }, true);
  addEventListener('keyup', e => { if (on) { key[e.code] = 0; if (screen_.hidden) e.stopImmediatePropagation(); } }, true);
  addEventListener('blur', () => { for (const k in key) key[k] = 0; if (on && state === 'race') pause(true); });

  /* ---------- Screens ---------- */
  let on = false, state = 'title', view = null, views = {}, race = null, acc = 0, last = 0, seed = 1, endT = 0, told = {}, slow = 0, ratio = 0;
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(opts)); } catch { /* private window */ } };
  const NAMES = { body: () => opts.body === 'aim' ? 'Aim at launch' : 'Steer in midair', rival: () => 'Watch rival: ' + (opts.rival ? 'on' : 'off'), crash: () => 'Crash view: ' + opts.crash, shake: () => 'Shake: ' + (opts.shake ? 'on' : 'off'), calm: () => 'Camera tilt: ' + (opts.calm ? 'low' : 'full') };
  const NEXT = { body: () => opts.body === 'aim' ? 'steer' : 'aim', rival: () => !opts.rival, crash: () => ({ full: 'short', short: 'off', off: 'full' })[opts.crash], shake: () => !opts.shake, calm: () => !opts.calm };
  function option(k, v) { opts[k] = v; save(); if (view) Object.assign(view.opts, { calm: opts.calm, shake: opts.shake, crash: opts.crash }); if (k === 'body' && race) for (const r of duo?.drivers || [race.racers[0]]) r.body = v; }
  function show(title, lines, buttons, keys = []) {
    screen_.setAttribute('aria-label', title);
    screen_.dataset.state = state;
    pads.inert = true;
    for (const k in hand) hand[k] = 0;
    for (const button of pads.children) button.classList.remove('on');
    screen_.replaceChildren(el('h2', '', title), ...lines.map(t => el('p', '', t))); const row = el('div', 'row'); for (const [t, fn, go] of buttons) { const b = el('button', go ? 'go' : '', t); b.onclick = fn; if (fn === toggleSound) b.dataset.sound = ''; row.append(b); } screen_.append(row);
    if (keys.length) { const r = el('div', 'row'); for (const k of keys) { const b = el('button', '', NAMES[k]()); b.dataset.setting = k; b.onclick = () => { option(k, NEXT[k]()); b.textContent = NAMES[k](); }; r.append(b); } screen_.append(r); } screen_.hidden = false; screen_.scrollTop = 0; screen_.querySelector('button').focus({ preventScroll: true });
  }
  const hide = () => { pads.inert = false; screen_.hidden = true; document.activeElement?.blur(); };
  const ALL = ['body', 'rival', 'crash', 'shake', 'calm'];
  const soundLabel = () => env.muted ? 'Sound off' : 'Sound on';
  function toggleSound() {
    env.mute();
    song.muted = env.muted;
    const button = screen_.querySelector('[data-sound]');
    if (button) button.textContent = soundLabel();
  }
  function title() {
    duo = null;
    duoHud.hide();
    state = 'title';
    pick();
    deal();
    show('Fur & Fenders', [
      'Finish first or be the last kart running.',
      'Near misses and slides buy you time.',
      touchy ? 'Hold Left or Right to steer. Tap Slide in a turn.' : 'Arrow keys steer. Space slides. Shift boosts. Esc pauses.'
    ], [['Full race', () => start('full'), 1], ['Short race', () => start('short')], ['Split screen', setup]]);
    const links = el('div', 'row links');
    for (const [label, action] of [
      ['Options', settings],
      ['Crash viewer', () => location.assign('/race?impact=1')],
      ['Street race', () => location.assign('/race/street.html')],
      ['Classic', () => location.assign('/race?race=classic')]
    ]) {
      const button = el('button', '', label);
      button.onclick = action;
      links.append(button);
    }
    screen_.append(links);
  }
  function settings() {
    state = 'options';
    show('Options', ['Choose how the camera moves and how you steer after a crash.'],
      [['Back to menu', title, 1], [soundLabel(), toggleSound]], ALL);
  }
  function setup() {
    state = 'setup';
    show('Split screen', ['Two players and four rivals on the full course.'],
      [['Start race', startDuo, 1], ['Back', title]]);
    const controls = el('section', 'duo-controls');
    for (const [player, keys] of [
      ['Player 1', 'A / D steer · W boosts · S brakes · Space slides'],
      ['Player 2', '← / → steer · ↑ boosts · ↓ brakes · Enter slides']
    ]) {
      const card = el('div');
      card.append(el('strong', '', player), el('p', '', keys));
      controls.append(card);
    }
    screen_.lastChild.before(controls,
      el('p', '', 'Or connect gamepads in player order. Stick steers, A slides, X boosts, B brakes.'),
      el('p', '', 'Esc or Start pauses both views.'));
  }
  // Each course is built once, the first time it is raced
  function pick() { view = views[opts.course] ||= makeRunView(env, opts.course); Object.assign(view.opts, { calm: opts.calm, shake: opts.shake, crash: opts.crash }); }
  const RIVALS = [['Bo', 'steady'], ['Ana', 'careful'], ['Cy', 'average'], ['Dee', 'brave'], ['Eli', 'wild']].map(([name, bot]) => ({ name, bot }));
  function deal() { approach=null; view.lead=null; trailCount=0; race = duo?.race || RunRace.make({ path: view.path, seed: seed++, racers: [{ name: 'You', body: opts.body }, ...RIVALS.slice(0, opts.course === 'short' ? 1 : 5)] }); lastOne = false; view.load(race, env.names()); acc = 0; endT = 0; told = {}; gain = loss = null; tell(''); beep = 4; }
  let lastOne = false, goAt = 0;
  function start(course) { sound.init(); if (course === 'short' || course === 'full') { opts.course = course; save(); pick(); } deal(); state = 'race'; loadSounds(); for (const k in key) key[k] = 0; tap = 0; hide(); }
  const padIds = [null, null];
  let startHeld = false;
  function clearControls() {
    for (const code in key) key[code] = 0;
    duo?.reset();
  }
  function startDuo() {
    sound.init();
    // Local play always uses the full course without changing the solo preference.
    view = views.full ||= makeRunView(env, 'full');
    Object.assign(view.opts, { calm: opts.calm, shake: opts.shake, crash: opts.crash });
    duo = RunDuo.create(RunRace, view.path, seed++, RIVALS, opts.body);
    duoHud.hide();
    for (const plate of Object.values(H)) plate.hidden = true;
    pads.hidden = true;
    deal();
    clearControls();
    padIds.fill(null);
    startHeld = false;
    last = 0;
    state = 'race';
    loadSounds();
    hide();
  }
  function pause(v) {
    if (v && state === 'race') {
      state = 'pause';
      clearControls();
      quiet();
      show('Paused', duo ? ['Both players are paused.'] : [],
        [['Keep driving', () => pause(false), 1], ['Start again', duo ? startDuo : start], ['Quit', title], [soundLabel(), toggleSound]],
        duo ? ['body', 'crash', 'shake', 'calm'] : ALL);
    } else if (!v && state === 'pause') {
      state = 'race';
      clearControls();
      hide();
      last = 0;
    }
  }
  addEventListener('gamepaddisconnected', e => {
    if (!duo || !padIds.includes(e.gamepad.index)) return;
    padIds[padIds.indexOf(e.gamepad.index)] = null;
    pause(true);
  });
  const NUM = n => Math.round(n).toLocaleString('en-US'), nth = n => ['', '1st', '2nd', '3rd'][n] || n + 'th', s1 = n => (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '');
  function finishDuo() {
    state = 'over';
    quiet();
    const lines = duo.drivers.map(r => {
      const result = r.state === 'done' ? 'Finished' : 'Out of time';
      return r.name + ' · ' + nth(race.place(r)) + ' · ' + result;
    });
    const winner = duo.drivers.find(r => race.place(r) === 1);
    show(winner ? winner.name + ' wins!' : 'Race over', lines,
      [['Race again', startDuo, 1], ['Race menu', title]]);
  }
  function finish() {
    state = 'over'; quiet(); const r = race.racers[0], place = race.place(r), won = place === 1, q = r.stat, two = race.racers.length < 3, how = r.state === 'done' ? 'You crossed the line.' : won ? 'You outlasted ' + (two ? 'Bo.' : 'everyone.') : 'You ran out of time ' + Math.round(r.end.s / view.path.finish * 100) + '% of the way.';
    const extra = s1(q.gained);
    const summary = [how, extra === '0' ? 'Try a close pass to earn extra time.' :
      `You earned ${extra} extra ${extra === '1' ? 'second' : 'seconds'}.`];
    summary.push(q.far >= 20 ? `Longest flight: ${Math.round(q.far)} m.` :
      q.worst ? `Worst crash: ${NUM(q.worst)} damage.` : 'Not a scratch.');
    show(won ? 'You win!' : r.state === 'done' ? nth(place) : two ? 'Time’s up!' : 'Out! ' + nth(place),
      summary, [['Play again', start, 1], opts.course === 'full' ?
        ['Short race', () => start('short')] : ['Full race', () => start('full')], ['Race menu', title]]);
    if (won) { if (!lastOne) voice('youWin', 6, .2); sound.jingle([72, 76, 79, 84, 88, 91]); } else sound.jingle([67, 64, 60, 55]);
  }

  /* ---------- Display ---------- */
  let gain = null, loss = null, tellT = 0, beep = 4;
  const tell = (t, secs = 1, cls = '') => { H.tell.hidden = !t; H.tell.className = 'p ' + cls; H.tell.textContent = t; tellT = secs; };
  const KIND = { pair: 'Threaded!', oncoming: 'Wrong side!', near: 'Close one', slide: 'Slide', swipe: 'Rubbed', slingshot: 'Slingshot', recovery: 'Saved it', takedown: 'Takedown!', gate: 'Checkpoint' };
  const won = (s, label) => { if (gain && gain.t > .5) { gain.s += s; gain.label = label; gain.t = 1.6; } else gain = { s, label, t: 1.6 }; };
  // The rival nearest to you who is still racing
  const rival = () => { const me = race.racers[0]; let b = race.racers[1]; for (const q of race.racers) if (q !== me && (q.state === 'run' || q.state === 'crash') && (b.state === 'out' || b.state === 'done' || Math.abs(q.P.s - me.P.s) < Math.abs(b.P.s - me.P.s))) b = q; return b; };
  function hud(dt) {
    const r = race.racers[0], o = rival(), c = r.crash, racing = state === 'race' || state === 'pause'; for (const k in H) if (!['gain', 'loss', 'tell', 'view'].includes(k)) H[k].hidden = !racing; pads.hidden = state !== 'race';
    const n = Math.ceil(r.clock - 1e-6), cls = 'p' + (r.clock < 3 ? ' last' : r.clock < 10 ? ' low' : '') + (c ? ' held' : ''); if (H.clock.className !== cls) H.clock.className = cls; if (c || loss) H.place.hidden = true; if (c) H.left.hidden = H.mult.hidden = H.speed.hidden = true; set(H.clock, 'span', String(Math.max(0, n)));
    if (gain && (gain.t -= dt) <= 0) gain = null; H.gain.hidden = !gain || !racing || !!c; if (gain) { set(H.gain, 'span', '+' + s1(gain.s)); set(H.gain, 'small', gain.label); }
    if (c && (c.paid || c.damage > 0)) loss = { count: !c.paid, label: c.paid ? NUM(c.R * 10) + ' damage' : 'damage', d: c.damage * 10, s: c.price, t: 1.4 }; else if (loss && (loss.t -= dt) <= 0) loss = null;
    H.loss.hidden = !loss || !racing; if (loss) { H.loss.classList.toggle('count', !!loss.count); set(H.loss, 'small', loss.label || 'damage'); set(H.loss, 'span', loss.count ? NUM(Math.round(loss.d / 50) * 50) : '−' + s1(loss.s)); }
    set(H.place, 'span', nth(race.place(r))); const d = Math.round(o.P.s - r.P.s); set(H.place, 'small', o.state === 'out' ? (race.racers.length > 2 ? 'Last one running' : o.name + ' is out') : o.state === 'done' ? o.name + ' finished' : Math.abs(d) < 6 ? o.name + ' alongside' : o.name + ' ' + Math.abs(d) + ' m ' + (d > 0 ? 'ahead' : 'behind'));
    set(H.left, 'span', (Math.max(0, view.path.finish - r.P.s) / 1000).toFixed(1) + ' km'); { const many = race.racers.length > 2, left = race.racers.filter(q => q.state === 'run' || q.state === 'crash').length; H.left.querySelector('small').hidden = H.left.lastChild.hidden = !many; if (many) { set(H.left, 'small', left + ' left'); [...H.left.lastChild.children].forEach((e, i) => e.className = i < r.stage ? 'f' : i === r.stage ? 'f now' : ''); } } set(H.mult, 'span', '×' + (1 + r.chain.n * .2).toFixed(1)); [...H.mult.lastChild.children].forEach((e, i) => e.className = i < r.chain.n ? 'f' : ''); set(H.speed, 'span', String(Math.round(r.P.v * 3.6))); [...H.speed.lastChild.children].forEach((e, i) => e.className = r.boost > (i + .5) / 4 ? 'f' : '');
    // Leave the clock and steering controls visible throughout the approach.
    const fade=approach?clamp(1-approach.amount/.34,0,1):1;
    root.style.setProperty('--race-opacity',String(fade));
    wordT -= dt; if ((tellT -= dt) <= 0) H.tell.hidden = true; if (!racing) H.tell.hidden = true;
  }
  // One big word for each big hit. Never two at once
  let wordT = 0; const WORD = { 'loose lamp':'Pop!', 'loose bumper':'Bonk!', sign: 'Splat!', gong: 'Gong!', drum: 'Boom!', truck: 'Splat!', van: 'Clang!', taxi: 'Clang!', weaver: 'Clang!', bus: 'Splat!', cone: 'Splat!', wagon: 'Hay!', duck: 'Duck!', rig: 'Splat!', fence: 'Crash!', 'own kart': 'Oof!', 'own wheel': 'Own wheel!' };
  function word(e) { const rare = e.what === 'loose lamp' || e.what === 'loose bumper' || e.what === 'own wheel' || e.what === 'gong' || e.what === 'drum'; if (e.peak < (rare ? 6 : 10) || wordT > (rare ? .3 : 0)) return; wordT = rare ? .6 : .38; tell(WORD[e.what] || (e.part === 0 ? 'Bonk!' : e.part === 2 ? 'Bump!' : ['Thud!', 'Flop!', 'Whap!'][e.n % 3]), .55, 'word low'); }
  function happen(e) {
    view.event(e); const me = e.id === 0; hear(e, me);
    if(e.type==='roadHit' && Math.abs(e.s-race.racers[0].P.s)<90){
      play('van',e.hard?.78:.3,.88);
      if(e.hard)tell('Pileup!',.8,'big');
    }
    if(e.type==='pileup' && (e.root===0 || e.on===0 || me)) tell(e.bodyHit?'Body slam!':e.count+'-kart pileup!',1,'big');
    if (!me) return;
    if (e.type === 'pay') won(e.s, KIND[e.kind]); if (e.type === 'gate') { won(e.s, race.racers.length > 2 ? 'Stage ' + (e.stage + 1) : KIND.gate); if (race.racers.length > 2) tell(view.path.stages[e.stage].name, 2.2); } if (e.type === 'full') tell('Clock full', 1, 'good'); if (e.type === 'saved') tell('Saved!', 1, 'good');
    if(e.type==='ricochet')tell(e.racer!==undefined?'Double whammy!':'Ricochet!',.7,'big');
    if (e.type === 'shunt') { gain = null; loss = { s: e.s, t: 1.3, label: 'hard hit' }; }
    if (e.type === 'lane') tell('Keep right ▶', 2.4);
    if (e.type === 'wobble') tell(e.dir > 0 ? '◀ Steer left' : 'Steer right ▶', 1.1); if (e.type === 'save') tell('', 0); if (e.type === 'scrape') { tell('', 0); loss = { s: e.s, t: 1.2, label: 'scrape' }; }
    if (e.type === 'crash') { gain = null; loss = null; tell(opts.body === 'aim' ? '◀ Aim your leap ▶' : '◀ Steer your body ▶', opts.body === 'aim' ? .5 : 1.6, 'low'); }
    if (e.type === 'hit') word(e); if (e.type === 'price') { const q = race.racers[0].stat; q.worst = Math.max(q.worst || 0, e.damage); if (e.far >= 20) { tell(`Flew ${e.far} m!`, .9, 'word low'); wordT = 1; } } if (e.type === 'payback') { tell('Got ' + race.racers[e.on].name + '!', 1, 'good word low'); wordT = 1; } if (e.type === 'takedown') tell('Takedown!', 1, 'good');
    if (e.type === 'out') tell('Out of time', 9); if (e.type === 'done') tell('Finish!', 9, 'good');
  }

  /* ---------- Sound ---------- */
  function tone(from, to, d, type, v, pan = 0, wait = 0) { const A = sound.ac; if (!A) return; const t = A.currentTime + wait, o = A.createOscillator(), g = A.createGain(), q = A.createStereoPanner?.(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); if (q) { q.pan.value = pan; g.connect(q).connect(sound.snd.master); } else g.connect(sound.snd.master); o.start(t); o.stop(t + d + .02); }
  const noise = (d, type, f, v, wait = 0) => { if (sound.ac) sound.hit(sound.ac.currentTime + wait, d, type, f, v, sound.snd.master); };
  function hear(e, me) {
    if (!sound.ac) return; if (!me) { if (e.type === 'out' && race.racers[0].state === 'run' && race.racers.some(q => q.id && q.state !== 'out')) voice('out' + e.id, 1); return; } const A = race.racers[e.id];
    announce(e, A);
    if (e.type === 'pay') { const k = clamp(e.s / 5, 0, 1), f = 660 + k * 220; if (e.kind === 'pair') { tone(523, 523, .28, 'square', .2, -.7); tone(784, 784, .4, 'square', .2, .7, .08); } tone(f, f, .1, 'triangle', .22); tone(f * 1.5, f * 1.5, .2, 'triangle', .26, 0, .07); }
    if (e.type === 'whoosh') { noise(e.big ? .5 : .3, 'bandpass', e.big ? 500 : 900, e.big ? 1 : .6); if (e.big) tone(90, 45, .4, 'sine', .5, -.6); }
    if (e.type === 'horn') play(e.what === 'rig' ? 'airhorn' : e.what === 'taxi' ? 'honk' : 'quack', e.what === 'rig' ? .6 : .5, e.what === 'duck' ? .62 : 1, e.side * .5); if (e.type === 'gate') sound.jingle([76, 81, 85]); if (e.type === 'saved') sound.jingle([60, 67, 72, 79]);
    if (e.type === 'rub') play('bump', .3, 1.15, e.side * .6); if (e.type === 'knock') play('bump', .85, 1, (e.side || 0) * .5); if (e.type === 'bang') { play('van', .7, 1.05); play('bump', .7, .9); } if (e.type === 'wobble') tone(320, 320, .4, 'sawtooth', .14);
    if (e.type === 'crash') {
      const delay=opts.crash==='off'||A.crash?.w.kind==='wall'?0:Math.max(0,.37-(A.crash?.k||0)/120);
      play('ram',1,.82,0,delay); tone(75,36,.55,'sine',.8,0,delay);
      play('bits',.5,1,0,delay+.2); play('oof',.8,1,0,delay+.05);
      scream=play('yell',.5,1,0,delay+.42); oofs=0;
    }
    if (e.type === 'hit') { struck(e); if (e.peak > 9 && e.part < 3) { hush(); if (oofs++ < 3) { play('oof', .75, 1 - oofs * .06, 0, .03); scream = play('yell', .42, 1 + oofs * .05, 0, .3); } }
      // Drivers have opinions about people landing on them
      if (e.box >= 0 && e.peak > 6 && !(protest > sound.ac.currentTime)) { const h = { taxi: 'honk', duck: 'quack', rig: 'airhorn', bus: 'airhorn', truck: 'airhorn', weaver: 'honk', van: 'honk', cone: 'honk' }[e.what]; if (h) { protest = sound.ac.currentTime + .9; play(h, .5, h === 'quack' ? .62 : .95, 0, .18); } } }
    if (e.type === 'shunt') { play('ram', .6, 1.05); play('oof', .7, 1, 0, .08); }
    if (e.type === 'price') hush();
    if (e.type === 'back') hush();
    if (e.type === 'price') play('hubcap', .75); if (e.type === 'scrape') { play('grind', .7); play('bump', .6); } if (e.type === 'back') play('tyre', .7); if (e.type === 'unsafe') tone(1200, 1200, .1, 'square', .1); if (e.type === 'payback' || e.type === 'takedown') sound.jingle([72, 79, 84]);
  }
  // Real recordings (run/sounds.js). A little change of pitch, and never the same take twice running, so repeats don't sound copied
  let bank = null; const lastTake = {};
  function loadSounds() {
    if (bank || !sound.ac || !window.RunSounds) return; bank = {}; if (!env.muted && state === 'race') song.play().catch(() => {});
    for (const [name, takes] of Object.entries(window.RunSounds)) { bank[name] = []; for (const text of takes) sound.ac.decodeAudioData(Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer, b => bank[name].push(b), () => {}); }
  }
  function play(name, v, rate = 1, pan = 0, wait = 0) {
    const A = sound.ac, takes = bank?.[name]; if (!A || !takes?.length) return; const i = takes.length > 1 ? (lastTake[name] = ((lastTake[name] ?? -1) + 1 + Math.floor(Math.random() * (takes.length - 1))) % takes.length) : 0;
    const s = A.createBufferSource(), g = A.createGain(), q = A.createStereoPanner?.(); s.buffer = takes[i]; s.playbackRate.value = rate * (.95 + Math.random() * .1); g.gain.value = v; s.connect(g); if (q) { q.pan.value = clamp(pan, -1, 1); g.connect(q).connect(sound.snd.master); } else g.connect(sound.snd.master); s.start(A.currentTime + wait); return { s, g };
  }
  // The driver yells in the air until something stops them
  let scream = null, oofs = 0, protest = 0; const hush = () => { if (scream) { const t = sound.ac.currentTime; scream.g.gain.setTargetAtTime(0, t, .02); scream.s.stop(t + .15); scream = null; } };
  // The announcer says one thing at a time. Something more important cuts in, and anything less is dropped
  let talk = null, talkRank = 0, talkEnd = 0;
  function voice(name, rank, wait = 0) {
    const A = sound.ac, t = A?.currentTime; if (!A || !bank?.[name]?.length || talkEnd > t + wait && talkRank >= rank) return; if (talk && talkEnd > t) { talk.g.gain.setTargetAtTime(0, t, .02); talk.s.stop(t + .12); }
    talk = play(name, .85, 1, 0, wait); talk.s.playbackRate.value = 1; talkRank = rank; talkEnd = t + wait + talk.s.buffer.duration;
  }
  let tenSaid = 0, crashCount = 0, duckSeen = null;
  function announce(e, me) {
    if (e.type === 'gate' && race.racers.length > 2) voice('stage' + e.stage, 3, .5); if (e.type === 'saved') voice('saved', 2); if (e.type === 'takedown') voice('takedown', 2, .2); if (e.type === 'lane') voice('oncoming', 3);
    if (e.type === 'out') voice('outOfTime', 5); if (e.type === 'done') voice('finish', 5); if (e.type === 'horn' && e.what === 'duck' && duckSeen !== race) { duckSeen = race; voice('aDuck', 2, .3); }
    // A dry remark after every other crash, once the price is up
    if (e.type === 'price' && !me.crash?.dead && crashCount++ % 2 === 0) voice('dry' + (e.damage < 9000 ? 0 : e.damage < 17000 ? 1 : 2), 1, .3);
  }
  // Music: an ordinary audio element, so it also plays when the game is opened from a file. Where a page may not set the volume (iPhones), it stops for a crash instead
  const song = new Audio('run/music.mp3'); song.loop = true; song.preload = 'auto'; song.volume = .5; const fixed = song.volume !== .5; let loud = .5, ownSong = false; song.addEventListener('playing', () => { if (!ownSong) { ownSong = true; sound.radioOff(); } });
  function music(dt, crash) {
    if (state === 'title' || state === 'options' || state === 'setup' || env.muted) { if (!song.paused) song.pause(); return; }
    if (!ownSong) { if (bank && song.paused && !document.hidden && state === 'race') song.play().catch(() => {}); return; } const off = !sound.snd.master || sound.snd.master.gain.value < .01 || document.hidden || state === 'pause', want = crash ? .03 : talkEnd > sound.ac.currentTime ? .2 : state === 'race' ? .35 : .3;
    loud += (want - loud) * Math.min(1, dt * (crash ? 25 : 4)); if (off || fixed && crash) { if (!song.paused) song.pause(); } else { if (song.paused) song.play().catch(() => {}); if (!fixed) song.volume = clamp(loud, 0, 1); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) song.pause(); });
  // The engine is one recording played on a loop, faster as you speed up
  let motor = null; const LOOP = [.15, 3.15];
  function rev(go, v, boost) {
    const A = sound.ac, t = A.currentTime; if (!motor) { const b = bank?.engine?.[0]; if (!b) return false; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.loop = true; [s.loopStart, s.loopEnd] = LOOP; g.gain.value = 0; s.connect(g).connect(sound.snd.master); s.start(t, LOOP[0]); motor = { s, g }; }
    motor.s.playbackRate.setTargetAtTime(.5 + (v * 3.2 % 1) * .3 + v * .62 + (boost ? .15 : 0), t, .05); motor.g.gain.setTargetAtTime(go ? .2 + v * .06 : 0, t, .05); return true;
  }
  // Someone just ahead is about to change lane: a tick from the side they are moving to
  let tick = 0; function ticks(dt, r) { if ((tick -= dt) > 0 || state !== 'race' || r.state !== 'run') return; const c = race.cars.find(c => c.sig && c.s > r.P.s && c.s < r.P.s + 80); if (!c) return; tick = .26; tone(1500, 1500, .05, 'square', .16, c.sig * .9); }
  // Every hit is a body landing on something: what it hit, with the weight of the body under it. Harder is louder and deeper
  let struckAt = 0, struckV = 0;
  function struck(e) {
    const t = sound.ac.currentTime, h = clamp(e.peak / 20, .2, 1), rare = e.what === 'gong' || e.what === 'drum'; if (!rare && t - struckAt < .1 && h < struckV * 1.4) return; struckAt = t; struckV = h;
    const deep = 1.12 - h * .24, thing = { gong: 'gong', drum: 'drum', sign: 'board', fence: 'fence', truck: 'van', van: 'van', taxi: 'van', weaver: 'van', bus: 'van', cone: 'van', rig: 'van', wagon: 'thud', duck: 'drum', 'own kart': 'van', 'own wheel': 'tyre' }[e.what];
    if (thing) play(thing, rare ? 1 : .35 + h * .65, rare ? 1 : deep); else if (e.part === 0) play('head', .3 + h * .6, deep);
    play('thud', (thing ? .5 : 1) * (.25 + h * .75), deep); if (h > .55) tone(80, 38, .22, 'sine', .6 * h);
  }
  let beat = 0;
  // In the air the engine and nearly all the music drop away, so each hit lands in near silence
  function hum(dt) { const A = sound.ac, n = sound.snd, r = duo?.drivers.find(q => q.state === 'run') || race?.racers[0]; if (!A || !n.osc || !r) return; loadSounds(); music(dt, !!r.crash); ticks(dt, r); if (r.state === 'run' && r.clock > 14) tenSaid = 0; if (state === 'race' && r.state === 'run' && race.t > 0 && r.clock < 10 && !tenSaid) { tenSaid = 1; voice('ten', 4); } if (r.P.drift && !hum.slid && r.state === 'run') play('skid', .3); hum.slid = r.P.drift; const t = A.currentTime, go = state === 'race' && (r.state === 'run'), v = r.P.v / 82; n.osc.forEach(([o, m]) => o.frequency.setTargetAtTime((52 + (v * 3.2 % 1) * 55 + v * 85) * m, t, .04)); n.lp.frequency.setTargetAtTime(400 + v * 1500, t, .05); n.eg.gain.setTargetAtTime(go && !rev(go, v, r.boosting) ? .13 : 0, t, .05); if (!go) rev(0, v); const q = go && r.P.drift ? .13 + r.P.b * .3 : 0; n.sq.g.gain.setTargetAtTime(q, t, .05); n.sq2.g.gain.setTargetAtTime(q * .6, t, .05); n.wind.g.gain.setTargetAtTime(go ? v * v * .15 + (r.boosting ? .35 : 0) : state === 'race' && r.crash ? .22 : 0, t, .1); n.mus.gain.setTargetAtTime(r.crash ? .03 : .3, t, r.crash ? .03 : .3);
    if (state === 'race' && r.state === 'run' && race.t > 0 && r.clock < 10 && (beat -= dt) <= 0) { beat = r.clock < 3 ? .42 : .9; tone(70, 45, .13, 'sine', .8); tone(62, 42, .13, 'sine', .6, 0, .16); } }
  const quiet = () => { const n = sound.snd; hush(); if (motor) { motor.g.gain.cancelScheduledValues(0); motor.g.gain.value = 0; } if (n.eg) { n.eg.gain.value = 0; for (const k of ['sq', 'sq2', 'wind']) n[k].g.gain.value = 0; } };

  /* ---------- Loop ---------- */
  function layout() {
    const W = innerWidth, Hh = innerHeight, r = race.racers[0], two = opts.rival && state === 'race' && (r.crash || r.pane > 0); if (r.crash) r.pane = .5; H.view.hidden = !two; if (!two) return [{ id: 0, box: { x: 0, y: 0, w: W, h: Hh, H: Hh } }];
    const wide = W > Hh, a = Math.round(wide ? W * .58 : Hh * .6), b = wide ? { x: a, y: 0, w: W - a, h: Hh, H: Hh } : { x: 0, y: a, w: W, h: Hh - a, H: Hh }; Object.assign(H.view.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' }); set(H.view, 'small', rival().name + ', full speed'); return [{ id: 0, box: wide ? { x: 0, y: 0, w: a, h: Hh, H: Hh } : { x: 0, y: 0, w: W, h: a, H: Hh } }, { id: rival().id, box: b }];
  }
  // Keep the last 100 ms of steering and track coordinates at physics frequency.
  const trail=Array.from({length:12},()=>({})); let trailIndex=0,trailCount=0;
  function remember(r) {
    if(r.state!=='run') {trailCount=0;return;}
    const sample=trail[trailIndex], P=r.P;
    sample.x=P.x;sample.s=P.s;sample.yaw=P.h+(P.drift?P.drift*P.b:0);
    trailIndex=(trailIndex+1)%trail.length;trailCount=Math.min(trail.length,trailCount+1);
  }
  // A reversible lens move while the driver still owns the controls.
  // Pace the simulation accumulator; the fixed physics step never changes.
  let approach=null;
  function approachRate(r,I,dt) {
    if(opts.crash==='off' || r.state!=='run' || !dt) {
      approach=null; view.lead=null; return 1;
    }
    const hit=race.wallAhead(r,{st:I.st,tap:tap>0 && !r.P.drift,
      boost:I.boost && r.boost>0,brake:I.brake});
    if(hit && (!approach || approach.side!==hit.side)) {
      approach={side:hit.side, amount:0, eta:hit.eta};
    }
    if(!approach) return 1;
    if(hit) {
      approach.eta=hit.eta;
      // Start even a late prediction gently. The orbit can finish after contact.
      const target=Math.min(.87,1-hit.eta/.255);
      const speed=Math.min(1.85,.82+Math.max(0,target-approach.amount)*2);
      const limit=Math.max(approach.amount,.87-.94*hit.eta);
      approach.amount=Math.min(limit,approach.amount+dt*speed);
    } else {
      approach.amount=Math.max(0,approach.amount-dt*1.5);
      if(!approach.amount) approach=null;
    }
    view.lead=approach;
    if(!hit) return 1;
    const q=Math.min(1,hit.eta/.24);
    return .093+.907*q*q*q;
  }
  function advanceDuo(dt, time) {
    const devices = [...(navigator.getGamepads?.() || [])].filter(Boolean);
    for (const pad of devices) {
      const empty = padIds.indexOf(null);
      if (empty >= 0 && !padIds.includes(pad.index)) padIds[empty] = pad.index;
    }
    const assigned = padIds.map(index => devices.find(p => p.index === index));
    const pressed = assigned.some(p => p?.buttons[9]?.pressed);
    if (pressed && !startHeld) pause(state === 'race');
    startHeld = pressed;
    if (state === 'race') {
      const controls = assigned.map((pad, i) => RunDuo.input(i, key, pad));
      // One wall-clock accumulator. Never multiply the shared step by a camera rate.
      acc += dt;
      while (acc >= RunRace.STEP) {
        acc -= RunRace.STEP;
        duo.step(controls);
      }
      for (const event of race.events.splice(0)) {
        view.event(event);
        duoHud.event(event, race.t);
        hear(event, event.id < 2);
      }
      const n = Math.ceil(-race.t);
      if (n < beep && beep > 0) {
        beep = n;
        tone(n > 0 ? 440 : 880, n > 0 ? 440 : 880, .15, 'square', .15);
        voice(n > 0 ? 'say' + n : 'sayGo', n > 0 ? 4 : 5);
      }
      if (duo.complete() && (endT += dt) > 1.2) finishDuo();
    }
    const panes = duo.panes(innerWidth, innerHeight);
    duoHud.draw(duo, panes, opts.crash);
    hum(dt);
    view.draw(panes, state === 'race' ? dt : 0, time);
  }
  function advance(dt, time) {
    if (duo) return advanceDuo(dt, time);
    if (state === 'race') {
      const I = input(), r = race.racers[0]; acc += dt*approachRate(r,I,dt)*(opts.crash==='full'?Math.min(RunLanding.pace(r.crash),race.road.pace(r)):1); if (r.pane > 0) r.pane -= dt;
      while (acc >= RunRace.STEP) {
        acc -= RunRace.STEP;
        if (tap > 0) tap--;
        remember(r);
        race.step([{ st: I.st, tap: tap > 0 && !r.P.drift, boost: I.boost, brake: I.brake }]);
        if(r.crash && !r.crash.approach) {
          if(r.crash.w.kind==='wall') {
            r.crash.entry=approach?.amount||0;
            approach=null; view.lead=null;
          }
          r.crash.approach=Array.from({length:trailCount},(_,i)=>({...trail[(trailIndex-trailCount+i+trail.length)%trail.length]}));
        }
        if (r.P.drift) tap = 0;
      }
      // Extrapolate only the preview transform through the fractional tick.
      // At 9% speed a fixed physics tick spans several display frames.
      if(approach && trailCount && !r.crash) {
        const prev=trail[(trailIndex+trail.length-1)%trail.length], P=r.P;
        const k=acc/RunRace.STEP, nextS=P.s+(P.s-prev.s)*k;
        const edge=RunRoad.at(view.path,nextS,{}).hw+RunRace.EDGE;
        const nextX=clamp(P.x+(P.x-prev.x)*k,-edge,edge);
        approach.sample={s:nextS,x:nextX,h:P.h};
      }
      for (const e of race.events.splice(0)) happen(e);
      const n = Math.ceil(-race.t); if (n < beep && beep > 0) { beep = n; if (n > 0) { tell(String(n), .9, 'big'); tone(440, 440, .15, 'square', .15); voice('say' + n, 4); } else { tell('GO!', .8, 'big'); tone(880, 880, .4, 'square', .2); voice('sayGo', 5); if (race.racers.length > 2) goAt = 1.2; } }
      if (goAt > 0 && (goAt -= dt) <= 0) voice('stage0', 1);
      if (!lastOne && race.racers.length > 2 && r.state === 'run' && race.racers.every(q => q === r || q.state === 'out')) { lastOne = true; tell('Last one running! You win!', 3, 'good'); voice('lastOne', 6); sound.jingle([67, 72, 76, 79, 84]); }
      if (r.state === 'out' || r.state === 'done') { endT += dt; if (endT > (r.state === 'out' ? 1.1 : 2)) finish(); }
    } else if (state === 'over') { for (let i = 0; i < 2; i++) race.step(); race.events.length = 0; }
    hud(dt); hum(dt); view.draw(layout(), state === 'pause' ? 0 : dt, time);
  }
  let replay;
  function frame(t) { if (replay) return replay(t); const raw = last ? (t - last) / 1000 : .016; last = t; slow += (raw - slow) * .03; if (slow > .024 && slow < .2 && ratio > .8 && t > 6000) { ratio = Math.max(.8, ratio * .85); env.R3.setPixelRatio(ratio); slow = .016; } advance(clamp(raw, 0, .1), t / 1000); }
  function open() { on = true; ratio = env.R3.getPixelRatio(); root.hidden = false; document.body.classList.add('running'); title();
    if (new URLSearchParams(location.search).get('impact') === '1') {
      if(race.racers.length<3) {
        race=RunRace.make({path:view.path,racers:[{name:'You'},...RIVALS.slice(0,2)]});
        view.load(race,env.names());
      }
      replay = makeImpactReplay(env, root, view, opts);
      return;
    }
  }
  return { open, frame, advance, start, get duo() { return duo; }, get isOn() { return on; }, get race() { return race; }, set race(r) { race = r; view.load(r, env.names()); acc = 0; }, get view() { return view; }, pick(c) { opts.course = c; title(); }, get state() { return state; }, opts, option, key };
};
