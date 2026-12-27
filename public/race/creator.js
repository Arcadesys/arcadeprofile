// The fursona creator: a full-screen editor with a live preview, saved characters, and share codes.
// Made to be readable with low vision and usable from a sofa: big text, strong contrast, every choice and colour named in words,
// and the whole screen works by keyboard, gamepad, mouse or touch.
window.makeCreator = ({ F, kartOf, onRace, onClose }) => {
  const T = THREE, KEY = 'afterglow-fursonas', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const button = (text, cls, f) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = f; return b; };

  /* ---------- What is on each page. v is where the preview looks when that row changes ---------- */
  const opt = (k, label, v = 'body') => ({ k, label, v }), color = (k, label, v = 'body') => ({ k, label, v, color: 1 });
  const PAGES = [
    ['Racers'], ['Species'],
    ['Fur', color('main', 'Main fur color'), color('second', 'Second color', 'face'), color('mark', 'Marking color'), opt('face', 'Face markings', 'face'), opt('coat', 'Pattern'), opt('belly', 'Belly'), opt('paws', 'Paws'), opt('earTip', 'Ear tips', 'face')],
    ['Head', opt('ears', 'Ears', 'face'), opt('earSize', 'Ear size', 'face'), color('inner', 'Inner ear color', 'face'), opt('hairStyle', 'Hair', 'face'), color('hair', 'Hair color', 'face'), color('hair2', 'Hair tip color', 'face'), opt('horns', 'Horns', 'face'), color('horn', 'Horn color', 'face'), opt('cheeks', 'Cheeks', 'face'), opt('headSize', 'Head size')],
    ['Face', opt('eyes', 'Eyes', 'face'), color('eyeL', 'Eye color', 'face'), color('eyeR', 'Right eye, if different', 'face'), opt('pupil', 'Pupils', 'face'), color('white', 'Whites of the eyes', 'face'), opt('muzzle', 'Muzzle', 'side'), color('nose', 'Nose or beak color', 'face'), opt('mouth', 'Mouth', 'face'), opt('brows', 'Eyebrows', 'face'), opt('lashes', 'Eyelashes', 'face'), opt('extra', 'Extra detail', 'face')],
    ['Body', opt('build', 'Build'), opt('tail', 'Tail', 'back'), opt('tailSize', 'Tail size', 'back'), opt('tailPat', 'Tail pattern', 'back'), color('tailC', 'Tail pattern color', 'back'), opt('wings', 'Wings', 'back'), color('wing', 'Wing color', 'back'), opt('fluff', 'Chest fur')],
    ['Clothes', opt('top', 'Top'), color('topC', 'Top color'), color('topC2', 'Top second color'), opt('pants', 'Pants'), color('pantsC', 'Pants color'), opt('hat', 'Hat', 'face'), color('hatC', 'Hat color', 'face'), opt('glasses', 'Glasses', 'face'), color('glassC', 'Glasses color', 'face'), opt('neck', 'Around the neck', 'face'), color('neckC', 'Neck item color', 'face'), opt('rings', 'Earrings', 'face')],
    ['Kart', color('kart', 'Kart color', 'kart'), color('trim', 'Bumper color', 'kart')]
  ];

  /* ---------- Saved characters ---------- */
  let list = [], cur = 0, saved = true;
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(d?.list)) { list = d.list.slice(0, 60).map(F.clean); cur = Math.min(Math.max(0, d.cur | 0), Math.max(0, list.length - 1)); } } catch { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ list, cur })); saved = true; } catch { saved = false; } };
  const fresh = () => F.fromSpecies('fox');
  let s = list[cur] || fresh(), undo = [];
  const title = q => q.name || 'My ' + F.O.species.find(o => o[0] === q.species)[1].toLowerCase();

  /* ---------- Preview ---------- */
  let R, scene, holder, cam, toon, line, sun, pose = 'stand', look = 'body', yaw = -.5, turn = 0, eyeY = .5, dist = 8, canvas, moving = [];
  const VIEW = { body: [-.45, .52, 8.1], face: [-.38, 1.22, 4.9], side: [-1.05, 1.2, 4.9], back: [2.55, .55, 8.1], kart: [-.6, .95, 12.5] };
  function setup() {
    if (R) return; canvas = el('canvas'); R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); R.setClearColor(0, 0);
    const ramp = new T.DataTexture(new Uint8Array([125, 125, 125, 195, 195, 195, 255, 255, 255]), 3, 1, T.RGBFormat); ramp.needsUpdate = true;
    toon = new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: T.DoubleSide }); line = new T.MeshBasicMaterial({ color: '#160a24', side: T.BackSide });
    line.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position+normalize(normal)*.015;'); };
    scene = new T.Scene(); holder = new T.Group(); sun = new T.DirectionalLight('#fff', .62); sun.position.set(-2, 4, 5); scene.add(sun, new T.HemisphereLight('#fff', '#99a', .5), holder); cam = new T.PerspectiveCamera(24, 1, .1, 60);
  }
  const drop = () => { for (const c of holder.children.slice()) { holder.remove(c); c.traverse(o => { if (o.isMesh && o.userData.own) o.geometry.dispose(); }); } moving = []; };
  function model(q, how) {
    drop(); if (how === 'kart') {
      const k = kartOf(q), meshes = []; k.traverse(o => { if (o.isMesh) meshes.push(o); }); for (const m of meshes) { m.material = toon; const o = new T.Mesh(m.geometry, line); m.add(o); } k.position.y = -.4; holder.add(k); return;
    }
    const g = F.build(q), body = F.assemble(g, F.STAND); g.body.dispose(); for (const k in g.limbs) g.limbs[k].dispose();
    for (const [geo, y, z, n] of [[body, 0, 0], [g.head, .67, 0, 'head'], [g.tail, .06, .22, 'tail']]) { const p = new T.Group(), m = new T.Mesh(geo, toon), o = new T.Mesh(geo, line); m.userData.own = 1; p.add(m, o); p.position.set(0, y, z); holder.add(p); if (n) moving.push([n, p]); }
  }
  // The character faces -z, so the camera stands there and the character turns
  function shoot(w, h, a, y, d) { cam.aspect = w / h; const f = Math.max(1, .8 / cam.aspect); cam.position.set(0, y + d * .06, -d * f); cam.lookAt(0, y, 0); cam.updateProjectionMatrix(); sun.position.set(2.2, 4, -5); holder.rotation.y = a; R.render(scene, cam); }
  const faces = new Map();
  function portrait(q, size = 192) {
    const id = JSON.stringify(q); if (faces.has(id)) return faces.get(id); setup(); model(q, 'stand'); R.setPixelRatio(1); R.setSize(size, size, false); shoot(size, size, -.4, 1.25, 4.9);
    const u = canvas.toDataURL('image/png'); faces.set(id, u); if (faces.size > 80) faces.delete(faces.keys().next().value); sized = ''; dirty = true; return u;
  }
  let raf = 0, dirty = true, sized = '', kick = 0;
  function frame(t) {
    raf = requestAnimationFrame(frame); pad(t); if (dirty) { model(s, pose); dirty = false; }
    const w = stage.clientWidth, h = stage.clientHeight, id = w + 'x' + h; if (!w || !h) return; if (id !== sized) { R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); sized = id; }
    const v = VIEW[pose === 'kart' && look === 'body' ? 'kart' : look], e = calm ? 1 : .12, high = s.ears === 'long' ? .6 : (s.ears === 'big' || s.ears === 'tall' ? .2 : 0) + ({ xl: .4, l: .2 }[s.earSize] || 0), tall = Math.max(high, { antler: .7, tall: .6, demon: .35, back: .25, uni: .5 }[s.horns] || 0, s.hat === 'witch' || s.hat === 'party' ? .4 : 0);
    let da = v[0] + turn - yaw; yaw += da * e; eyeY += (v[1] + tall * .32 + (pose === 'kart' && look !== 'body' ? .35 : 0) - eyeY) * e; dist += (v[2] + tall * 1.7 - dist) * e; kick *= .9;
    const k = calm ? 0 : t / 1000; for (const [n, p] of moving) n === 'head' ? p.rotation.set(Math.sin(k * 1.7) * .02, Math.sin(k * .8) * .07, Math.sin(k * 1.1) * .025) : p.rotation.set(0, 0, Math.sin(k * 3.1) * .12);
    holder.scale.set(1 - kick * .05, 1 + kick * .06, 1 - kick * .05); shoot(w, h, yaw + (calm ? 0 : Math.sin(k * .6) * .1), eyeY, dist);
  }

  /* ---------- Screen ---------- */
  document.head.append(Object.assign(el('style'), { textContent: `
.fs{position:fixed;inset:0;z-index:5;display:grid;grid-template:minmax(0,1fr)/minmax(0,41%) minmax(0,1fr);background:#14081f;color:#fff;font:700 26px/1.25 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;touch-action:auto}
.fs[hidden],.fs [hidden]{display:none}
.fs button,.fs input{font:inherit;color:#fff;background:#3a2456;border:3px solid #b79be0;border-radius:12px;min-height:64px;padding:8px 20px;text-shadow:none}
.fs button{cursor:pointer}
.fs .on{background:#fff;color:#14081f;border-color:#fff}
.fs :is(button,input,.fr,label):is(:focus,:focus-within){outline:6px solid #ffe11a;outline-offset:2px}
.fs .main{background:#ffe11a;color:#14081f;border-color:#ffe11a}.fs .main:focus{outline-color:#fff}
.fs .stage{position:relative;min-height:0;background:linear-gradient(#bcd6f5,#8fb2e0);display:flex;flex-direction:column}
.fs .view{flex:1;min-height:0;position:relative;cursor:grab;touch-action:none}.fs .view canvas{position:absolute;inset:0;width:100%;height:100%}
.fs .who{background:#14081f;padding:10px 18px 14px;display:grid;gap:10px}
.fs .who b{font-size:clamp(30px,3.4vw,46px);line-height:1.1;overflow-wrap:anywhere}
.fs .bar{display:flex;flex-wrap:wrap;gap:10px}
.fs .side{display:flex;flex-direction:column;min-height:0}
.fs .tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:12px 16px}
.fs .tabs button{padding:6px 4px;min-height:58px}
.fs .page{flex:1;min-height:0;overflow:auto;padding:8px 16px 16px;display:grid;gap:12px;align-content:start}
.fs .page p{margin:0}
.fs .end{padding:12px 16px;border-top:3px solid #b79be0}
.fs .end button{flex:1 1 auto}
.fs .fr{display:grid;grid-template-columns:76px minmax(0,1fr) 76px;align-items:stretch;background:#26143c;border:3px solid #7a5fa6;border-radius:14px;outline:0;scroll-margin:70px}
.fs .fr:focus{background:#ffe11a;color:#14081f;border-color:#ffe11a;outline-color:#fff}
.fs .fr button{border:0;font-size:38px;min-height:88px;padding:0;border-radius:10px}
.fs .fr button.val{background:none;color:inherit;font-size:30px;line-height:1.15;display:flex;gap:16px;align-items:center;text-align:left;padding:6px 10px}
.fs .fr small{display:block;font-size:22px;font-weight:600;opacity:.95}
.fs .chip{flex:none;width:62px;height:62px;border-radius:10px;border:4px solid #fff;box-shadow:0 0 0 3px #14081f}
.fs .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.fs .grid button{display:flex;align-items:center;gap:14px;text-align:left;min-height:84px;padding:8px 14px;scroll-margin:120px}
.fs .grid img{width:96px;height:96px;flex:none;border-radius:10px;background:#a9c6ec}
.fs .grid.big{grid-template-columns:repeat(auto-fill,minmax(270px,1fr))}
.fs label{display:grid;gap:6px;border-radius:12px}.fs input{width:100%;background:#fff;color:#14081f;user-select:text;-webkit-user-select:text}
.fs input[type=color]{padding:6px;height:70px}
.fs .pic{position:static;display:block;width:100%;height:auto;border-radius:12px;border:3px solid #fff;cursor:crosshair}
.fs h3{margin:6px 0 0;font-size:30px}
.fs .say{color:#ffe11a;min-height:1.25em}
@media(max-width:900px){.fs{font-size:22px;grid-template-columns:minmax(0,1fr);grid-template-rows:38% minmax(0,1fr)}.fs .stage{flex-direction:row}.fs .who{width:44%;align-content:center;padding:10px}.fs .who button{min-height:48px;padding:4px 12px}.fs .tabs button{min-height:50px;font-size:19px}.fs .fr{grid-template-columns:62px minmax(0,1fr) 62px}.fs .fr button.val{font-size:25px}.fs .fr small{font-size:19px}.fs .end button{min-height:54px;padding:6px 8px;font-size:19px}.fs .end{gap:8px;padding:10px}.fs .grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}.fs .grid.big{grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}}
@media(max-width:1300px) and (min-width:901px){.fs{font-size:23px}.fs .who button,.fs .end button{padding:6px 14px;min-height:56px}}` }));
  const root = el('section', 'fs'), stage = el('div', 'view'), who = el('b'), side = el('div', 'side'), tabs = el('div', 'tabs'), page = el('div', 'page'), say = el('p', 'say'), end = el('div', 'end bar');
  root.hidden = true; root.setAttribute('aria-label', 'Fursona creator'); say.setAttribute('role', 'status'); tabs.setAttribute('role', 'group'); stage.setAttribute('role', 'img');
  const left = el('div', 'stage'), info = el('div', 'who'), views = el('div', 'bar'), bPose = button('', '', () => { pose = pose === 'kart' ? 'stand' : 'kart'; look = 'body'; turn = 0; dirty = true; names(); }), bTurn = button('Turn', '', () => { turn += Math.PI / 4; });
  const bUndo = button('Undo', '', () => { if (!undo.length) return; const q = undo.pop(); s = F.clean(JSON.parse(q)); store(); tell('Undone'); draw(1); });
  views.append(bTurn, bPose); info.append(who, views); left.append(stage, info);
  PAGES.forEach(([n], i) => tabs.append(button(n, '', () => go(i))));
  end.append(button('Race!', 'main', () => finish(onRace)), button('Surprise me', '', surprise), bUndo, button('Done', '', () => finish(onClose)));
  side.append(tabs, page, end); root.append(left, side); document.body.append(root);
  const tell = t => { say.textContent = t; };
  function names() { who.textContent = title(s); bPose.textContent = pose === 'kart' ? 'Show standing' : 'Show in kart'; stage.setAttribute('aria-label', 'Preview of ' + title(s)); bUndo.disabled = !undo.length; bUndo.style.opacity = undo.length ? 1 : .55; }

  /* ---------- Changing things ---------- */
  function store() { if (!list.length) { list = [s]; cur = 0; } list[cur] = s; save(); if (!saved) tell('This browser is not saving. Copy the code on the Racers page to keep this character.'); dirty = true; kick = calm ? 0 : 1; names(); }
  function change(f) { undo.push(JSON.stringify(s)); if (undo.length > 60) undo.shift(); s = { ...s }; f(s); store(); }
  const setColor = (k, c) => change(q => { q[k] = c; if (k === 'eyeL') q.eyeR = c; if (k === 'hair') q.hair2 = c; });
  const near = c => { const n = parseInt(c.slice(1), 16), v = [n >> 16, n >> 8 & 255, n & 255]; let b, m = 1e9; for (const [name, h] of F.NAMED) { const q = parseInt(h.slice(1), 16), d = 2 * (v[0] - (q >> 16)) ** 2 + 4 * (v[1] - (q >> 8 & 255)) ** 2 + 3 * (v[2] - (q & 255)) ** 2; if (d < m) { m = d; b = name; } } return m < 1 ? b : 'Close to ' + b.toLowerCase(); };
  const wrap = (i, n) => (i % n + n) % n, pick = a => a[Math.random() * a.length | 0];
  function step(r, d) {
    if (r.color) { const L = F.NAMED, i = L.findIndex(q => q[1] === s[r.k]); setColor(r.k, L[wrap(i < 0 ? (d > 0 ? 0 : -1) : i + d, L.length)][1]); }
    else { const L = F.O[r.k], i = L.findIndex(q => q[0] === s[r.k]); change(q => { q[r.k] = L[wrap(i + d, L.length)][0]; }); }
    look = r.v === 'kart' ? 'body' : r.v; turn = 0; if (r.v === 'kart' && pose !== 'kart') { pose = 'kart'; names(); } else if (r.v !== 'kart' && pose === 'kart') { pose = 'stand'; names(); }
  }
  function surprise() {
    change(q => {
      Object.assign(q, F.fromSpecies(pick(F.O.species)[0], q)); const any = k => { q[k] = pick(F.O[k])[0]; }, c = () => pick(F.NAMED)[1];
      if (Math.random() < .35) { q.main = c(); q.second = c(); q.mark = c(); q.tailC = q.mark; } any('eyes'); q.eyeL = q.eyeR = c(); if (Math.random() < .5) { any('hairStyle'); q.hair = c(); q.hair2 = Math.random() < .5 ? c() : q.hair; }
      any('top'); any('pants'); any('mouth'); q.topC = c(); q.topC2 = c(); q.pantsC = c(); q.kart = c(); for (const k of ['hat', 'glasses', 'neck']) { q[k] = 'none'; if (Math.random() < .4) any(k); } q.hatC = c(); q.neckC = c(); any('build');
    }); look = 'body'; turn = 0; tell('Here is a ' + F.O.species.find(o => o[0] === s.species)[1].toLowerCase()); draw(1);
  }

  /* ---------- Pages ---------- */
  let at = 1, choosing = null, asking = -1, photo = null;
  function go(i) { at = wrap(i, PAGES.length); choosing = null; asking = -1; tell(''); if (PAGES[at][0] !== 'Kart' && pose === 'kart') { pose = 'stand'; dirty = true; } if (PAGES[at][0] === 'Kart') { pose = 'kart'; dirty = true; } look = ['Head', 'Face'].includes(PAGES[at][0]) ? 'face' : 'body'; turn = 0; draw(); names(); page.scrollTop = 0; (page.querySelector('.fr') || page.querySelector('.grid .on') || page.querySelector('.grid button')).focus({ preventScroll: true }); page.querySelector('.grid .on')?.scrollIntoView({ block: 'nearest' }); }
  function row(r) {
    const e = el('div', 'fr'), v = button('', 'val', () => r.color ? choose(r) : (step(r, 1), show())), text = el('span'), small = el('small', '', r.label), val = el('span'), chip = r.color ? el('span', 'chip') : null;
    const less = button('◀', '', () => { step(r, -1); show(); e.focus({ preventScroll: true }); }), more = button('▶', '', () => { step(r, 1); show(); e.focus({ preventScroll: true }); });
    text.append(small, val); if (chip) v.append(chip); v.append(text); for (const b of [less, v, more]) b.tabIndex = -1; less.setAttribute('aria-label', 'Previous'); more.setAttribute('aria-label', 'Next'); e.append(less, v, more); e.tabIndex = 0; e.setAttribute('role', 'spinbutton'); e.setAttribute('aria-label', r.label);
    const show = () => { let t; if (r.color) { t = near(s[r.k]); chip.style.background = s[r.k]; } else { const L = F.O[r.k], i = L.findIndex(q => q[0] === s[r.k]); t = L[i][1]; small.textContent = r.label + ', ' + (i + 1) + ' of ' + L.length; } val.textContent = t; e.setAttribute('aria-valuetext', t); for (const o of page.querySelectorAll('.fr')) if (o !== e) o.show?.(true); };
    e.show = quiet => { if (r.color) { chip.style.background = s[r.k]; val.textContent = near(s[r.k]); } }; e.act = d => { step(r, d); show(); }; e.open = () => v.click(); show(); return e;
  }
  function choose(r) { choosing = r; draw(); page.scrollTop = 0; (page.querySelector('.grid .on') || page.querySelector('button')).focus(); }
  function unchoose() { const k = choosing?.label; choosing = null; draw(); for (const e of page.querySelectorAll('.fr')) if (e.getAttribute('aria-label') === k) e.focus(); }
  function colorPage(r) {
    page.append(button('◀ Back to ' + PAGES[at][0].toLowerCase(), '', unchoose), el('h3', '', r.label), say);
    const use = c => { setColor(r.k, c); look = r.v === 'kart' ? 'body' : r.v; tell(near(c)); for (const b of page.querySelectorAll('[data-c]')) mark(b); hex.value = c; any.value = c; }, mark = b => { const on = b.dataset.c === s[r.k]; b.classList.toggle('on', on); b.lastChild.textContent = (on ? '✓ ' : '') + b.title; };
    const swatch = (name, c) => { const b = button('', '', () => use(c)), q = el('span', 'chip'); q.style.background = c; b.title = name; b.dataset.c = c; b.append(q, el('span')); mark(b); return b; };
    const grid = el('div', 'grid'); for (const [n, c] of F.NAMED) grid.append(swatch(n, c)); page.append(grid);
    const exact = el('div', 'grid big'), l1 = el('label', '', 'Color code from your ref sheet'), hex = el('input'), l2 = el('label', '', 'Mix any color'), any = el('input'), l3 = el('label', '', 'Take colors from a picture'), file = el('input'); hex.value = any.value = s[r.k]; hex.spellcheck = false; hex.maxLength = 7; any.type = 'color'; file.type = 'file'; file.accept = 'image/*';
    hex.oninput = () => { const m = /^#?([0-9a-f]{6})$/i.exec(hex.value.trim()); if (m) { const c = '#' + m[1].toLowerCase(), at_ = hex.selectionStart; use(c); hex.setSelectionRange?.(at_ + 1, at_ + 1); } }; any.oninput = () => { any.dataset.v = any.value; }; any.onchange = () => use(any.value);
    file.onchange = async () => { const f = file.files[0]; if (!f) return; try { const im = await createImageBitmap(f), k = Math.min(1, 1400 / Math.max(im.width, im.height)); photo = el('canvas', 'pic'); photo.width = Math.max(1, im.width * k); photo.height = Math.max(1, im.height * k); photo.getContext('2d').drawImage(im, 0, 0, photo.width, photo.height); draw(); page.querySelector('.pic')?.scrollIntoView(); tell('Tap the picture to use a color from it'); } catch { tell('That picture could not be opened. Try a PNG or JPEG.'); } };
    l1.append(hex); l2.append(any); l3.append(file); exact.append(l1, l2, l3); page.append(el('h3', '', 'Exact color'), exact);
    if (photo) { photo.onclick = e => { const b = photo.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * photo.width | 0, y = (e.clientY - b.top) / b.height * photo.height | 0, d = photo.getContext('2d').getImageData(Math.max(0, x - 2), Math.max(0, y - 2), 5, 5).data, a = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { n++; for (let j = 0; j < 3; j++) a[j] += d[i + j]; } if (n) use('#' + a.map(v => Math.round(v / n).toString(16).padStart(2, '0')).join('')); }; page.append(el('p', '', 'Tap the picture to use that color. The picture stays on this device.'), photo); }
  }
  function racersPage() {
    const l = el('label', '', 'Name'), name = el('input'); name.maxLength = 16; name.value = s.name; name.placeholder = title({ ...s, name: '' }); name.oninput = () => { s = { ...s, name: name.value }; if (!list.length) list = [s]; list[cur] = s; save(); names(); }; l.append(name); page.append(l, say);
    page.append(el('h3', '', 'Who is racing?')); const g = el('div', 'grid big'); list.forEach((q, i) => { const b = button('', i === cur ? 'on' : '', () => { cur = i; s = list[i]; undo = []; asking = -1; save(); dirty = true; names(); tell(title(s) + ' is racing'); draw(1); }), im = el('img'); im.alt = ''; im.src = portrait(q); b.append(im, el('span', '', (i === cur ? '✓ ' : '') + title(q))); g.append(b); });
    g.append(button('+ New racer', '', () => { if (list.length >= 60) { tell('60 racers is the limit. Delete one first.'); return; } if (!list.length) list = [s]; list.push(s = fresh()); cur = list.length - 1; undo = []; save(); dirty = true; go(1); }), button('Copy this racer', '', () => { if (list.length >= 60) return; if (!list.length) list = [s]; list.push(s = { ...s, name: (s.name || title(s)).slice(0, 14) + ' 2' }); cur = list.length - 1; undo = []; save(); names(); tell('Copied'); draw(1); })); page.append(g);
    const code = el('input'), l2 = el('label', '', 'Paste a character code to add that racer'); code.spellcheck = false; code.oninput = () => { const q = F.decode(code.value); if (q) { if (list.length >= 60) return; if (!list.length && undo.length) list = [s]; list.push(s = q); cur = list.length - 1; undo = []; save(); dirty = true; names(); draw(); tell(title(s) + ' was added'); } else if (code.value.length > 20) tell('That code is not complete. Copy the whole thing and try again.'); }; l2.append(code);
    page.append(el('h3', '', 'Share'), button('Copy code for ' + title(s), '', async () => { const c = F.encode(s); try { await navigator.clipboard.writeText(c); tell('Code copied. Paste it here on any other computer.'); } catch { code.value = c; code.focus(); code.select(); tell('Press Copy on your keyboard to copy this code.'); } }), l2);
    if (list.length) page.append(button(asking === cur ? 'Press again to delete ' + title(s) : 'Delete ' + title(s), '', () => { if (asking !== cur) { asking = cur; draw(1); return; } const n = title(s); list.splice(cur, 1); cur = Math.max(0, cur - 1); s = list[cur] || fresh(); undo = []; asking = -1; save(); dirty = true; names(); tell(n + ' was deleted'); draw(1); }));
  }
  function draw(keep) {
    const f = document.activeElement, idx = keep && page.contains(f) ? things(page).indexOf(f) : -1, top = page.scrollTop; page.textContent = ''; [...tabs.children].forEach((b, i) => { b.classList.toggle('on', i === at); b.setAttribute('aria-pressed', i === at); });
    const [n, ...rows] = PAGES[at];
    if (choosing) colorPage(choosing); else if (n === 'Racers') racersPage();
    else if (n === 'Species') { page.append(el('p', '', 'Start from the closest animal, then change anything.'), say); const g = el('div', 'grid'); for (const [k, name] of F.O.species) g.append(button((s.species === k ? '✓ ' : '') + name, s.species === k ? 'on' : '', () => { change(q => Object.assign(q, F.fromSpecies(k, q))); look = 'body'; turn = 0; tell(''); draw(1); })); page.append(g); }
    else { page.append(...rows.map(row)); if (say.textContent) page.prepend(say); }
    if (keep) { page.scrollTop = top; things(page)[idx]?.focus({ preventScroll: true }); }
  }

  /* ---------- Keyboard and gamepad ---------- */
  const things = e => [...e.querySelectorAll('button,input,.fr')].filter(q => q.tabIndex >= 0 && !q.disabled && q.offsetParent);
  function move(dx, dy) {
    const f = document.activeElement, all = things(root); if (!all.includes(f)) { all[0]?.focus(); return; } if (dx && f.act) { f.act(dx); return; }
    const a = f.getBoundingClientRect(), x = (a.left + a.right) / 2, y = (a.top + a.bottom) / 2; let best, m = 1e9;
    for (const q of all) if (q !== f) { const b = q.getBoundingClientRect(), gx = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : Math.max(0, b.left - x, x - b.right), gy = dy ? (dy > 0 ? b.top - a.bottom : a.top - b.bottom) : Math.max(0, b.top - y, y - b.bottom); if ((dx ? gx : gy) < -4) continue; if (dx && gy > 0 || dy && page.contains(f) !== page.contains(q) && page.contains(f) && things(page).some(o => (o.getBoundingClientRect().top - a.bottom) * dy > -4 && dy > 0 || dy < 0 && a.top - o.getBoundingClientRect().bottom > -4)) continue; const d = dx ? gx : gy * 3 + gx + Math.abs((b.left + b.right) / 2 - x) * .2; if (d < m) { m = d; best = q; } }
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest' }); }
  }
  const back = () => choosing ? unchoose() : finish(onClose), press = () => { const f = document.activeElement; f?.open ? f.open() : f?.click?.(); };
  function keys(e) {
    if (root.hidden) return; e.stopImmediatePropagation(); if (e.type !== 'keydown') return; const typing = e.target.tagName === 'INPUT', d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ' && !typing) { e.preventDefault(); bUndo.click(); return; } if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape') { e.preventDefault(); back(); } else if (d && !(typing && d[0])) { e.preventDefault(); move(...d); } else if (typing) return;
    else if (e.code === 'KeyQ' || e.code === 'KeyE') go(at + (e.code === 'KeyE' ? 1 : -1)); else if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement?.open) { e.preventDefault(); if (!e.repeat) press(); }
  }
  addEventListener('keydown', keys, true); addEventListener('keyup', keys, true);
  let held = {}, owner = null; // owner: the one gamepad in charge, or any
  function pad(t) {
    const g = [...(navigator.getGamepads?.() || [])].find(q => q?.connected && (owner === null || q.index === owner)); if (!g) return; const x = g.axes[0] || 0, y = g.axes[1] || 0, B = i => !!g.buttons[i]?.pressed;
    const now = { l: B(14) || x < -.6, r: B(15) || x > .6, u: B(12) || y < -.6, d: B(13) || y > .6, a: B(0), b: B(1), y: B(3), lb: B(4), rb: B(5), st: B(9) };
    for (const k in now) { if (!now[k]) { held[k] = 0; continue; } const first = held[k] === 0; if (held[k] === undefined) { held[k] = Infinity; continue; } if (!first && !('lrud'.includes(k) && t > held[k])) continue; held[k] = t + (first ? 420 : 130);
      if (k === 'l') move(-1, 0); if (k === 'r') move(1, 0); if (k === 'u') move(0, -1); if (k === 'd') move(0, 1); if (k === 'a') press(); if (k === 'b') { back(); return; } if (k === 'y') surprise(); if (k === 'lb') go(at - 1); if (k === 'rb') go(at + 1); if (k === 'st') { finish(onRace); return; } }
  }
  let drag = null; stage.onpointerdown = e => { drag = e.clientX; stage.setPointerCapture(e.pointerId); }; stage.onpointermove = e => { if (drag !== null) { const d = (drag - e.clientX) * -.012; turn += d; yaw += d; drag = e.clientX; } }; stage.onpointerup = stage.onpointercancel = () => { drag = null; };

  let behind = [];
  function open(pad = null) { if (!root.hidden) return; owner = pad; setup(); stage.append(canvas); behind = [...document.querySelectorAll('.screen')].filter(q => !q.inert); for (const q of behind) q.inert = true; root.hidden = false; undo = []; pose = 'stand'; held = {}; sized = ''; dirty = true; go(list.length ? 0 : 1); names(); raf = requestAnimationFrame(frame); }
  function finish(f) { if (root.hidden) return; if (!list.length && undo.length) store(); cancelAnimationFrame(raf); root.hidden = true; for (const q of behind) q.inert = false; drop(); f(list.length ? s : null); }
  return { open, portrait, title, get isOpen() { return !root.hidden; }, get current() { return list.length ? s : null; }, get list() { return list; } };
};
