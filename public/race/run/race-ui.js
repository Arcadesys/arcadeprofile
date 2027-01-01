// One HUD per human driver. Feedback follows the race clock, never wall time or
// animation timing. Nothing in this module advances or mutates the race.
window.RunUI = (() => {
  'use strict';
  const label = {
    pair: 'Threaded!', oncoming: 'Oncoming', near: 'Near miss', slide: 'Slide',
    swipe: 'Sideswipe', slingshot: 'Slingshot', recovery: 'Saved!', takedown: 'Takedown'
  };
  const place = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
  const seconds = n => (Math.round(n * 10) / 10) + 's';
  const number = n => Math.round(n).toLocaleString('en-US');
  const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  function show(el, visible) {
    const hidden = !visible;
    if (el.hidden !== hidden) el.hidden = hidden;
  }
  const element = (tag, name, text) => {
    const node = document.createElement(tag);
    node.className = name;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  // Use the player's saved fursona when one is present. A custom driver gets
  // the same emotion marks as the sticker art without replacing their face.
  function setDriver(url) {
    document.getElementById('run').classList.toggle('custom-driver', !!url);
    document.getElementById('run').style.setProperty('--custom-face', url ? 'url("' + url + '")' : 'none');
  }
  function face(id, mood) {
    const node = element('div', 'driver-face driver-' + id + ' ' + mood);
    node.setAttribute('aria-hidden', 'true');
    return node;
  }
  function buildPanel(layer, id, split) {
    const panel = element('section', 'instruments');
    panel.dataset.driver = id;
    panel.setAttribute('aria-label', split ? 'Player ' + (id + 1) : 'Race');
    panel.innerHTML = `
      <div class="duo-top">
        <div class="rank-plate">
          <div class="standing">${split ? '<b>P' + (id+1) + '</b>' : ''}<strong></strong></div>
          <div class="rival-gap"></div>
        </div>
        <div class="time-bank">
          <div class="dial">
            <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
              <path d="M11 2H21M16 2V6M24 10L28 6M16 18L21 12"/>
              <circle cx="16" cy="18" r="11"/>
            </svg><span class="seconds"></span>
          </div>
          <div class="clock-state"></div>
          <div class="receipt" role="status" hidden></div>
        </div>
        <div class="route-plate"><strong></strong><div class="stage-name"></div></div>
      </div>
      <div class="reaction" hidden><div class="damage"></div></div>
      <div class="callout" role="status" hidden></div>
      <div class="duo-bottom">
        <div class="chain-plate"><span>Multiplier</span> <strong></strong></div>
        <div class="power-plate"><span class="speed"></span>
          <div class="boost-award" role="status" hidden></div>
          <div class="charge"><b class="boost"></b><span class="gauge"><i></i></span></div>
        </div>
      </div>`;
    const get = s => panel.querySelector(s);
    get('.reaction').prepend(face(id, 'dizzy'));
    layer.append(panel);
    return {
      panel, rank:get('.standing strong'), rival:get('.rival-gap'), clock:get('.seconds'),
      clockState:get('.clock-state'), bank:get('.time-bank'), receipt:get('.receipt'),
      distance:get('.route-plate strong'), stage:get('.stage-name'), message:get('.callout'),
      mult:get('.chain-plate strong'), boost:get('.boost'), boostAward:get('.boost-award'), gauge:get('.gauge i'),
      speed:get('.speed'), reaction:get('.reaction'), damage:get('.damage')
    };
  }

  function hud(root, split) {
    const layer = element('div', 'race-hud');
    layer.id = split ? 'duo' : 'solo-hud';
    layer.hidden = true;
    root.append(layer);
    const divider = element('div', 'divider');
    if (split) layer.append(divider);
    const panels = (split ? [0, 1] : [0]).map(id => buildPanel(layer, id, split));
    function reset() {
      layer.hidden = true;
      for (const ui of panels) {
        ui.call = ui.award = ui.chargeAward = null;
        ui.recoverUntil = -Infinity;
        ui.penalty = 0;
        ui.reaction.hidden = ui.message.hidden = ui.receipt.hidden = ui.boostAward.hidden = true;
      }
    }
    reset();
    function note(id, text, until, kind = '') {
      panels[id].call = text ? { text, until, kind } : null;
    }
    function event(e, now) {
      const ui = panels[e.id];
      if (!ui) return;
      const say = text => note(e.id, text, now + 1.45);
      switch (e.type) {
        case 'gate':
          ui.award = { s:e.s, why:'Checkpoint', until:now + 1.65 };
          break;
        case 'pay': {
          const old = ui.chargeAward;
          const combo = old && old.boost > 0 && old.until > now + .55;
          ui.chargeAward = {
            boost:e.boost + (combo ? old.boost : 0),
            why:combo ? 'Combo' : label[e.kind] || 'Bonus', until:now + 1.65
          };
          break;
        }
        case 'scrape':
        case 'shunt':
          ui.award = { s:-e.s, why:e.type === 'shunt' ? 'Hard hit' : 'Scrape', until:now + 1.4 };
          break;
        case 'wobble': say(e.dir > 0 ? '◀ Steer left' : 'Steer right ▶'); break;
        case 'save': say('Saved!'); break;
        case 'lane': say('Keep right ▶'); break;
        case 'crash':
          ui.award = ui.call = ui.chargeAward = null;
          ui.penalty = 0;
          ui.recoverUntil = -Infinity;
          break;
        case 'price': ui.penalty = e.s; ui.recoverUntil = now + 2; break;
        case 'back': ui.recoverUntil = now + 2; break;
      }
    }

    function bounds(node, x, y, w, h) {
      if (node.x === x && node.y === y && node.w === w && node.h === h) return;
      Object.assign(node, {x, y, w, h});
      Object.assign(node.style, { left:x+'px', top:y+'px', width:w+'px', height:h+'px' });
    }
    function draw(race, panes, rival) {
      show(layer, true);
      if (split) {
        const a = panes[0].box, b = panes[1].box;
        if (b.x) bounds(divider, a.w, 0, b.x - a.w, a.h);
        else bounds(divider, 0, a.h, a.w, b.y - a.h);
      }
      for (const [id, ui] of panels.entries()) {
        const { box } = panes[id];
        bounds(ui.panel, box.x, box.y, box.w, box.h);
        const seat = panes[id].id;
        if (ui.panel.dataset.driver !== String(seat)) {
          ui.panel.dataset.driver = seat;
          ui.panel.querySelector('.driver-face').className = 'driver-face driver-' + seat + ' dizzy';
        }
        const r = race.racers[seat], done = RunDuo.finished(r);
        const c = r.state === 'crash' ? r.crash : null;
        const held = c && !c.paid;
        const reacting = !done && (c ? c.hits > 0 || c.paid : race.t < ui.recoverUntil);
        ui.panel.classList.toggle('wrecked', !!c);
        ui.panel.classList.toggle('recovering', !!reacting);
        ui.panel.classList.toggle('eliminated', done);
        put(ui.rank, place(race.place(r)));
        if (rival) {
          const d = Math.round(rival.P.s - r.P.s);
          const gap = Math.abs(d) < 6 ? 'alongside' : Math.abs(d) + ' m ' + (d > 0 ? 'ahead' : 'behind');
          put(ui.rival, rival.state === 'out' ? 'Last one running' :
            rival.name + ' ' + (rival.state === 'done' ? 'finished' : gap));
        }
        const left = Math.ceil(Math.max(0, r.clock) - 1e-6);
        put(ui.clock, left + 's');
        ui.bank.classList.toggle('urgent', !done && left <= 10 && !held);
        put(ui.clockState, held ? 'Clock held' : !done && left <= 10 ? 'Hurry!' : '');
        const bonus = ui.award;
        const cost = race.t < ui.recoverUntil && ui.penalty > 0;
        const earned = !done && !c && bonus && race.t < bonus.until;
        show(ui.receipt, cost || earned);
        if (cost || earned) {
          const s = cost ? -ui.penalty : bonus.s;
          ui.receipt.classList.toggle('cost', s < 0);
          put(ui.receipt, (s < 0 ? '−' : '+') + seconds(Math.abs(s)) + ' · ' + (cost ? 'Crash' : bonus.why));
        }
        show(ui.reaction, reacting);
        if (reacting) {
          const damage = c ? c.damage : r.last?.R;
          put(ui.damage, damage ? number(damage * 10) + ' damage' : 'Ouch!');
        }
        put(ui.distance, (Math.max(0, race.p.finish - r.P.s) / 1000).toFixed(1) + ' km');
        put(ui.stage, c ? 'Tumble' :
          race.p.stages.length > 1 ? 'Stage ' + (r.stage + 1) + '/' + race.p.stages.length : 'To finish');
        put(ui.mult, '×' + (1 + r.chain.n * .2).toFixed(1));
        const charge = ui.chargeAward;
        const charging = !done && !c && charge && race.t < charge.until;
        show(ui.boostAward, charging);
        if (charging) {
          const percent = Math.round(charge.boost * 100);
          put(ui.boostAward, (percent ? '+' + percent + '% boost' : 'Boost full') + ' · ' + charge.why);
        }
        const boost = Math.round(r.boost * 100);
        if (boost !== ui.lastBoost) {
          put(ui.boost, 'Boost ' + boost + '%');
          ui.gauge.style.width = boost + '%';
          ui.lastBoost = boost;
        }
        put(ui.speed, Math.round(r.P.v * 3.6) + ' km/h');
        let message = ui.call && race.t < ui.call.until ? ui.call.text : '';
        // Give each driver time to read the choice before the overhead sign.
        const fork = race.p.stages[r.stage].fork;
        const choosing = fork && !c && !done && r.P.s >= fork.a - 240 && r.P.s < fork.a - 12;
        if (choosing && !message) message = '↖ Wide   ·   Tight ↗';
        if (done) message = r.state === 'out' ? 'Out of time' : 'Finished!';
        else if (race.t < 0) message = String(Math.ceil(-race.t));
        else if (split && race.t < .65 && !c) message = 'GO!';
        show(ui.message, message);
        if (message) {
          put(ui.message, message);
          ui.message.classList.toggle('countdown', race.t < 0 || message === 'GO!');
          ui.message.classList.toggle('comic', !!c && !!ui.call?.kind.includes('word'));
        }
      }
    }
    return { draw, note, event, reset, hide() { layer.hidden = true; } };
  }

  function results(screen, race, drivers) {
    const board = element('div', 'finish-board');
    const duo = drivers.length > 1;
    board.classList.toggle('pair', duo);
    for (const r of drivers) {
      const standing = race.place(r);
      const rank = place(standing);
      const finished = r.state === 'done';
      const status = finished ? 'Finished' : standing === 1 ? 'Last kart running' : 'Out of time';
      const mood = finished || standing === 1 ? 'cheer' : 'tired';
      const card = element('section', 'finish-card');
      card.dataset.driver = r.id;
      const body = element('div', 'finish-copy');
      const title = element('h3', 'finish-name', duo ? r.name + ' · ' + rank + ' ' : rank + ' · ');
      title.append(element('span', 'outcome', status));
      const progress = Math.floor(100 * (r.end?.s ?? r.P.s) / race.p.finish);
      const q = r.stat;
      const highlight = q.lost ? 'Time lost ' + seconds(q.lost) : 'No time lost';
      const feat = element('p', 'feat', (finished ? '100' : Math.min(99, progress)) + '% complete ');
      feat.append(element('span', 'highlight', highlight));
      body.append(title, element('p', 'earned-boost', 'Boost earned ' + Math.round(q.boostEarned * 100) + '%'), feat);
      const portrait = element('div', 'finish-portrait');
      portrait.append(face(r.id, mood));
      card.append(portrait, body);
      board.append(card);
    }
    screen.lastChild.before(board);
  }
  return { hud, results, setDriver };
})();
