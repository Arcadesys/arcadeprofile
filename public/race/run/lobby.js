// Invite-only Time Extended rooms. Only the code is shared, never the seat key.
window.RunLobby = (() => {
  'use strict';
  const server = document.documentElement.dataset.timeServer;
  const draftPass = document.documentElement.dataset.draftPass;
  const codeOnly = !!draftPass || window.top !== window.self;
  const pattern = /^[A-Z2-9]{6}$/;
  function open(screen, hooks, invite) {
    let ws, retry, deadline = 0, key, seq = 0, lastInput = 0, lastSlide = false;
    let closed = false, lastHeard, create, waiting, ready;
    const session = {id:null, phase:'lobby', round:0, input, leave, rematch};
    const send = obj => {
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({...obj, round:session.round}));
    };
    const heartbeat = setInterval(() => {
      if (ws && Date.now() - lastHeard > 11000) ws.close();
      else send({kind:'beat'});
    }, 3000);
    function input(action) {
      const now = performance.now();
      if (session.phase !== 'racing' || now - lastInput < (lastSlide !== !!action.slide ? 14 : 40)) return;
      lastInput = now;
      lastSlide = !!action.slide;
      send({kind:'input', seq:++seq, ...action});
    }
    function leave() {
      closed = true;
      clearInterval(heartbeat);
      clearTimeout(retry);
      send({kind:'leave'});
      ws?.close();
    }
    function page(title, html) {
      hooks.menu();
      screen.setAttribute('aria-label', title);
      screen.innerHTML = '<div class="paddock"><h2></h2>' + html +
        '<button class="leave">Race menu</button></div>';
      screen.querySelector('h2').textContent = title;
      screen.querySelector('.leave').onclick = hooks.leave;
      screen.querySelector('button').focus();
    }
    function choose(reason) {
      session.id = null;
      session.round = 0;
      session.race = session.replica = null;
      session.phase = 'lobby';
      waiting = false;
      page('Race online', `<p>Two players · Four AI rivals</p>
        <button class="go host">Create a race</button>
        <form><label for="room-code">Have a race code?</label>
        <div><input id="room-code" maxlength="6" minlength="6" autocomplete="off"
          autocapitalize="characters" spellcheck="false" placeholder="ABC234" required>
        <button>Join</button></div></form><p role="alert"></p>`);
      const input = screen.querySelector('input'), alert = screen.querySelector('[role=alert]');
      alert.textContent = reason || '';
      screen.querySelector('.host').onclick = () => {
        const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), n => letters[n % 32]).join('');
        begin(code, true);
      };
      // Enter activates the default button, even where the host forbids
      // submitting a form. Join via the socket before any navigation.
      screen.querySelector('form button').onclick = e => {
        e.preventDefault();
        const code = input.value.trim().toUpperCase();
        if (pattern.test(code)) begin(code, false);
        else { alert.textContent = 'Use six letters or numbers 2–9.'; input.focus(); }
      };
    }
    function roomPage() {
      waiting = true;
      page('Race code', `<strong class="code"></strong>
        <button class="copy">${codeOnly ? 'Copy race code' : 'Copy invite link'}</button><p role="status"></p>
        <div class="seats" aria-live="polite"></div><button class="go ready">Ready to race</button>`);
      screen.querySelector('.code').textContent = session.code;
      const copied = screen.querySelector('[role=status]');
      screen.querySelector('.copy').onclick = async () => {
        const url = new URL(location.href);
        url.search = new URLSearchParams({race:'run',room:session.code});
        url.hash = '';
        try {
          await navigator.clipboard.writeText(codeOnly ? session.code : url.href);
          copied.textContent = codeOnly ? 'Race code copied' : 'Invite link copied';
        }
        catch { copied.textContent = 'Share the six-character code above.'; }
      };
      ready = screen.querySelector('.ready');
      ready.onclick = () => { hooks.sound(); send({kind:'ready'}); };
      ready.focus();
    }
    function rematch() { send({kind:'ready'}); }
    function handle(msg) {
      if (msg.kind === 'seat') {
        session.id = msg.id;
        deadline = 0;
        create = false;
      } else if (msg.kind === 'grid') {
        session.round = msg.round;
        seq = 0;
        waiting = false;
        page('Starting engines…', '<p>Waiting for both drivers</p>');
        hooks.grid(msg);
        send({kind:'loaded'});
      } else if (msg.kind === 'frame') {
        if (msg.round === session.round) hooks.frame(msg);
      } else if (msg.kind === 'status') {
        const prev = session.phase;
        const {phase, seats, round} = msg;
        Object.assign(session, {phase, round, seats});
        const me = seats[session.id], peer = seats[1-session.id];
        if (phase === 'lobby') {
          if (!waiting) roomPage();
          screen.querySelector('.seats').replaceChildren(...seats.map((s, i) => {
            const row = document.createElement('p');
            row.textContent = 'Player ' + (i+1) + (i === session.id ? ' (you)' : '') + ' · ' +
              (!s.connected ? 'Waiting' : s.ready ? 'Ready' : 'Joined');
            return row;
          }));
          ready.textContent = me.ready ? 'Waiting for friend…' : 'Ready to race';
          ready.disabled = me.ready;
        }
        if (phase === 'racing' && prev !== phase) hooks.start();
        if (phase === 'results') hooks.results(me, peer);
        if (phase === 'racing') hooks.peer(peer);
      }
    }
    function connect() {
      lastHeard = Date.now();
      const url = new URL('/time-online/' + session.code, server === 'self' ? location.origin : server);
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = ws = draftPass ? new WebSocket(url, ['race-preview', draftPass]) : new WebSocket(url);
      socket.onopen = () => send({kind:'join', version:RunRoad.VERSION, create, token:key});
      socket.onmessage = e => {
        if (socket !== ws || closed) return;
        lastHeard = Date.now();
        handle(JSON.parse(e.data));
      };
      socket.onclose = e => {
        if (closed || socket !== ws) return;
        ws = null;
        if (e.code === 4000 || session.id === null || (deadline && Date.now() >= deadline)) {
          choose(e.reason || 'Connection lost. Create or join a race.');
          return;
        }
        deadline ||= Date.now() + 14000;
        session.phase = 'reconnecting';
        waiting = false;
        page('Reconnecting…', '<p>The race continues.</p>');
        retry = setTimeout(connect, 650);
      };
    }
    function begin(code, host) {
      hooks.sound();
      session.code = code;
      create = host;
      deadline = 0;
      key = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('');
      page('Connecting…', '');
      connect();
    }
    if (invite && pattern.test(invite)) begin(invite, false);
    else choose(invite ? 'Check your invite code.' : '');
    return session;
  }
  return {open, enabled:!!server};
})();
