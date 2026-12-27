// Racing online: up to four people, each on their own device. This file is the connection, the shared clock, and the screens.
// How the race is kept in step is in index.html, under "Online". The relay that passes messages on is in online/.
// Without a relay to talk to, the Race online button stays hidden and the rest of the game is unchanged.
window.makeOnline = api => {
  const RELAY = 'https://afterglow-run.arcadesys.workers.dev'; // where the relay is, such as 'https://afterglow-run.NAME.workers.dev'. Empty means the site the game is on
  const { F, creator, party } = api, { el, button, COLOR } = party, $ = id => document.getElementById(id), sec = () => performance.now() / 1000;
  const EVERY = .05, SILENT = 8, RETRY = 15; // seconds: between messages, until a silent player is out of the race, and spent trying to get back in
  const base = (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('relay') || RELAY || location.origin).replace(/\/$/, '');
  const set = (e, t) => { if (e.textContent !== t) e.textContent = t; }, CODE = /[BCDFGHJKLMNPQRSTVWXZ]{4}/;

  /* ---------- Look ---------- */
  document.head.append(Object.assign(el('style'), { textContent: `
.net .code{font-size:clamp(88px,20vh,200px);line-height:1;letter-spacing:.12em;color:#ffe11a}
.net .top{display:flex;flex-wrap:wrap;gap:10px 32px;align-items:center}
.net input{font:700 clamp(56px,11vh,110px)/1.1 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;width:min(100%,5.4em);color:#14081f;background:#fff;border:6px solid #b79be0;border-radius:14px;padding:4px 16px;user-select:text;-webkit-user-select:text}
.net input:focus{outline:6px solid #ffe11a;outline-offset:3px}.net label{display:grid;gap:8px;font-size:30px}
.net .two{flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;align-items:stretch}.net .two>div{border:4px solid #7a5fa6;border-radius:18px;padding:20px;display:flex;flex-direction:column;gap:16px;align-items:flex-start;justify-content:center}
.net .two .main{font-size:36px;min-height:84px}.net button:disabled{opacity:.5}
.netmenu{position:fixed;inset:auto 0 0 0;z-index:3;background:#14081f;color:#fff;border-top:6px solid #ffe11a;padding:16px 24px;display:flex;flex-wrap:wrap;gap:14px;align-items:center;font:700 28px/1.25 system-ui,sans-serif}.netmenu[hidden]{display:none}
.netmenu button{font:inherit;color:#fff;background:#3a2456;border:3px solid #b79be0;border-radius:12px;min-height:64px;padding:8px 22px}.netmenu button:focus-visible{outline:6px solid #ffe11a;outline-offset:3px}
.netsay{position:fixed;left:50%;top:36%;transform:translateX(-50%);z-index:2;width:max-content;max-width:92vw;background:#14081f;color:#fff;border:5px solid #ffe11a;border-radius:16px;padding:10px 24px;text-align:center;font:700 clamp(28px,5vh,48px)/1.15 system-ui,sans-serif;pointer-events:none}.netsay[hidden]{display:none}
@media(max-width:900px){.net .two{grid-template-columns:minmax(0,1fr)}.net .code{font-size:88px}}` }));

  /* ---------- Connection ---------- */
  let ws = null, room = '', key = '', id = -1, wanted = false, lostAt = 0, tries = 0, heardAt = 0;
  const people = new Map(); // seat number: {id, spec, name, wins, here, busy, raced}
  const say = o => { if (ws?.readyState === 1 && id >= 0) ws.send(JSON.stringify(o)); };
  function connect() {
    const w = ws = new WebSocket(`${base.replace(/^http/, 'ws')}/online/${room}?key=${key}`); heardAt = sec();
    w.onmessage = e => { if (w === ws) heard(e.data); }; w.onclose = w.onerror = () => { if (w === ws) dropped(); };
  }
  function dropped() {
    if (!wanted) return; ws = null; if (!lostAt) lostAt = sec();
    if (sec() - lostAt > RETRY) { leave(id < 0 ? 'Could not reach the race. Check your internet and try again.' : 'Your connection dropped, and it did not come back.'); return; }
    note('Connection lost. Trying again…'); setTimeout(() => { if (wanted && !ws) connect(); }, 600 + 400 * Math.min(tries++, 4));
  }
  const REFUSED = { 'no room': 'There is no race with that code. Check the letters and try again.', full: 'That race is full. Four people is the most.', 'host left': 'The host left, so the race is closed.', replaced: 'This race is open in another tab.' };
  function heard(data) {
    if (typeof data !== 'string') return; heardAt = sec(); let from = -1, o;
    if (data[0] !== '{') { from = +data[0]; data = data.slice(1); } try { o = JSON.parse(data); } catch { return; } if (!o || typeof o !== 'object') return;
    if (from < 0) {
      if (o.k === 'no') { wanted = false; leave(id >= 0 && o.why === 'no room' ? REFUSED['host left'] : REFUSED[o.why] || 'The race is closed.'); }
      if (o.k === 'hi') {
        id = o.id; lostAt = tries = 0; note(''); offs = []; for (const p of people.values()) p.here = o.ids.includes(p.id); for (const n of o.ids) person(n).here = true;
        me(); if (host()) lobby(); else ping(3); draw();
      }
      if (o.k === 'in') { const p = person(o.id); if (!o.back) { p.wins = 0; p.spec = null; } p.here = true; me(); if (host()) { lobby(); if (o.back && race) say({ k: 'road', n: race.n, r: [0, api_net().log] }); } if (!o.id) note(''); draw(); }
      if (o.k === 'out') { const p = person(o.id); p.here = false; if (!race) people.delete(o.id); if (!o.id && id) note('The host lost their connection. Waiting for them…'); draw(); }
      return;
    }
    const p = person(from); p.here = true;
    if (o.k === 'bye') { if (!from) leave(REFUSED['host left']); else { p.here = false; p.raced = -99; if (!race) people.delete(from); draw(); } return; }
    if (o.k === 'me') { p.spec = F.decode(o.code); p.name = p.spec ? creator.title(p.spec).slice(0, 24) : 'Player ' + (from + 1); p.busy = !!o.busy; draw(); return; }
    if (o.k === 'ping' && host()) { say({ k: 'pong', to: from, t: o.t, h: sec() }); return; }
    if (o.k === 'pong' && !from && o.to === id) { sync(o); return; }
    if (!from) {
      if (o.k === 'lobby') { rules = { race: String(o.race), busy: !!o.busy }; for (const [n, w] of o.wins || []) if (people.has(n)) people.get(n).wins = +w || 0; if (!race) api.setRace(rules.race); draw(); return; }
      if (o.k === 'start') { rules = { race: String(o.race), busy: true }; if (o.ids?.includes(id) && !creator.isOpen && o.ids.every(n => people.has(n))) begin(o); else { closeResults(); draw(); } return; }
      if (o.k === 'end') { rules.busy = false; if (race?.n === o.n) finish(o.list); else draw(); return; }
      if (o.k === 'road' && race?.n === o.n) { api.hear(0, { r: o.r }, now()); return; }
    }
    if (!race || o.n !== race.n) return; p.raced = sec();
    if (o.k === 'final') { if (host()) { race.finals.set(from, o); settle(); } return; }
    if (o.k === 'at') { api.hear(from, o, +o.t || 0); for (const e of o.e || []) if (e && e.to === id) api.hear(from, e, +o.t || 0); }
  }
  const api_net = () => window.afterglow.net;

  /* ---------- One clock for everyone: the host's ---------- */
  let offs = [], off = 0, pinged = 0;
  const host = () => id === 0, now = () => sec() + (host() ? 0 : off);
  function ping(n = 1) { pinged = sec(); say({ k: 'ping', t: sec() }); if (n > 1) setTimeout(() => ping(n - 1), 150); }
  // The quickest round trip gives the best guess of what the host's clock says
  function sync(o) { const rtt = sec() - o.t; offs.push({ rtt, off: o.h + rtt / 2 - sec() }); if (offs.length > 12) offs.shift(); off = offs.reduce((a, b) => b.rtt < a.rtt ? b : a).off; }

  /* ---------- People ---------- */
  const person = n => { if (!people.has(n)) people.set(n, { id: n, spec: null, name: 'Player ' + (n + 1), wins: 0, here: false, busy: false, raced: sec() }); return people.get(n); };
  let mineId = null; const choice = () => { const l = party.choices(); return l.find(c => c.id === mineId) || (creator.current && l.find(c => c.spec === creator.current)) || l[0]; };
  function me() { const c = choice(), p = person(id); p.spec = c.spec; p.name = creator.title(c.spec); p.busy = creator.isOpen; say({ k: 'me', code: F.encode({ ...c.spec, name: p.name.slice(0, 16) }), busy: p.busy }); }
  const lobby = () => say({ k: 'lobby', race: raceId, busy: !!race, wins: [...people.values()].map(p => [p.id, p.wins]) });
  function turn(d) { const l = party.choices(), i = l.indexOf(choice()); mineId = l[(Math.max(0, i) + d + l.length) % l.length].id; me(); draw(); }

  /* ---------- Screens ---------- */
  let screen = '', raceId = 'dash', rules = { race: 'dash', busy: false }, race = null, count_ = 0, solo = null, look0 = 'kart', focusAfter = null;
  const root = el('section', 'tg net'); root.hidden = true; root.setAttribute('aria-label', 'Race online'); document.body.append(root);
  const menu = el('div', 'netmenu'), banner = el('div', 'netsay'); menu.hidden = banner.hidden = true; banner.setAttribute('role', 'status'); menu.append(el('span', '', 'The race keeps going.'), button('Keep driving', '', () => { menu.hidden = true; }), button('Leave the race', '', () => leave())); document.body.append(menu, banner);
  let noted = ''; const note = t => { noted = t; if (race) { banner.hidden = !t; set(banner, t); } else draw(); };
  const link = () => location.origin + location.pathname + '#' + room;
  function show(name, focus) { screen = name; root.hidden = !name; for (const s of ['title', 'pause', 'over']) $(s).hidden = !!name || s !== 'title'; $('hud').hidden = true; $('touch').classList.remove('on'); focusAfter = focus; draw(); }
  function draw() {
    if (!screen || root.hidden) return; const held = document.activeElement?.dataset?.f; root.textContent = '';
    const b = (text, cls, f, name = text) => { const e = button(text, cls, f); e.dataset.f = name; return e; };
    if (screen === 'menu') {
      const two = el('div', 'two'), a = el('div'), c = el('div'), l = el('label', '', 'Or type a friend\'s code'), i = el('input'), join = b('Join', '', () => enter(i.value));
      i.maxLength = 4; i.autocomplete = 'off'; i.spellcheck = false; i.value = typed; i.dataset.f = 'code'; i.oninput = () => { i.value = typed = i.value.toUpperCase().replace(/[^A-Z]/g, ''); }; i.onkeydown = e => { if (e.code === 'Enter') enter(i.value); };
      l.append(i); a.append(el('p', '', 'You get a four-letter code to give to your friends.'), b('Start a new race', 'main', create)); c.append(l, join); two.append(a, c);
      const s = el('p', 'say', noted || 'Two to four people, each on their own device.'); s.setAttribute('role', 'status'); root.append(el('h2', 'num', 'Race online'), s, two, bar(b('Back to title', '', () => leave())));
    }
    if (screen === 'wait') root.append(el('h2', 'num', 'Race online'), el('p', 'say', noted || 'Connecting…'), bar(b('Back to title', '', () => leave())));
    if (screen === 'lobby') {
      const top = el('div', 'top'), here = [...people.values()].filter(p => p.here), n = here.filter(p => !p.busy).length, seats = el('div', 'seats'), copy = b('Copy link', '', async () => { try { await navigator.clipboard.writeText(link()); set(copy, 'Link copied'); } catch { set(copy, 'Could not copy'); } }, 'copy');
      top.append(el('span', '', 'Race code'), el('b', 'code', room), copy);
      for (let i = 0; i < 4; i++) {
        const p = people.get(i), c = el('div', 'seat' + (p?.here ? ' in' : '')); c.style.setProperty('--c', COLOR[i]); seats.append(c); if (!p?.here) { c.append(el('p', '', 'Free')); continue; }
        const im = el('img'); im.alt = ''; if (p.spec) im.src = creator.portrait(p.spec, 384); c.append(el('span', 'n num', i + 1), im, el('b', '', p.name));
        if (i === id) { const k = el('div', 'pick'), l = b('◀', '', () => turn(-1), 'l'), r = b('▶', '', () => turn(1), 'r'); l.setAttribute('aria-label', 'Previous character'); r.setAttribute('aria-label', 'Next character'); k.append(l, r); c.append(k); }
        c.append(el('p', '', (i === id ? 'You' : i ? 'Ready' : 'Host') + (p.busy ? ', making a fursona' : '') + (p.wins ? '. ' + wins(p.wins) : '')));
      }
      const r = api.race(), s = el('p', 'say', noted || (rules.busy && !race ? 'A race is on. You are in the next one.' : here.length < 2 ? 'Give your friends the code or the link.' : host() ? 'Press Start race when everyone is here. ' + r.rule + '.' : 'Waiting for the host to start. ' + r.rule + '.')); s.setAttribute('role', 'status');
      const line = bar(); if (host()) { const g = b('Start race', 'main', start, 'go'); g.disabled = n < 2 || person(0).busy; line.append(g, b('Race: ' + r.name, '', mode, 'mode')); } else line.append(el('span', '', 'Race: ' + r.name));
      line.append(b('Boost: ' + api.boostName(), '', () => { api.nextBoost(); draw(); }, 'boost'), b('Make a fursona', '', () => { creator.open(null); me(); }, 'make'), b('Leave', '', () => leave())); root.append(top, s, seats, line);
    }
    if (screen === 'results') {
      const rank = el('div', 'rank'), l = shown; l.forEach((o, i) => { const p = people.get(o.id), d = el('div'), t = el('section'), im = el('img'); im.alt = ''; if (o.spec) im.src = creator.portrait(o.spec, 384); d.style.setProperty('--c', COLOR[o.id]); t.append(el('b', '', (o.id + 1) + '  ' + o.name + (o.id === id ? ' (you)' : '')), el('span', '', o.text)); d.append(el('strong', 'num', api.nth(i + 1)), im, t, el('span', '', wins(o.wins))); rank.append(d); });
      const line = bar(); if (host()) { const g = b('Race again', 'main', start, 'go'); g.disabled = [...people.values()].filter(p => p.here && !p.busy).length < 2; line.append(g); } else line.append(el('span', 'say', 'Waiting for the host'));
      line.append(b('Change racers', '', () => { closeResults(); draw(); }), b('Leave', '', () => leave())); root.append(el('h2', 'num', l[0] ? l[0].name + ' wins!' : 'Race over'), el('p', 'say', noted || api.race().name + '. ' + api.race().rule + '.'), rank, line);
    }
    const want = focusAfter || held; focusAfter = null; if (want) root.querySelector(`[data-f="${want}"]`)?.focus({ preventScroll: true });
  }
  const bar = (...l) => { const d = el('div', 'bar'); d.append(...l); return d; }, wins = n => n + (n === 1 ? ' win' : ' wins');
  let typed = '', shown = [];
  const closeResults = () => { if (screen === 'results') show('lobby', host() ? 'go' : null); };
  function mode() { const l = api.MODES.map(m => m.id); raceId = rules.race = l[(l.indexOf(raceId) + 1) % l.length]; api.setRace(raceId); lobby(); draw(); }

  function open(code) {
    if (screen || party.isOn || creator.isOpen || !able) return; solo = api.race().id; look0 = null; noted = ''; people.clear(); id = -1; if (code) { enter(code); if (!screen) show('menu', 'code'); } else show('menu', 'Start a new race');
  }
  async function create() {
    show('wait'); try { const r = await fetch(base + '/online/new', { method: 'POST' }); if (!r.ok) throw 0; const { code } = await r.json(); if (screen === 'wait') enter(code); } catch { if (screen === 'wait') { noted = 'Could not reach the race server. Check your internet and try again.'; show('menu'); } }
  }
  function enter(code) {
    const m = CODE.exec(String(code).toUpperCase()); if (!m || String(code).trim().length !== 4) { noted = 'A code is four letters, with no vowels.'; if (screen) draw(); return; }
    room = m[0]; key = keyFor(room); people.clear(); id = -1; noted = ''; lostAt = tries = 0; wanted = true; raceId = 'dash'; rules = { race: 'dash', busy: false }; show('wait'); api.setRace('dash'); connect();
  }
  // The same tab keeps the same seat, even after a reload
  function keyFor(r) { let k = null; try { k = sessionStorage.getItem('afterglow-seat-' + r); } catch { } if (!k) { k = [...crypto.getRandomValues(new Uint8Array(12))].map(n => n.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem('afterglow-seat-' + r, k); } catch { } } return k; }
  function leave(why = '') {
    if (wanted) say({ k: 'bye' }); wanted = false; const w = ws; ws = null; try { w?.close(1000); } catch { } const was = race; race = null; menu.hidden = banner.hidden = true; if (was) api.end(); id = -1; people.clear(); if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    noted = why; if (why) { show('menu', 'code'); return; } show(''); api.setRace(solo); $('start').focus({ preventScroll: true });
  }
  const seated = () => { if (screen === 'wait' && id >= 0) { history.replaceState(null, '', location.pathname + location.search + '#' + room); show('lobby', host() ? 'go' : 'r'); } };

  /* ---------- Race ---------- */
  let says = [], sentAt = 0, last = 0;
  function start() {
    const ids = [...people.values()].filter(p => p.here && !p.busy).map(p => p.id).sort(); if (!host() || ids.length < 2) return; const o = { k: 'start', n: ++count_ * 100 + Math.floor(Math.random() * 100), ids, seed: Math.random() * 2 ** 31 | 0, race: raceId, t0: now() + 4.5 };
    begin(o); say({ ...o, log: api_net().log }); api_net().sent = api_net().log.length; rules.busy = true;
  }
  function begin(o) {
    const order = [id, ...o.ids.filter(n => n !== id)]; race = { n: o.n, ids: o.ids, finals: new Map(), done: false, over: false }; says = []; screen = ''; root.hidden = true; menu.hidden = true; document.activeElement?.blur(); if (look0 === null) look0 = api.kart(); else api.kart(); raceId = o.race; api.setRace(o.race);
    const names = o.ids.map(n => person(n).name); race.cast = new Map(o.ids.map(n => [n, { name: names.filter(q => q === person(n).name).length > 1 ? person(n).name + ' ' + (n + 1) : person(n).name, spec: person(n).spec }])); for (const n of o.ids) person(n).raced = sec() + 6;
    api.begin({ host: host(), seed: o.seed, t0: o.t0, log: host() ? null : [...o.log || []], now, menu: on => { menu.hidden = on ? !menu.hidden : true; if (!menu.hidden) menu.querySelector('button').focus({ preventScroll: true }); }, say: e => says.push(e), people: order.map(n => ({ n, slot: o.ids.indexOf(n), name: race.cast.get(n).name, far: n !== id, hero: F.asHero(race.cast.get(n).spec || F.fromSpecies('fox')) })) }); note(noted);
  }
  function send() { const o = api.tell(); o.k = 'at'; o.n = race.n; o.t = Math.round(now() * 1000) / 1000; if (says.length) { o.e = says; says = []; } say(o); }
  // Runs every frame, and when messages arrive while the page is hidden
  function beat() {
    const t = sec(); seated(); if (wanted && ws?.readyState === 1 && id > 0 && t - pinged > 2) ping(); else if (host() && t - pinged > 20) { pinged = t; say({ k: 'tick' }); }
    if (wanted && ws && id >= 0 && [...people.values()].some(p => p.here && p.id !== id) && t - heardAt > (race ? 3 : 6) && (race || id)) { const w = ws; ws = null; w.close(); dropped(); }
    if (!race) return; if (t - sentAt > EVERY && ws?.readyState === 1) { sentAt = t; send(); }
    const my = api.seats()[0]; if (my.out && !race.done) { race.done = true; const v = api.standing(); race.mine = { v: v.value, win: !!v.win, dist: v.dist, downs: v.downs, crashes: v.crashes, t: now() }; if (host()) race.finals.set(0, race.mine); if (!race.over) note(v.win ? 'You finished ' + api.nth(v.place) + '. Watching the others.' : 'Out of time. Watching the others.'); }
    if (race.done && id && !race.over && t - (race.told || 0) > 1) { race.told = t; say({ k: 'final', n: race.n, ...race.mine }); }
    for (const q of api.seats()) if (q.far && !q.out && t - person(q.n).raced > SILENT) { q.out = 1; q.hero.visible = false; q.dolls?.clear(); q.gone = true; }
    if (host()) settle(); else if (t - person(0).raced > RETRY + 5) { closed(); }
  }
  // The host reloaded their page, so nobody is running this race any more
  function closed() { race = null; rules.busy = false; banner.hidden = menu.hidden = true; api.end(); screen = 'lobby'; api.setRace(raceId); show('lobby'); note('The host left that race. They can start another.'); }
  // Host: once everyone is home, out of time or gone, work out who won
  function settle() {
    if (!race || race.over) return; const gone = n => n !== id && t_() - person(n).raced > SILENT; if (!race.ids.every(n => race.finals.has(n) || gone(n))) return; race.over = true;
    const r = api.race(), fail = o => !o.f || r.finish && !o.f.win, num = v => Number.isFinite(v) ? v : 0, l = race.ids.map(n => ({ id: n, f: race.finals.get(n) }));
    l.sort((a, b) => !a.f - !b.f || fail(a) - fail(b) || (!a.f ? 0 : fail(a) ? num(b.f.dist) - num(a.f.dist) : (r.more ? num(b.f.v) - num(a.f.v) : num(a.f.v) - num(b.f.v)) || num(a.f.t) - num(b.f.t)));
    let place = 0; if (l[0]?.f) person(l[0].id).wins++;
    const list = l.map(({ id: n, f }) => { if (f && r.id === 'dash') place = Math.max(place + 1, num(f.v)); const what = !f ? 'Left the race' : fail({ f }) ? 'Ran out of time' : r.id === 'dash' ? 'Finished ' + api.nth(place) + ' of 12' : r.label + ' ' + api.pts2(num(f.v)); return { id: n, wins: person(n).wins, text: what + (f ? '. ' + num(f.downs) + (num(f.downs) === 1 ? ' takedown, ' : ' takedowns, ') + num(f.crashes) + (num(f.crashes) === 1 ? ' crash' : ' crashes') : '') }; });
    say({ k: 'end', n: race.n, list }); finish(list);
  }
  const t_ = sec;
  function finish(list) {
    const cast = race.cast; shown = (Array.isArray(list) ? list : []).filter(o => cast.has(o.id)).map(o => { const p = person(o.id); p.wins = +o.wins || 0; return { id: o.id, wins: p.wins, text: String(o.text).slice(0, 80), ...cast.get(o.id) }; });
    race = null; rules.busy = false; banner.hidden = menu.hidden = true; noted = ''; api.end(); for (const p of [...people.values()]) if (!p.here) people.delete(p.id); screen = 'results'; api.setRace(raceId); show('results', host() ? 'go' : null); api.jingle([72, 76, 79, 84, 88, 91]); if (host()) lobby();
  }

  /* ---------- Menus by keyboard and gamepad ---------- */
  addEventListener('keydown', e => {
    if (creator.isOpen || !screen && menu.hidden) return; if (e.metaKey || e.ctrlKey || e.altKey || e.code === 'Tab') return; if (!screen && !/Escape|Enter/.test(e.code)) return;
    const typing = document.activeElement?.tagName === 'INPUT'; e.stopImmediatePropagation();
    if (e.code === 'Escape') { e.preventDefault(); if (e.repeat) return; if (!screen) menu.hidden = true; else if (screen === 'results') closeResults(); else if (screen !== 'lobby') leave(); return; }
    if (!screen || typing && !/ArrowUp|ArrowDown/.test(e.code)) return; const d = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.code]; if (d) { e.preventDefault(); step(d); }
  }, true);
  function step(d) { const l = [...(screen ? root : menu).querySelectorAll('button:not(:disabled),input')], i = l.indexOf(document.activeElement); l[i < 0 ? 0 : (i + d + l.length) % l.length]?.focus({ preventScroll: !screen }); }
  let held = {};
  function pads() {
    for (const g of [...(navigator.getGamepads?.() || [])].filter(g => g?.connected)) {
      const B = i => !!g.buttons[i]?.pressed, x = g.axes[0] || 0, y = g.axes[1] || 0, q = { a: B(0), b: B(1), st: B(9), p: B(12) || B(14) || x < -.6 || y < -.6, n: B(13) || B(15) || x > .6 || y > .6 }, was = held[g.index]; held[g.index] = q; if (!was || creator.isOpen) continue; const hit = k => q[k] && !was[k];
      if (!screen) { if (hit('st')) menu.hidden ? api_net()?.menu(true) : menu.hidden = true; if (menu.hidden) continue; }
      if (hit('p')) step(-1); if (hit('n')) step(1); if (hit('a') && document.activeElement?.tagName === 'BUTTON') document.activeElement.click(); if (hit('b')) { if (!screen) menu.hidden = true; else if (screen === 'results') closeResults(); }
    }
  }
  // A hidden page gets no frames, so a slow timer and arriving messages keep this player in the race
  const loop = () => { requestAnimationFrame(loop); last = sec(); if (screen || race) beat(); }; requestAnimationFrame(loop);
  const hidden = () => { const t = sec(), d = t - last; if (!document.hidden || d < .04 || !screen && !race) return; last = t; if (race) api.background(Math.min(d, 1)); beat(); };
  setInterval(hidden, 250); const heard_ = heard; heard = d => { heard_(d); hidden(); };

  /* ---------- Is there a relay here? ---------- */
  let able = false; if (/^http/.test(base)) fetch(base + '/online').then(r => r.ok ? r.json() : null).then(o => { if (!o?.online) return; able = true; for (const b of document.querySelectorAll('.online')) b.hidden = false; const c = location.hash.slice(1); if (CODE.test(c) && c.length === 4) open(c); }).catch(() => { });
  addEventListener('hashchange', () => { const c = location.hash.slice(1); if (c.length === 4 && CODE.test(c) && c !== room) open(c); });
  return { open: () => open(), pads, made() { const c = creator.current && party.choices().find(q => q.spec === creator.current); if (c) mineId = c.id; if (id >= 0) me(); draw(); }, get look0() { return look0; }, get isOpen() { return !!screen; }, get isOn() { return !!screen || !!race; }, get people() { return people; }, get race() { return race; }, get room() { return room; }, start, now };
};
