// The new race on the page: controls, the display, sounds, the screens before and after, and the loop that runs it.
window.makeRunPlay = env => {
  'use strict';
  const { sound } = env, clamp = RunRoad.clamp, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const SAVE = 'time-extended-options', opts = { body: 'aim', rival: false, crash: reduced ? 'short' : 'full', shake: !reduced, course: 'full', calm: reduced };
  try { Object.assign(opts, JSON.parse(localStorage.getItem(SAVE)) || {}); } catch { /* no saved options */ }
  const touchy = matchMedia('(pointer:coarse)').matches;

  /* ---------- Page ---------- */
  const root = el('div', touchy ? 'touch' : '');
  root.id = 'run';
  root.hidden = true;
  document.body.append(root);
  const soloHud = RunUI.hud(root, false);
  const duoHud = RunUI.hud(root, true);
  const rivalView = el('div');
  rivalView.id = 'rv';
  rivalView.hidden = true;
  rivalView.append(el('small'));
  root.append(rivalView);
  let duo = null, network = null;
  const connection = el('div', 'connection');
  connection.setAttribute('role', 'status');
  connection.hidden = true;
  root.append(connection);
  const pads = el('div'); pads.id = 'rk'; root.append(pads); const screen_ = el('div'); screen_.id = 'rx'; root.append(screen_); screen_.setAttribute('role', 'dialog');
  const set = (e, sel, t) => { const q = e.querySelector(sel); if (q.textContent !== t) q.textContent = t; };

  /* ---------- Controls ---------- */
  const key = {}, hand = { l: 0, r: 0, s: 0, b: 0 }; let tap = 0, slidHeld = 0;
  const activatesPad = e => pads.contains(e.target) && (e.code === 'Space' || e.code === 'Enter');
  if (touchy) {
    for (const [code, name] of Object.entries({l:'Left', r:'Right', s:'Slide', b:'Boost'})) {
      const button = el('button', code, name);
      const press = value => event => {
        event.preventDefault();
        hand[code] = value;
        button.classList.toggle('on', !!value);
      };
      const hold = press(1), release = press(0);
      button.addEventListener('pointerdown', hold);
      for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) {
        button.addEventListener(type, release);
      }
      button.addEventListener('keydown', e => { if (activatesPad(e)) hold(e); });
      button.addEventListener('keyup', e => { if (activatesPad(e)) release(e); });
      pads.append(button);
    }
    // Wait for release so a tap cannot also hit Resume.
    const pauseButton = el('button', 'q', 'Pause');
    pauseButton.onclick = () => pause(true);
    pads.append(pauseButton);
  }
  const down = (...k) => k.some(c => key[c]) ? 1 : 0;
  // Cross-origin frames may expose the method but forbid calling it.
  let padBlocked = false;
  function gamepads() {
    if (!padBlocked) {
      try { return navigator.getGamepads?.() || []; }
      catch (err) {
        if (err.name !== 'SecurityError') throw err;
        padBlocked = true;
      }
    }
    return [];
  }
  function input() {
    let st = down('ArrowRight', 'KeyD') - down('ArrowLeft', 'KeyA') + hand.r - hand.l, slide = down('Space') || hand.s, boost = down('ShiftLeft', 'ShiftRight', 'ArrowUp', 'KeyW') || hand.b, brake = down('ArrowDown', 'KeyS');
    for (const g of gamepads()) if (g) { const a = g.axes[0] || 0; if (Math.abs(a) > .2) st += a; st += (g.buttons[15]?.pressed ? 1 : 0) - (g.buttons[14]?.pressed ? 1 : 0); slide ||= g.buttons[0]?.pressed || g.buttons[5]?.pressed; boost ||= g.buttons[2]?.pressed || g.buttons[7]?.pressed; brake ||= g.buttons[1]?.pressed || g.buttons[6]?.pressed; }
    if (slide && !slidHeld) tap = 30; slidHeld = slide; return { st: clamp(st, -1, 1), slide, boost: boost ? 1 : 0, brake: brake ? 1 : 0 };
  }
  addEventListener('keydown', e => {
    if (replay || !on || e.metaKey || e.ctrlKey || env.busy() || activatesPad(e)) return;
    e.stopImmediatePropagation();
    const inPage = !screen_.hidden;
    if (state === 'online') {
      if (e.code === 'Escape') returnTo('online');
      return; // Native text editing, form submission and tab order.
    }
    if (e.code === 'KeyM' && !e.repeat) toggleSound();
    if (!network && !duo && e.code === 'KeyV' && !e.repeat) {
      option('rival', !opts.rival);
      const button = screen_.querySelector('[data-setting="rival"]');
      if (button) button.textContent = NAMES.rival();
    }
    if (inPage && e.code === 'Escape' && ['options','help'].includes(state)) { returnTo(state === 'help'?'controls':'options'); return; }
    if (inPage && state === 'setup' && e.code === 'Escape') { returnTo('split'); return; }
    if (inPage) {
      const buttons = [...screen_.querySelectorAll('button')];
      const i = buttons.indexOf(document.activeElement);
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code];
      if (step) {
        e.preventDefault();
        buttons[(i + step + buttons.length) % buttons.length]?.focus();
      }
      if ((e.code === 'Escape' || e.code === 'KeyP') && state === 'pause') pause(false);
      if (e.code === 'Enter' && i < 0) { e.preventDefault(); buttons[0]?.click(); }
      return;
    }
    if (/Arrow|Space/.test(e.code)) e.preventDefault();
    key[e.code] = 1;
    if (!e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) pause(true);
  }, true);
  addEventListener('keyup', e => { if (on) { key[e.code] = 0; if (screen_.hidden && !activatesPad(e)) e.stopImmediatePropagation(); } }, true);
  addEventListener('blur', () => { for (const k in key) key[k] = 0; if (network) clearControls(); else if (on && state === 'race') pause(true); });

  /* ---------- Screens ---------- */
  let on = false, state = 'title', view = null, views = {}, race = null, acc = 0, last = 0, seed = 1, endT = 0, told = {}, slow = 0, ratio = 0;
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(opts)); } catch { /* private window */ } };
  const NAMES = { rival: () => 'Watch rival: ' + (opts.rival ? 'on' : 'off'), shake: () => 'Shake: ' + (opts.shake ? 'on' : 'off'), calm: () => 'Motion: ' + (opts.calm ? 'low' : 'full') };
  const NEXT = { rival: () => !opts.rival, shake: () => !opts.shake, calm: () => !opts.calm };
  function option(k, v) { opts[k] = v; save(); if (view) Object.assign(view.opts, { calm: opts.calm, shake: opts.shake, crash: opts.crash }); if (k === 'body' && race) for (const r of duo?.drivers || [race.racers[0]]) r.body = v; }
  function show(title, lines, buttons, keys = []) {
    screen_.setAttribute('aria-label', title);
    screen_.dataset.state = state;
    pads.inert = true;
    for (const k in hand) hand[k] = 0;
    for (const button of pads.children) button.classList.remove('on');
    screen_.replaceChildren(el('h2', '', title), ...lines.map(t => el('p', '', t)));
    const row = el('div', 'row');
    for (const [text, action, primary] of buttons) {
      const button = el('button', primary ? 'go' : '', text);
      button.onclick = action;
      if (action === toggleSound) button.dataset.sound = '';
      row.append(button);
    }
    screen_.append(row);
    if (keys.length) {
      const settings = el('div', 'row');
      for (const k of keys) {
        const button = el('button', '', NAMES[k]());
        button.dataset.setting = k;
        button.onclick = () => { option(k, NEXT[k]()); button.textContent = NAMES[k](); };
        settings.append(button);
      }
      screen_.append(settings);
    }
    screen_.hidden = false;
    screen_.scrollTop = 0;
    screen_.querySelector('button').focus({ preventScroll: true });
  }
  const hide = () => { pads.inert = false; screen_.hidden = true; document.activeElement?.blur(); };
  const ALL = ['rival', 'shake', 'calm'];
  const soundLabel = () => env.muted ? 'Sound off' : 'Sound on';
  function toggleSound() {
    env.mute();
    song.muted = env.muted;
    const button = screen_.querySelector('[data-sound]');
    if (button) button.textContent = soundLabel();
  }
  function title() {
    network?.leave();
    network = null;
    const menu = pads.querySelector('.q');
    if (menu) menu.textContent = 'Pause';
    connection.hidden = true;
    duo = null;
    duoHud.hide();
    state = 'title';
    pick();
    deal();
    if (!song.paused) song.pause();
    screen_.dataset.state = state;
    screen_.setAttribute('aria-label','Fur & Fenders · Time Extended');
    screen_.hidden = false;
    pads.inert = true;
    pads.hidden = true;
    soloHud.hide();
    rivalView.hidden = true;
    RunPoster.menu(screen_, { online: RunLobby.enabled ? () => online() : null, start, setup, controls: () => keyGuide(false), settings });
  }
  function returnTo(id) {
    title();
    const b=screen_.querySelector('[data-item="'+id+'"]');
    b.focus({preventScroll:true});b.scrollIntoView({block:'nearest'});
  }
  function settings() {
    state='options';
    show('Options', [], [['Back',()=>returnTo('options'),1],[soundLabel(),toggleSound]],ALL);
    // Existing site links stay out of the Time Extended race choices.
    const games = el('div', 'row');
    for (const [name, open] of [
      ['Street race', () => location.assign('/race/street.html')],
      ['Classic', () => location.assign('/race?race=classic')]
    ]) {
      const button = el('button', '', name);
      button.onclick = open;
      games.append(button);
    }
    screen_.append(games);
  }
  function setup() {keyGuide(true);}
  function keyGuide(two) {
    state=two?'setup':'help';
    const back=()=>returnTo(two?'split':'controls');
    show(two?'Split screen':'Controls',[],two?[['Start race',startDuo,1],['Back',back]]:[['Back',back,1]]);
    RunPoster.guide(screen_, two);
  }
  // Each course is built once, the first time it is raced
  function pick() { view = views[opts.course] ||= makeRunView(env, opts.course); Object.assign(view.opts, { calm: opts.calm, shake: opts.shake, crash: opts.crash }); }
  const RIVALS = [['Bo', 'steady'], ['Ana', 'careful'], ['Cy', 'average'], ['Dee', 'brave'], ['Eli', 'wild']].map(([name, bot]) => ({ name, bot }));
  function deal() {
    race = network?.race || duo?.race || RunRace.make({
      path: view.path, seed: seed++,
      racers: [{ name: 'You', body: opts.body }, ...RIVALS.slice(0, opts.course === 'short' ? 1 : 5)]
    });
    lastOne = false;
    view.load(race, env.names(!!network));
    RunUI.setDriver(network ? null : env.portrait());
    acc = endT = wordT = 0;
    if (talk && talkEnd > sound.ac.currentTime) talk.s.stop();
    talk = null;
    talkEnd = 0;
    told = {};
    soloHud.reset();
    duoHud.reset();
    beep = 4;
    spokenCount = 4;
    openingShown = openingSpoken = false;
  }
  let lastOne = false;
  function start(course) {
    last = 0;
    sound.init();
    if (course === 'short' || course === 'full') { opts.course = course; save(); pick(); }
    deal();
    view.prewarm(layout());
    state = 'race';
    loadSounds();
    clearControls();
    tap = slidHeld = 0;
    hide();
  }
  const padIds = [null, null];
  let startHeld = false;
  function clearControls() {
    for (const code in key) key[code] = 0;
    for (const code in hand) hand[code] = 0;
    for (const button of pads.children) button.classList.remove('on');
    tap = slidHeld = 0;
    duo?.reset();
  }
  function startDuo() {
    sound.init();
    // Local play always uses the full course without changing the solo preference.
    view = views.full ||= makeRunView(env, 'full');
    Object.assign(view.opts, { calm: opts.calm, shake: opts.shake, crash: opts.crash });
    duo = RunDuo.create(RunRace, view.path, seed++, RIVALS, opts.body);
    duoHud.hide();
    soloHud.hide();
    rivalView.hidden = true;
    pads.hidden = true;
    deal();
    view.prewarm(duo.panes(innerWidth, innerHeight));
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
      if (network) return show('Race continues', ['Your kart is still on the track.'],
        [['Keep driving', () => pause(false), 1], ['Leave race', title], [soundLabel(), toggleSound]]);
      show('Paused', duo ? ['Both players are paused.'] : [],
        [['Keep driving', () => pause(false), 1], ['Start again', duo ? startDuo : start], ['Quit', title], [soundLabel(), toggleSound]],
        duo ? ['shake', 'calm'] : ALL);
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
  function results() {
    state = 'over';
    quiet();
    pads.hidden = true;
    soloHud.hide();
    duoHud.hide();
    rivalView.hidden = true;
    connection.hidden = true;
    const drivers = network ? race.racers.slice(0, 2) : duo ? duo.drivers : [race.racers[0]];
    const winner = drivers.find(r => race.place(r) === 1);
    const heading = winner ? (duo || network ? winner.name + ' wins!' : 'You win!') :
      (duo || network ? 'Race results' : drivers[0].state === 'out' ? 'Time’s up!' : 'Finish!');
    const actions = network ? [['Race again', network.rematch, 1]] : duo ? [['Race again', startDuo, 1]] : [
      ['Play again', start, 1],
      opts.course === 'full' ? ['Short race', () => start('short')] : ['Full race', () => start('full')]
    ];
    show(heading, [], [...actions, ['Race menu', title]]);
    RunUI.results(screen_, race, drivers);
    if (!duo && !network) {
      if (winner) {
        if (!lastOne) voice('youWin', 6, .2);
        sound.jingle([72, 76, 79, 84, 88, 91]);
      } else sound.jingle([67, 64, 60, 55]);
    }
  }

  /* ---------- Display ---------- */
  // One countdown per race, driven by the same clock as the HUD. A
  // reconnect reuses this state. A rematch deals a fresh grid.
  let beep = 4, spokenCount = 4, openingShown = false, openingSpoken = false;
  function opening() {
    const t = race.t;
    if (t < .65) {
      const n = Math.max(0, Math.ceil(-t));
      if (n < beep) {
        beep = n;
        const hz = n ? 440 : 880;
        tone(hz, hz, .15, 'square', .15);
        if (!duo && !n) tell('GO!', .65, 'big');
      }
      // The first frame can arrive before the clips finish decoding.
      if (n < spokenCount && voice(n ? 'say' + n : 'sayGo', n ? 4 : 5)) spokenCount = n;
    }
    if (t < 1.2 || t >= 3.4 || race.p.course === 'short') return;
    if (!openingShown) {
      openingShown = true;
      const name = race.p.stages[0].name;
      if (duo) {
        for (const r of duo.drivers) if (r.state === 'run') duoHud.note(r.id, name, 3.4);
      } else if (race.racers[network?.id ?? 0].state === 'run') tell(name, 3.4 - t);
    }
    if (!openingSpoken && voice('stage0', 4)) openingSpoken = true;
  }
  const tell = (text, seconds = 1, kind = '') => soloHud.note(0, text, race.t + seconds, kind);
  // The rival nearest to you who is still racing
  const rival = () => { const me = race.racers[0]; let b = race.racers[1]; for (const q of race.racers) if (q !== me && (q.state === 'run' || q.state === 'crash') && (b.state === 'out' || b.state === 'done' || Math.abs(q.P.s - me.P.s) < Math.abs(b.P.s - me.P.s))) b = q; return b; };
  // One big word for each big hit. Never two at once
  let wordT = 0; const WORD = { 'loose lamp':'Pop!', 'loose bumper':'Bonk!', sign: 'Splat!', gong: 'Gong!', drum: 'Boom!', truck: 'Splat!', van: 'Clang!', taxi: 'Clang!', weaver: 'Clang!', bus: 'Splat!', cone: 'Splat!', wagon: 'Hay!', duck: 'Duck!', rig: 'Splat!', fence: 'Crash!', 'own kart': 'Oof!', 'own wheel': 'Own wheel!' };
  function word(e) { const rare = e.what === 'loose lamp' || e.what === 'loose bumper' || e.what === 'own wheel' || e.what === 'gong' || e.what === 'drum'; if (e.peak < (rare ? 6 : 10) || wordT > (rare ? .3 : 0)) return; wordT = rare ? .6 : .38; tell(WORD[e.what] || (e.part === 0 ? 'Bonk!' : e.part === 2 ? 'Bump!' : ['Thud!', 'Flop!', 'Whap!'][e.n % 3]), .55, 'word low'); }
  function happen(e) {
    const id = network?.id ?? 0, me = e.id === id;
    view.event(e);
    hear(e, me);
    if (me) soloHud.event({...e, id:0}, race.t);
    if(e.type==='roadHit' && Math.abs(e.s-race.racers[id].P.s)<90){
      play('van',e.hard?.78:.3,.88);
      if(e.hard)tell('Pileup!',.8,'big');
    }
    if(e.type==='pileup' && (e.root===id || e.on===id || me)) tell(e.bodyHit?'Body slam!':e.count+'-kart pileup!',1,'big');
    if (!me) return;
    if (e.type === 'gate' && race.racers.length > 2) tell(view.path.stages[e.stage].name, 2.2);
    if (e.type === 'saved') tell('Saved!', 1, 'good');
    if (e.type === 'ricochet') tell(e.racer !== undefined ? 'Double whammy!' : 'Ricochet!', .7, 'big');
    if (e.type === 'hit') word(e);
    if (e.type === 'payback') { tell('Got ' + race.racers[e.on].name + '!', 1, 'good word low'); wordT = 1; }
    if (e.type === 'takedown') tell('Takedown!', 1, 'good');
  }

  /* ---------- Sound ---------- */
  function tone(from, to, d, type, v, pan = 0, wait = 0) { const A = sound.ac; if (!A) return; const t = A.currentTime + wait, o = A.createOscillator(), g = A.createGain(), q = A.createStereoPanner?.(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); if (q) { q.pan.value = pan; g.connect(q).connect(sound.snd.master); } else g.connect(sound.snd.master); o.start(t); o.stop(t + d + .02); }
  const noise = (d, type, f, v, wait = 0) => { if (sound.ac) sound.hit(sound.ac.currentTime + wait, d, type, f, v, sound.snd.master); };
  function hear(e, me) {
    if (!sound.ac) return; if (!me) { if (e.type === 'out' && race.racers[network?.id ?? 0].state === 'run' && race.racers.some(q => q.id !== (network?.id ?? 0) && q.state !== 'out')) voice('out' + e.id, 1); return; } const A = race.racers[e.id];
    announce(e, A);
    if (e.type === 'pay') { const k = clamp(e.boost / RunRace.SET.maxBoostAward, 0, 1), f = 660 + k * 220; if (e.kind === 'pair') { tone(523, 523, .28, 'square', .2, -.7); tone(784, 784, .4, 'square', .2, .7, .08); } tone(f, f, .1, 'triangle', .22); tone(f * 1.5, f * 1.5, .2, 'triangle', .26, 0, .07); }
    if (e.type === 'whoosh') { noise(e.big ? .5 : .3, 'bandpass', e.big ? 500 : 900, e.big ? 1 : .6); if (e.big) tone(90, 45, .4, 'sine', .5, -.6); }
    if (e.type === 'horn') play(e.what === 'rig' ? 'airhorn' : e.what === 'taxi' ? 'honk' : 'quack', e.what === 'rig' ? .6 : .5, e.what === 'duck' ? .62 : 1, e.side * .5); if (e.type === 'gate') sound.jingle([76, 81, 85]); if (e.type === 'saved') sound.jingle([60, 67, 72, 79]);
    if (e.type === 'rub') play('bump', .3, 1.15, e.side * .6); if (e.type === 'knock') play('bump', .85, 1, (e.side || 0) * .5); if (e.type === 'bang') { play('van', .7, 1.05); play('bump', .7, .9); } if (e.type === 'wobble') tone(320, 320, .4, 'sawtooth', .14);
    if (e.type === 'crash') {
      play('ram',1,.82); tone(75,36,.55,'sine',.8);
      play('bits',.5,1,0,.2); play('oof',.8,1,0,.05);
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
    return true;
  }
  let tenSaid = 0, crashCount = 0, duckSeen = null;
  function announce(e, me) {
    // A lane warning must not swallow the next zone name.
    if (e.type === 'gate' && race.racers.length > 2) voice('stage' + e.stage, 4, .5);
    if (e.type === 'saved') voice('saved', 2); if (e.type === 'takedown') voice('takedown', 2, .2); if (e.type === 'lane') voice('oncoming', 3);
    if (e.type === 'out') voice('outOfTime', 5); if (e.type === 'done') voice('finish', 5); if (e.type === 'horn' && e.what === 'duck' && duckSeen !== race) { duckSeen = race; voice('aDuck', 2, .3); }
    // A dry remark after every other crash, once the price is up
    if (e.type === 'price' && me.state !== 'out' && crashCount++ % 2 === 0) voice('dry' + (e.damage < 9000 ? 0 : e.damage < 17000 ? 1 : 2), 1, .3);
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
  function hum(dt) { const A = sound.ac, n = sound.snd, r = duo?.drivers.find(q => q.state === 'run') || race?.racers[network?.id ?? 0]; if (!A || !n.osc || !r) return; loadSounds(); music(dt, !!r.crash); ticks(dt, r); if (r.state === 'run' && r.clock > 14) tenSaid = 0; if (state === 'race' && r.state === 'run' && race.t > 0 && r.clock < 10 && !tenSaid) { tenSaid = 1; voice('ten', 4); } if (r.P.drift && !hum.slid && r.state === 'run') play('skid', .3); hum.slid = r.P.drift; const t = A.currentTime, go = state === 'race' && (r.state === 'run'), v = r.P.v / 82; n.osc.forEach(([o, m]) => o.frequency.setTargetAtTime((52 + (v * 3.2 % 1) * 55 + v * 85) * m, t, .04)); n.lp.frequency.setTargetAtTime(400 + v * 1500, t, .05); n.eg.gain.setTargetAtTime(go && !rev(go, v, r.boosting) ? .13 : 0, t, .05); if (!go) rev(0, v); const q = go && r.P.drift ? .13 + r.P.b * .3 : 0; n.sq.g.gain.setTargetAtTime(q, t, .05); n.sq2.g.gain.setTargetAtTime(q * .6, t, .05); n.wind.g.gain.setTargetAtTime(go ? v * v * .15 + (r.boosting ? .35 : 0) : state === 'race' && r.crash ? .22 : 0, t, .1); n.mus.gain.setTargetAtTime(r.crash ? .03 : .3, t, r.crash ? .03 : .3);
    if (state === 'race' && r.state === 'run' && race.t > 0 && r.clock < 10 && (beat -= dt) <= 0) { beat = r.clock < 3 ? .42 : .9; tone(70, 45, .13, 'sine', .8); tone(62, 42, .13, 'sine', .6, 0, .16); } }
  const quiet = () => { const n = sound.snd; hush(); if (motor) { motor.g.gain.cancelScheduledValues(0); motor.g.gain.value = 0; } if (n.eg) { n.eg.gain.value = 0; for (const k of ['sq', 'sq2', 'wind']) n[k].g.gain.value = 0; } };

  /* ---------- Loop ---------- */
  function layout() {
    const W = innerWidth, Hh = innerHeight, two = !network && opts.rival && state === 'race'; rivalView.hidden = !two; if (!two) return [{ id: network?.id ?? 0, box: { x: 0, y: 0, w: W, h: Hh, H: Hh } }];
    const wide = W > Hh, a = Math.round(wide ? W * .58 : Hh * .6), b = wide ? { x: a, y: 0, w: W - a, h: Hh, H: Hh } : { x: 0, y: a, w: W, h: Hh - a, H: Hh }; Object.assign(rivalView.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' }); set(rivalView, 'small', rival().name + ', full speed'); return [{ id: 0, box: wide ? { x: 0, y: 0, w: a, h: Hh, H: Hh } : { x: 0, y: 0, w: W, h: a, H: Hh } }, { id: rival().id, box: b }];
  }
  function online(invite) {
    network = RunLobby.open(screen_, {
      sound: () => sound.init(),
      leave: () => returnTo('online'),
      menu() {
        state = 'online';
        quiet();
        song.pause();
        clearControls();
        pads.hidden = pads.inert = connection.hidden = true;
        soloHud.hide();
        screen_.dataset.state = state;
        screen_.hidden = false;
      },
      grid({seed, round}) {
        // Reuse the scene during a transient disconnect. The server supplies
        // all wreckage again before the reconnecting driver resumes.
        if (network.race?.seed === seed && network.loadedRound === round) return;
        network.loadedRound = round;
        view = views.full ||= makeRunView(env, 'full');
        Object.assign(view.opts, {calm:opts.calm, shake:opts.shake});
        network.race = RunDuo.create(RunRace, view.path, seed, RIVALS).race;
        deal();
        network.replica = RunReplica.create(race, network.id, round);
        view.prewarm(layout());
      },
      start() {
        clearControls();
        last = 0;
        state = 'race';
        const menu = pads.querySelector('.q');
        if (menu) menu.textContent = 'Menu';
        loadSounds();
        hide();
      },
      frame(packet) {
        if (!network.replica.receive(packet, performance.now())) return;
        for (const event of packet.events) happen(event);
      },
      peer(other) {
        connection.hidden = other.connected;
        connection.textContent = other.out ? 'Other driver left' : 'Other driver reconnecting…';
      },
      results(me, peer) {
        if (state !== 'over') results();
        const button = screen_.querySelector('button.go');
        button.disabled = me.ready || peer.out || !peer.connected;
        button.textContent = peer.out ? 'Other driver left' : !peer.connected ? 'Reconnecting…' :
          me.ready ? 'Waiting for friend…' : peer.ready ? 'Join rematch' : 'Race again';
      }
    }, invite);
  }
  function advanceOnline(dt, time) {
    const driving = state === 'race';
    const I = driving ? input() : {st:0, slide:0, boost:0, brake:0};
    network.input(I);
    network.replica.draw(performance.now(), dt, I);
    const panes = layout();
    pads.hidden = !driving;
    if (driving) {
      opening();
      const r = race.racers[network.id], other = race.racers[1-network.id];
      if (RunDuo.finished(r) && !RunDuo.finished(other)) {
        connection.hidden = false;
        connection.textContent = 'Waiting for ' + other.name + ' to finish';
      }
      soloHud.draw(race, panes, other);
      hum(dt);
    } else soloHud.hide();
    view.draw(panes, dt, time);
  }
  function advanceDuo(dt, time) {
    const devices = [...gamepads()].filter(Boolean);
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
        if (event.type === 'gate' && event.id < 2) {
          duoHud.note(event.id, race.p.stages[event.stage].name, race.t + 2.2);
        }
        hear(event, event.id < 2);
      }
      opening();
      if (duo.complete() && (endT += dt) > 1.2) results();
    }
    const panes = duo.panes(innerWidth, innerHeight);
    if (state === 'race') duoHud.draw(race, panes);
    else duoHud.hide();
    hum(dt);
    view.draw(panes, state === 'race' ? dt : 0, time);
  }
  function advance(dt, time) {
    if (network) return advanceOnline(dt, time);
    if (duo) return advanceDuo(dt, time);
    if (state === 'race') {
      const I = input(), r = race.racers[0];
      acc += dt;
      while (acc >= RunRace.STEP) {
        acc -= RunRace.STEP;
        if (tap > 0) tap--;
        race.step([{ st: I.st, tap: tap > 0 && !r.P.drift, boost: I.boost, brake: I.brake }]);
        if (r.P.drift) tap = 0;
      }
      for (const e of race.events.splice(0)) happen(e);
      opening();
      if (!lastOne && race.racers.length > 2 && r.state === 'run' && race.racers.every(q => q === r || q.state === 'out')) { lastOne = true; tell('Last one running! You win!', 3, 'good'); voice('lastOne', 6); sound.jingle([67, 72, 76, 79, 84]); }
      if (r.state === 'out' || r.state === 'done') { endT += dt; if (endT > (r.state === 'out' ? 1.1 : 2)) results(); }
    }
    const panes = layout();
    pads.hidden = state !== 'race';
    if (state === 'race') {
      wordT -= dt;
      soloHud.draw(race, panes, rival());
    } else soloHud.hide();
    hum(dt);
    view.draw(panes, state === 'pause' ? 0 : dt, time);
  }
  let replay;
  function frame(t) { if (replay) return replay(t); if (['title','online','setup','help','options','over'].includes(state)) {last = t;return;} const raw = last ? (t - last) / 1000 : .016; last = t; slow += (raw - slow) * .03; if (slow > .024 && slow < .2 && ratio > .8 && t > 6000) { ratio = Math.max(.8, ratio * .85); env.R3.setPixelRatio(ratio); slow = .016; } advance(clamp(raw, 0, .1), t / 1000); }
  function open() { on = true; ratio = env.R3.getPixelRatio(); root.hidden = false; document.body.classList.add('running'); title();
    const url = new URL(location.href), invite = url.searchParams.get('room');
    if (RunLobby.enabled && invite) {
      url.searchParams.delete('room');
      history.replaceState(null, '', url);
      return online(invite);
    }
    if (new URLSearchParams(location.search).get('impact') === '1') {
      if(race.racers.length<3) {
        race=RunRace.make({path:view.path,racers:[{name:'You'},...RIVALS.slice(0,2)]});
        view.load(race,env.names());
      }
      replay = makeImpactReplay(env, root, view, opts);
      return;
    }
  }
  return { open, frame, advance, start, get network() { return network; }, get duo() { return duo; }, get isOn() { return on; }, get race() { return race; }, set race(r) { race = r; view.load(r, env.names()); acc = 0; }, get view() { return view; }, pick(c) { opts.course = c; title(); }, get state() { return state; }, opts, option, key };
};
