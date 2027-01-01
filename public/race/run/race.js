// The new race: karts, traffic, the clock, what pays, what costs, and when a crash starts and ends.
// No page, no Three.js and no Math.random here. The same inputs always give the same race, on any computer and at any frame rate.
// The screen only reads from it. `events` tells the screen what just happened.
(function (root) {
'use strict';
const node = typeof module !== 'undefined', Road = node ? require('./road.js') : root.RunRoad, Crash = node ? require('./crash.js') : root.CrashSim;
const Drivers=node?require('./traffic-driver.js'):root.TrafficDriver;
const HZ = 120, STEP = 1 / HZ, { clamp, lerp } = Road;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const { rngOf } = Road;

/* ---------- Settings: everything worth tuning is here ---------- */
// Relative speed normal to the panel, in metres per second.
const debrisLimit=part=>part<0?12:part===1?15:20;
const SET = {
  count: 3,                 // countdown
  // Fractions of a full tank. Only the start and gates in road.js grant seconds.
  boostPay: { takedown: .28, pair: .245, oncoming: .16, slide: .11, slingshot: .12, near: .1, swipe: .09, recovery: .08 },
  passWindow: 3,             // time to straighten out after lining up a pass
  maxBoostAward: .4, fade: .72, fadeBack: { short: 12, full: 7 },   // each repeat of a trick pays this much of the last, and one repeat is forgotten after this many seconds
  near: 2.3, nearOn: 3.2,        // how close counts as a close one, and the same for oncoming traffic
  chainHold: 6, chainStep: 1.5,
  // Speed into something, in m/s, that wrecks you: with no armour and with full armour
  wreck: { front: [24, 84], side: [9, 38], wall: [8, 21] }, guard: .6, guardBack: .5,
  shunt: 1.15, shuntCost: 1,  // up to this many times too hard is a shunt: it hurts, but you keep driving
  hold: .4, aimLock: .3, tries: 4, least: 2, most: 15, tell: .3,
  tumble: { min: 2.05, max: 2.6 },
  // Standalone Crash viewer. How long the driver flies, in simulated seconds: more damage, longer flight. from: the damage that buys the shortest one. each: the damage that buys another second
  flight: { least: 1, most: 4, from: 600, each: 420, grace: .9 }, lead: .3,
  // Contact to control, in race seconds. The aim window and price are included.
  recovery: { min: 2.05, max: 2.9, tailRate: 4.35 },
  // Computer opponents in the viewer use the original timing.
  botPace: { up: .62, on: .88, slow: 5, tell: .6 },
  backPace: .75, safe: 1.5,
  wobble: 1.1, save: .35, scrape: .5
};
const KART = { w: 1.4, l: 2.9 }, TRUCK = { w: 2.5, l: 8, h: 3.1 }, VAN = { w: 2, l: 4.6, h: 2.2 };
// Every kind of driver: its size, and how it moves. Seconds, metres and turns a second
// hold: stays in its lane this long. signal: warns this long before it moves over. change: takes this long to do it. sway and surge: how far it drifts across and along the road
const RIDES = {
  truck: TRUCK, van: VAN,
  cone: { w: 2.2, l: 5, h: 2.7 },                                            // ice cream van: never moves over
  taxi: { w: 2, l: 4.5, h: 1.8, surge: 7, rate: .13 },                       // in a hurry, then braking, and leans on the horn
  weaver: { w: 1.9, l: 4.2, h: 1.3, hold: 3.6, signal: 1.8, change: 1.2 },   // always sure the other lane is faster
  bus: { w: 2.6, l: 10.5, h: 4.3, hold: 8, signal: 2.8, change: 2.6 },       // slow to do anything
  wagon: { w: 3, l: 6.5, h: 3.2, sway: .9, rate: .15 },                      // hay wagon: rocks from side to side
  duck: { w: 3.4, l: 4.6, h: 4.2, sway: 2.2, rate: .08 },                    // one in every race
  rig: { w: 2.4, l: 8.5, h: 3.4, speed: 26 }                                 // oncoming, only ever in a marked lane
};
const WALL = .7;            // the wall stands this far past the furthest a kart's middle can go

/* ---------- The kart, in road coordinates: s along, x across, h heading ---------- */
const C = { VMAX: 82, G: 20, bendGrip: .35, bendDrift: .78, bankG: 20, turn: .13, load: .045, push: 3, hold: 3, holdFree: 2.3, heavy: .24, dBase: .10, dSteer: .16, gradeA: 13, loadMin: .35, loadMax: 1.25, trail: .18, catch: 9, room: 3, wall: 1.2 };
// The median is a tapered rumble kerb, not a head-on crash. Scrub speed
// when steering into it, and let a kart that straightens up carry its pace.
function besideIsland(P, half) {
  if (!half) return;
  const d = P.x - Road.DIVIDER, side = d < 0 ? -1 : 1;
  const edge = half + Math.min(half, KART.w / 2);
  if (Math.abs(d) >= edge) return;
  P.x = Road.DIVIDER + side * edge;
  if (P.h * side < 0) {
    P.v *= 1 - Math.abs(P.h) * .45;
    P.h = 0;
  }
  if (P.kick * side < 0) P.kick = 0;
}
function drive(P, I, a, dt) {
  const v = P.v, cb = Math.cos(a.bank), sb = Math.sin(a.bank), low = smooth(v / 14);
  P.st += clamp(I.st - P.st, -dt * (I.st ? 5.5 : 8), dt * (I.st ? 5.5 : 8));
  const N = C.G * cb / Math.sqrt(1 + a.g * a.g) + v * v * a.kv + v * v * a.k * sb;
  P.load += (clamp(N / C.G, C.loadMin, C.loadMax) - P.load) * Math.min(1, dt * 12);
  let A = v < C.VMAX + (I.boost ? 17 : 0) ? (I.boost ? 38 : 26) * (1 - (v / (C.VMAX + (I.boost ? 17 : 0))) ** 2.2) + .8 : -6;
  if (I.brake) A = -40;
  A -= a.g * C.gradeA;
  P.xfer += ((I.brake ? 1 : 0) - P.xfer) * Math.min(1, dt * 7);
  if (I.tap && v > 30 && Math.abs(P.st) > .15 && !P.drift) { P.drift = Math.sign(P.st); P.b = Math.max(P.b, .2); P.bt = .3; P.idle = 0; }
  P.bt -= dt;
  let turn, push = C.push, hold = C.hold, B;
  if (P.drift) {
    const i = P.st * P.drift; turn = P.drift * (C.dBase + C.dSteer * i); P.b += (clamp(.43 + .33 * i, .05, .78) - P.b) * Math.min(1, dt * (i < 0 ? 3.2 : 5)); A -= .8 + P.b * 3.2;
    P.idle = Math.abs(P.st) < .1 ? P.idle + dt : 0; B = C.bendDrift;
    if (P.b < .13 && P.bt <= 0 || P.idle > .42 || v < 26) P.drift = 0;
  } else {
    // How hard the bend throws you out depends on what the tyres must do, so a leaning road holds you
    const need = Math.abs(a.k) * v * C.bendGrip * cb - C.bankG * sb * Math.sign(a.k) / Math.max(v, 12), load = smooth((Math.abs(need) / C.bendGrip / 3 - .07) / .07);
    turn = P.st * (C.turn - C.load * load); push = 3 + 1.5 * (1 - load); hold = lerp(C.holdFree, 3, Math.min(1, Math.abs(P.st) * 1.4)); P.b = Math.max(0, P.b - dt * 2.2); if (Math.abs(P.st) > .9) A -= 2 + load * 13; B = C.bendGrip;
  }
  turn *= (P.drift ? 1 : 1 - C.heavy * smooth((v - 50) / 35)) * P.load * (1 + C.trail * P.xfer);
  P.v = clamp(v + A * dt, 0, 100);
  const ds = P.v * Math.cos(P.h) / Math.max(.5, 1 - a.k * P.x) * dt;
  P.h += (turn * low * push - P.h * hold) * dt - a.k * ds * B * cb * P.load + C.bankG * sb * smooth(v / 25) / Math.max(P.v, 12) * dt;
  // The edge catches you, unless you are sliding out into it
  { const sd = Math.sign(P.x), room = a.hw - Math.abs(P.x); if (room < C.room) { const most = (room + .2) * 2.4 / Math.max(P.v, 12), over = P.h * sd - most, out = P.drift && P.st * sd > .3 ? .12 : P.drift ? .5 : 1; if (over > 0) P.h -= sd * over * Math.min(1, dt * C.catch * out); } }
  P.h = clamp(P.h, -.55, .55); P.x += P.v * Math.sin(P.h) * dt + P.kick * dt; P.kick *= 1 - Math.min(1, dt * 5); P.s += ds; P.turned = P.drift ? Math.abs(a.k) * ds : 0;
  besideIsland(P, a.island);
  const lim = a.hw + C.wall; P.wallV = 0;
  if (Math.abs(P.x) > lim) { const sd = Math.sign(P.x); P.wallV = Math.max(0, P.v * Math.sin(P.h * sd) + P.kick * sd); P.x = sd * lim; P.h = -sd * Math.min(Math.abs(P.h) * .5 + .012, .12); P.kick = 0; }
}
const newKart = (s, x) => ({ s, x, v: 0, h: 0, st: 0, b: 0, drift: 0, bt: 0, idle: 0, load: 1, xfer: 0, kick: 0, wallV: 0, turned: 0 });

/* ---------- Traffic: where each vehicle is depends on the time and nothing else, so no racer can change another's road ---------- */
// Oncoming lanes: the left edge of a few long stretches of the full course. x is the middle of the lane, right is the furthest right an oncoming vehicle or its shadow comes
function zones(p) {
  if (p.course === 'short') return []; const M = p.mark, last = p.stages[4].s;
  return [[M.rollers.s + 30, M.rollers.s + 800, 190], [last - 900, last - 60, 170], [M.bridge.s + 40, M.bridge.s + 1240, 150], [p.finish - 560, p.finish - 40, 130]].map(([a, b, gap]) => {
    let hw = 99; for (let i = a / Road.DS | 0; i <= b / Road.DS; i++) hw = Math.min(hw, p.hw[i]); const x = -(hw - 1.9); return { a, b, gap, x, right: x + 2 }; });
}
// Pause lane changes at the last completed manoeuvre before a fork.
// Resume with a full hold and turn signal. Compute this schedule only once.
function planLanes(p, c) {
  const m = RIDES[c.kind], period = m.hold + m.signal + m.change;
  let origin = -c.ph * period;
  c.holds = [];
  for (const fork of p.A.forks) {
    const enter = (fork.a - 100 - c.s0) / c.v0;
    const exit = (fork.b + 100 - c.s0) / c.v0;
    if (exit <= 0) continue;
    const lane = Math.floor((enter - origin) / period);
    c.holds.push({ start:origin + lane * period, exit, lane });
    origin = exit - lane * period;
  }
}
// Moves one vehicle to where it is at time T, including its turn signal.
function ride(p, c, T) {
  T = Math.max(0, T); const m = RIDES[c.kind];
  if (c.kind === 'rig') { const z = p.zones[c.zone], L = z.b - z.a, u = c.v0 * T + c.off; c.lap = Math.floor(u / L); c.s = z.b - (u - c.lap * L); return c; }
  let s = c.s0 + c.v0 * T, x = c.x0, to = x; c.v = c.v0; const a = 6.2832 * (m.rate || 0) * T + c.ph;
  if (m.surge) { s += m.surge * Math.sin(a); c.v += m.surge * 6.2832 * m.rate * Math.cos(a); }
  if (m.sway) { x += m.sway * Math.sin(a); to = x; }
  let moving = 0; if (m.change) {
    const P = m.hold + m.signal + m.change;
    let u = T / P + c.ph;
    for (const h of c.holds) {
      if (T < h.start) break;
      u = h.lane + Math.max(0, T - h.exit) / P;
    }
    const n = Math.floor(u), t = (u - n) * P, A = n % 2 ? c.x1 : c.x0, B = n % 2 ? c.x0 : c.x1;
    moving = t > m.hold; to = moving ? B : A; x = lerp(A, B, smooth((t - m.hold - m.signal) / m.change));
  }
  for (const z of p.zones) if (s > z.a - 160 && s < z.b + 80) { // keeps right beside an oncoming lane
    const k = smooth((s - z.a + 160) / 110) * (1 - smooth((s - z.b) / 80)), least = z.right + .9 + c.w / 2 + (c.side > 0 ? c.gap + c.w : 0); x = lerp(x, Math.max(x, least), k); to = lerp(to, Math.max(to, least), k);
  }
  // Keep a vehicle on one branch for the entire split, including lane changers.
  // Both the server and the browser can compute the same line at any instant.
  const index = Math.floor(s / Road.DS), fork = p.forkAt[index];
  if (fork) {
    const half = Road.islandAt(p, s);
    const line = m.change ? x : c.x0, side = line > Road.DIVIDER ? 1 : -1;
    const fade = smooth(Math.min(s - fork.a + 100, fork.b + 100 - s) / 100);
    const inside = Road.DIVIDER + side * (half + c.w / 2 + .45);
    const outside = p.hw[index] - c.w / 2 - .25;
    const target = side * clamp(side * line + half, side * inside, outside);
    x = lerp(x, target, fade);
    to = lerp(to, target, fade);
  }
  c.s = s; c.x = x; c.to = to; c.sig = moving && Math.abs(to - x) > .05 ? Math.sign(to - x) : 0; return c;
}
// `at`: where a brisk driver meets it. Tall white trucks with amber lights only ever come in pairs worth driving between
function traffic(p) {
  p.zones = zones(p); const rnd = rngOf(p.seed * 31 + 9), l = [], when = s => p.t[s / Road.DS | 0] * 1.1 + .6;
  const add = (kind, s0, x0, v0, more) => { const m = RIDES[kind], c = { id: l.length, kind, s0, x0, v0, v: v0, x: x0, w: m.w, l: m.l, h: m.h, ph: 0, sig: 0, ...more }; if (m.change) planLanes(p, c); l.push(c); return c; };
  // Two lanes at least 4 m apart for those who change lane
  const put = (kind, at, x, v, more) => add(kind, at - v * when(at), x, v, { x1: -Math.sign(x) * (1.6 + rnd() * 3.4), ph: rnd() * (RIDES[kind].change ? 2 : 6.2832), ...more });
  const M = p.mark, pair = (at, x, gap, n, v = 14) => { for (const q of [-1, 1]) put('truck', at, x + q * (gap / 2 + TRUCK.w / 2), v, { pair: n, side: q, gap }); };
  if (p.course === 'short') {
    pair(M.straight.s + 330, .5, 4.8, 1); pair(M.bridge.s + 330, -.5, 4.6, 2);
    for (const [at, x, v, kind = 'van'] of [[M.start.s + 420, -5.5, 24, 'taxi'], [M.straight.s + 110, 5.5, 22], [M.bank.s + 290, 5, 20, 'wagon'], [M.gate.s + 40, -5.5, 22], [M.gate.s + 150, 5, 20, 'cone'], [M.spiral.s + 90, -6.5, 18], [M.spiral.s + 560, -6.5, 18], [M.drop.s - 60, 6, 20, 'taxi'], [M.drop.s + 330, -1, 20, 'duck'], [M.wave.s + 170, 4.5, 20], [M.wave.s + 390, -5, 24, 'weaver'], [M.wave.s + 520, 5.5, 22], [M.finish.s - 160, -4, 24, 'cone']]) put(kind, at, x, v);
    return l;
  }
  // The full course: small groups with open road between. They all move at one speed, give or take a surge, so a way through at the start is a way through for the whole race
  // The first of each kind comes in this order, then they are shuffled
  const V = 20, GAP = [220, 200, 185, 175, 165], hold = at => at - V * when(at), first = ['van', 'taxi', 'weaver', 'wagon', 'cone', 'weaver', 'bus'], bag = []; let at = 430, n = 0, side = 1, last = -1e9, pairs = 0, duck = 0;
  const next = () => { if (first.length) return first.shift(); if (!bag.length) { bag.push('van', 'van', 'weaver', 'weaver', 'weaver', 'taxi', 'taxi', 'wagon', 'cone', 'bus'); for (let i = bag.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0;[bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); };
  while (at < p.finish - 120) {
    if (hold(at) < last + 80) { at += 12; continue; }
    let g = 0; while (g < 4 && at >= p.stages[g + 1].s) g++; const i = at / Road.DS | 0, hw = p.hw[i] - p.island[i], x = () => side * (3.4 + rnd() * (hw - 7)); n++; side = rnd() < .72 ? -side : side;
    if (n % 5 === 3) { pair(at, (rnd() - .5) * 3, 4.9 - g * .12, ++pairs, V); last = hold(at) + 14; at += GAP[g] * 1.25; }
    else {
      const d = !duck && at > p.stages[1].s + 1500, c = d ? put('duck', at, 0, V) : put(next(), at, x(), V); duck ||= d;
      if (!d && rnd() < .14 + g * .07) { side = -side; last = put(rnd() < .5 ? 'van' : 'taxi', at, x(), V, { s0: c.s0 + 62 }).s0; } else last = hold(at); at += GAP[g] * (.8 + rnd() * .45); }
  }
  p.zones.forEach((z, i) => { const L = z.b - z.a, k = Math.round(L / z.gap); for (let j = 0; j < k; j++) add('rig', 0, z.x, RIDES.rig.speed, { v: -RIDES.rig.speed, zone: i, off: j * L / k }); });
  return l;
}
// Boards hang from the fence on both sides. Karts pass underneath, flying drivers do not
// In bends they are arrows. On straights some of them are a gong or a drum, because those are funnier to hit
const BOARD = { sign: { hx: 1, hy: .9, hz: .12, y: 3 }, gong: { hx: 1.25, hy: 1.25, hz: .12, y: 3.35 }, drum: { hx: 1.2, hy: 1.2, hz: .5, y: 3.3 } }, EVERY = 22;
function boards(p) { const l = [], A = {}; for (let i = 0; i * EVERY < p.len - 60; i++) { const s = i * EVERY + 8; Road.at(p, s, A); const turn = A.k > .003 ? 1 : A.k < -.003 ? -1 : 0, kind = turn ? 'sign' : ['sign', 'gong', 'sign', 'drum', 'sign'][i % 5]; l.push({ s, side: i % 2 ? 1 : -1, turn, kind, ...BOARD[kind] }); } return l; }

/* ---------- A race ---------- */
function make({ showcase = false, seed = 1, racers = [{ name: 'You' }, { name: 'Bo', bot: 'steady' }], path } = {}) {
  const p = path || Road.make(), cars = (p.cars ||= traffic(p)).map(c => ride(p, { ...c }, 0)), A = {}, signs = p.boards ||= boards(p), START = p.stages[0], n0 = racers.length, R = { p, cars, seed, tick: 0, t: -SET.count, racers: [], events: [], hits: 0, over: false };
  const say = (type, r, o) => { R.events.push({ type, id: r.id, tick: R.tick, ...o }); if (R.events.length > 400) R.events.splice(0, 200); };
  racers.forEach((d, i) => R.racers.push({
    id: i, name: d.name, bot: d.bot || null, body: d.body || 'aim', P: n0 < 3 ? newKart(24, (i - (n0 - 1) / 2) * 5) : newKart(24 + (i / 3 | 0) * 9, (i % 3 - 1) * 5), state: 'run', clock: START.give, stage: 0, boost: 0, steeredAt: -Infinity,
    guard: { front: SET.guard, left: SET.guard, right: SET.guard }, chain: { n: 0, kind: '', t: 0 }, tired: {}, paid: new Set(), touch: new Map(), was: new Map(), safe: 0, loose: 0, wob: null, slide: 0, slideHit: 0, tow: 0, towT: 0, towId: null, crash: null, crashes: 0, zone: 0, horn: 0,
    rnd: rngOf(seed * 97 + i * 7919 + 5), think: { x: 0, t: 0 }, stat: { pairs: 0, near: 0, slides: 0, swipes: 0, downs: 0, saves: 0, damage: 0, boostEarned: 0, lost: 0, top: 0, drove: 0 }, outAt: 0, doneAt: 0
  }));
  const posOf = c => c.s;
  const drivers=R.drivers=Drivers.make(R,Road.at);
  const road=R.road=(node?require('./roadwreck.js'):root.RoadWreck).make(R,(car,o,speed,hard)=>{
    const s=car.s+Math.sign(o.s-car.s)*car.l*.5;
    if(hard && showcase){drivers.eject(car,speed,true);drivers.eject(o,speed,false)}
    say('roadHit',R.racers[o.owner],{car:car.id,target:o.id,s,x:(car.x+o.x)*.5,speed,hard});
  },HZ,SET.hold);
  const moveCar=c=>ride(p,c,R.t);

  /* ----- Pay ----- */
  // near: how close it was, 0 to 1. dv: speed past it. Every reward goes through here
  function pay(r, kind, near, dv, size, key) {
    if (r.safe > 0 || r.state !== 'run' || R.t < 0) return 0;
    // The road steers an unattended kart through some gaps on its own.
    // Slides and recoveries already require the driver's input.
    if (kind !== 'slide' && kind !== 'recovery' && R.t - r.steeredAt > SET.passWindow) return 0;
    if (key) { if (r.paid.has(key)) return 0; r.paid.add(key); }
    const c = r.chain; if (c.kind !== kind) { c.n = Math.min(5, c.n + (c.kind ? 1 : 0)); c.kind = kind; } c.t = SET.chainHold;
    const n = r.tired[kind] || 0; r.tired[kind] = n + 1;
    const risk = clamp((.5 + 1.1 * near * near) * clamp(Math.sqrt(dv / 30), .6, 1.4) * clamp(r.P.v / 60, .6, 1.3), .25, 2.4);
    const award = Math.round(100 * Math.min(SET.maxBoostAward, SET.boostPay[kind] * size * risk * (1 + c.n * .2) * SET.fade ** n)) / 100;
    if (!award) return 0;
    const boost = Math.min(1 - r.boost, award);
    r.boost += boost;
    r.stat.boostEarned += boost;
    say('pay', r, { kind, boost });
    return award; // A qualifying move still counts when the tank is full.
  }
  const cost = (r, s) => { r.clock -= s; r.stat.lost += s; };

  /* ----- Contact: rub, knock, wobble, wreck ----- */
  const line = (r, k, side) => lerp(...SET.wreck[k], r.guard[k === 'front' ? 'front' : side > 0 ? 'right' : 'left']);
  // side: which side of the kart was hit. back: which way it is thrown. Returns how bad it was
  function meet(r, k, dv, side, what) {
    const q = dv / line(r, k, side), P = r.P; if (q < .25) return 'rub';
    const g = k === 'front' ? 'front' : side > 0 ? 'right' : 'left'; r.guard[g] = Math.max(0, r.guard[g] - q * .3); if (r.slide) r.slideHit = 1;
    if (r.safe > 0) return 'rub';
    r.chain.n = r.chain.n >> 1;
    if (q < .65) { say('knock', r, { q, what }); return 'knock'; }
    if (q < 1 || R.t < 0 || q < SET.shunt) {
      if (q >= 1 && R.t >= 0) { r.guard[g] = 0; P.v *= .72; cost(r, SET.shuntCost); r.chain.n = 0; P.b = 0; say('shunt', r, { s: SET.shuntCost, what }); } if (!r.wob) { r.wob = { t: SET.wobble, dir: -side || (P.x > 0 ? -1 : 1), held: 0 }; say('wobble', r, { dir: r.wob.dir, what }); } P.drift = 0; return 'wobble'; }
    return 'wreck';
  }
  // Who sounds a horn at you: from how far, how squarely you must be behind or ahead of them, and how long until the next one
  const HORN = { rig: [60, 3, 2.2], taxi: [26, 2.4, 4], duck: [55, 9, 1.7] };
  function touchCar(r, c, dt) {
    const P = r.P, cs = posOf(c), ds = cs - P.s; if (ds > 60 || ds < -60) { r.was.delete(c.id); return; }
    if(c.hinge || c.roll!==undefined){
      if(r.safe<=0 && P.v>18 && road.overlaps(c,P.x,P.s,KART.w,KART.l))
        wreck(r,{kind:'debris',n:[Math.sign(P.x-c.x)||1,0],closing:Math.min(48,P.v),by:c.owner});
      return;
    }
    const was = r.was.get(c.id); r.was.set(c.id, ds);
    if (HORN[c.kind] && ds > 4 && ds < HORN[c.kind][0] && Math.abs(c.x - P.x) < HORN[c.kind][1] && !(r.horn > R.t)) { r.horn = R.t + HORN[c.kind][2]; say('horn', r, { what: c.kind, side: Math.sign(c.x - P.x) }); } if (Math.abs(ds) > 40) return;
    const dx = c.x - P.x, hl = (c.l + KART.l) / 2, hx = (c.w + KART.w) / 2, dv = P.v - c.v, rig = c.kind === 'rig' && !c.stopped; if (rig && r.safe > 0) return;
    if (Math.abs(ds) < hl && Math.abs(dx) < hx) {
      const sd = Math.sign(dx) || 1, from = was === undefined ? ds : was, beside = Math.abs(from) < hl, deep = hx - Math.abs(dx), new_ = !(r.touch.get(c.id) > R.t); r.touch.set(c.id, R.t + .5);
      if (!beside && from > 0 && deep > .5) { // straight into the back of it
        const k = r.safe > 0 ? 'rub' : rig ? 'wreck' : meet(r, 'front', dv, 0, c.kind); // nothing survives head-on
        if (k === 'wreck') return wreck(r, { kind: 'back', n: [0, -1], closing: clamp(dv, 8, 75), vf: rig ? -6 : c.v, car: c });
        P.s = cs - hl - .02; P.v = c.v + Math.max(0, dv) * .35; P.kick = -sd * 11; P.h *= .3; r.was.set(c.id, hl + .02); say('bang', r, { v: dv, what: c.kind });
      } else {
        const lat = Math.max(0, (P.v * Math.sin(P.h) + P.kick) * sd), k = new_ && lat > .5 ? meet(r, 'side', lat, sd, c.kind) : 'rub';
        if (k === 'wreck') return wreck(r, { kind: 'side', n: [-sd, 0], closing: lat, car: c, ds });
        P.x = c.x - sd * hx; if (P.h * sd > 0) P.h *= -.35; P.kick = -sd * (k === 'rub' ? 1.5 : 5);
        if (new_) { say('rub', r, { v: lat, what: c.kind, side: sd }); if (Math.abs(dv) > 8 && k === 'rub') { if (pay(r, 'swipe', clamp(lat / 6, 0, 1), Math.abs(dv), 1, 'c' + c.id)) r.stat.swipes++; } }
      }
      return;
    }
    // Passing it
    if (was > 0 && ds <= 0 && dv > 8 && !(r.touch.get(c.id) > R.t)) {
      const gap = Math.abs(dx) - hx;
      if (c.pair && !Road.islandAt(p, cs) && dx * c.side > 0 && gap < c.gap) { // between the trucks
        const o = cars.find(q => q.pair === c.pair && q !== c), g2 = Math.abs(o.x - P.x) - hx;
        if (!(r.touch.get(o.id) > R.t) && pay(r, 'pair', clamp(.62 + .3 * (1 - Math.min(gap, g2) / .9), 0, 1), dv, .8, 'p' + c.pair)) r.stat.pairs++;
      } else if (rig) { if (gap < SET.nearOn && pay(r, 'oncoming', 1 - gap / SET.nearOn, dv, 1, 'o' + c.id + ':' + c.lap)) { r.stat.near++; say('whoosh', r, { side: Math.sign(dx), big: 1 }); } }
      else if (gap < SET.near && pay(r, 'near', 1 - gap / SET.near, dv, c.kind === 'truck' ? 1.15 : 1, c.pair ? 'p' + c.pair : 'c' + c.id)) { r.stat.near++; say('whoosh', r, { side: Math.sign(dx) }); }
    }
  }
  function touchRacer(a, b) { // each pair once
    const P = a.P, Q = b.P, ds = Q.s - P.s, dx = Q.x - P.x; const was = a.was.get('r' + b.id); a.was.set('r' + b.id, ds);
    if (a.state !== 'run' || b.state !== 'run' || a.safe > 0 || b.safe > 0) return;
    if (Math.abs(ds) < KART.l && Math.abs(dx) < KART.w) {
      R.hits++;
      const sd = Math.sign(dx) || 1, la = P.v * Math.sin(P.h) + P.kick, lb = Q.v * Math.sin(Q.h) + Q.kick, hit = Math.max(0, (la - lb) * sd), deep = KART.w - Math.abs(dx), key = 'r' + b.id, new_ = !(a.touch.get(key) > R.t); a.touch.set(key, R.t + .4);
      if (Math.abs(was ?? 9) >= KART.l && deep > .5) { const m = (P.v + Q.v) / 2, front = ds > 0 ? P : Q, back = ds > 0 ? Q : P; const x = Math.abs(P.v - Q.v); back.v = m - x * .1 + 0; front.v = m - x * .2; back.v = m + x * .25; front.s = back.s - KART.l - .01; if (new_) { say('rub', a, { v: x, what: 'racer', side: sd }); strike(ds > 0 ? a : b, ds > 0 ? b : a, x); } return; }
      P.x -= sd * deep / 2; Q.x += sd * deep / 2; const swap = hit * .8; P.kick -= sd * swap * .5; Q.kick += sd * (swap + 1.5);
      if (new_) { say('rub', a, { v: hit, what: 'racer', side: sd }); const by = Math.abs(la) > Math.abs(lb) ? a : b; strike(by, by === a ? b : a, hit); }
    } else for (const [r, o] of [[a, b], [b, a]]) { // tucked in behind, then past: a slingshot
      const d = o.P.s - r.P.s;
      if (d > 4 && d < 40 && Math.abs(dx) < 2.4 && r.P.v > 40) {
        if (r.towId !== o.id && r.towT <= 0) r.towId = o.id;
        if (r.towId === o.id) { r.tow = Math.min(2, r.tow + STEP); r.towT = 2.5; }
      }
      if (r.towId === o.id && r.tow > .8 && d < 0 && r.towT > 0) {
        r.tow = r.towT = 0;
        pay(r, 'slingshot', .7, 30, 1, 'sling' + o.id + ':' + (R.t / 45 | 0));
      }
    }
  }
  // One hit knocks a rival loose, and a second while they are loose takes them down. Nobody is taken down by one touch, and rivals never wreck you
  function strike(by, on, v) {
    if (!on.bot || v < 2.5) return;
    if (on.loose > 0 && v > 3) { on.loose = 0; pay(by, 'takedown', .8, 30, by.paid.has('down' + on.id) ? .5 : 1); by.paid.add('down' + on.id); by.stat.downs++; say('takedown', by, { on: on.id }); wreck(on, { kind: 'side', n: [Math.sign(on.P.x - by.P.x) * -1 || 1, 0], closing: 16, by: by.id }); }
    else if (on.loose <= 0) { on.loose = 1.8; say('loose', on, { by: by.id }); if (pay(by, 'swipe', .6, 20, 1, 'r' + on.id + ':' + (R.t / 45 | 0))) by.stat.swipes++; }
  }

  /* ----- Crash ----- */
  function wreck(r, w) {
    const P = r.P; r.crash = { w, start: R.tick, k: 0, v: P.v, s: P.s, x: P.x, aim: 0, st0: Math.sign(r.in?.st || 0), free: 0, price: null, away: null, hits: 0, damage: 0, z: 0, bx: P.x, live: r.body === 'steer' && !r.bot, seed: seed * 1009 + r.id * 131 + ++r.crashes * 17, hitRival: 0 };
    // The standalone Crash viewer can still stage its recorded stunt.
    // In a race the entire kart rolls, on the shared road clock.
    if (!showcase) {
      const c = r.crash;
      const force = clamp((w.closing - 8) / 60, 0, 1);
      c.tumble = true;
      c.hits = 1;
      c.damage = c.R = Math.round(Crash.SC.per * (.68 + force * 1.3));
      c.span = Math.round(HZ * lerp(SET.tumble.min, SET.tumble.max, force));
      c.away = c.span * STEP;
      c.h = P.h;
      c.z = Math.max(0, Math.min(p.finish - 5 - P.s, 20 + .3 * P.v + 20 * force));
      c.bx = clearing(c.s + c.z, c.x * .5, Math.max(24, c.v * SET.backPace), c.x < Road.DIVIDER ? -1 : 1).x;
      r.boosting = r.braking = false;
    }
    if(w.car)road.hit(w.car,r.id,w,P.x);
    r.state = 'crash'; r.wob = null; r.loose = 0; r.slide = 0; r.chain = { n: 0, kind: '', t: 0 }; P.drift = 0; P.b = 0; r.hold = R.t; say('crash', r, { v: P.v, closing: w.closing, what: w.car?.kind || (w.kind === 'wall' ? 'barrier' : 'racer') });
  }
  const base = c => c.s + (!c.tumble && c.w.kind === 'back' ? c.w.vf * SET.hold : 0);
  // Everything the driver could hit in the next second, as boxes measured from the kart
  function scene(r) {
    const c = r.crash, w = c.w, s = base(c), a = Road.at(p, s, A), B = [], box = (name, x, y, z, hx, hy, hz, o) => B.push({ name, x, y, z, hx, hy, hz, c: 1, s: 0, vx: 0, vz: 0, ...o });
    let hw = a.hw; const gx = [], FAR = 260; for (let z = 0; z < FAR; z += 8) { const q = Road.at(p, Math.min(p.len - 12, s + z), {}); hw = Math.min(hw, q.hw); gx.push(Math.sin(q.bank) * 12); }
    for (const q of [-1, 1]) box('fence', q * (hw + C.wall + WALL + .5) - c.x, 12, 120, .5, 12, 160, { first: w.kind === 'wall' });
    for (let i = Math.max(0, Math.floor((s - 12) / EVERY)); i < (s + FAR) / EVERY && i < signs.length; i++) { const b = signs[i]; if (b.s > s - 4) box(b.kind, b.side * (Road.at(p, b.s, A).hw + C.wall + WALL - b.hx) - c.x, b.y, b.s - s, b.hx, b.hy, b.hz, { board: i }); }
    // Everyone who could be there in the next few seconds, from either direction. The ones ahead brake when they see it. Only this racer's crash sees them do so
    for (const q of cars) { const on = q === w.car && q.v < 0, z = on ? (q.l + KART.l) / 2 : posOf(q) + q.v * (SET.hold - c.k * STEP) - s; /* what hit you head-on is dragged to a stop by it */ if (z > -90 && z < (q.v < 0 ? 330 : 200)) box(q.kind, q.x - c.x, q.h / 2 + .1, z, q.w / 2, q.h / 2, q.l / 2, { vz: on ? w.vf : q.v > 0 && z > 12 ? 8 : q.v, first: q === w.car, car: q.id }); }
    for (const q of R.racers) if (q !== r && q.state === 'run' && q.safe <= 0) { const z = q.P.s + q.P.v * (SET.hold - c.k * STEP) - s; if (z > -160 && z < 60) box('rival', q.P.x - c.x, .75, z, .7, .75, 1.4, { vz: q.P.v, racer: q.id }); }
    for(const o of road.scrap)if(!o.spent && o.scrap==='kart' && Math.abs(o.s-s)<130 && B.length<95)
      box('wreckage',o.x-c.x,o.h*.5,o.s-s,o.w*.5,o.h*.5,o.l*.5,{});
    // Hard hits throw the driver up. Head-on, or hard into the back of something, they go right over the top of it
    const back = w.kind === 'back', hard = clamp(back ? (w.closing - 20) / 50 : (w.closing - 8) / 18, 0, 1), over = back && (w.vf < 0 || hard > .45);
    return { kind: w.kind==='side'&&!w.car?'debris':w.kind, hitX:w.car?w.car.x-c.x:0, v: c.v, vx: 0, vf: w.vf || 0, closing: w.closing, n: w.n, boxes: B, bank: 0, gx, mid: -c.x, hw, lift: over ? 9 + hard * 6 : hard * 9, over: over ? w.car.h + .8 : 0, toward: Math.max(24, c.v * .6) };
  }
  // Damage so far, and how long a flight it buys. A new hit can only make it longer, and never longer than the most
  const F = SET.flight, life = (q, sc) => clamp(F.least + (Crash.score({ eps: q.eps, stretches: [], spun: 0 }, sc).R - F.from) / F.each, F.least, F.most);
  function fly(q, sc, to, lean, max = 1e9) {
    while (q.b.t < to && !q.b.done && !q.end && max-- > 0) {
      const n = Math.round(q.b.t * 480); if (n % 40 === 0) q.life = Math.max(q.life || 0, life(q.b, sc)); q.b.fuel = q.life - q.b.t; q.b.tick(lean);
      if (n % 4 === 3 && q.b.t > .9) { // over when the flight is used up and they are down, or when they have come to rest
        const l = q.b.rec, a = l[l.length - 1], b = l[l.length - 13], go = Math.sqrt((a[6] - b[6]) ** 2 + (a[7] - b[7]) ** 2 + (a[8] - b[8]) ** 2) * 10, late = q.b.t - q.life;
        if (late >= 0 && a[7] < 1 && go < 12 || late >= F.grace || go < .8 && a[7] < 1) q.end = q.b.t;
      }
    }
    if (q.b.done && !q.end) q.end = q.b.t;
  }
  // The solver still visits every 480 Hz sample. Change how much of that
  // flight we show per race tick, without slowing anyone else's kart.
  function flightRate(c) {
    const T = c.T;
    const launch = smooth((T - .19) / .38);
    const tail = smooth((T - 1.22) / .6);
    const rate = lerp(lerp(.79, 1.65, launch), SET.recovery.tailRate, tail);
    // The first hard rebound comes from the solver, not a fixed cut point.
    // In steer mode it becomes known only on the tick of contact.
    if (!c.bounce) c.bounce = c.b.eps.find(e => e.superball);
    if (!c.bounce) return rate;
    const age = T - c.bounce.t;
    const emphasis = smooth((age + .08) / .08) * (1 - smooth((age - .09) / .16));
    return lerp(rate, .48, emphasis);
  }
  function botFlightStep(c) {
    const pace = SET.botPace;
    let weight = 1;
    for (const hit of c.slow) {
      const u = (c.T - hit + .012) / .024;
      weight += pace.slow / (1 + u * u * u * u);
    }
    return STEP * (c.T < .3 ? pace.up : pace.on) / weight;
  }
  function tumbling(r) {
    const c = r.crash, P = r.P, u = ++c.k / c.span;
    if (c.k === Math.round(.3 * HZ)) {
      road.shed(c, r.id, Road.at(p, c.s + 3, A).hw);
    }
    P.s = c.s + c.z * u * (1.25 - .25 * u);
    P.h = c.h * (1 - u) ** 3;
    // Rebound away from the barrier immediately, easing into the lane.
    P.x = lerp(c.x, c.bx, 1 - (1 - u) ** 3);
    P.v = lerp(c.v, Math.max(24, c.v * SET.backPace), u);
    const half = Road.islandAt(p, P.s);
    if (half) {
      const side = c.x < Road.DIVIDER ? -1 : 1;
      P.x = Road.DIVIDER + side * Math.max(half + .7, (P.x - Road.DIVIDER) * side);
    }
    if (c.k < c.span && R.t < p.timeLimit - 1e-8) return;
    // Hold the clock through both bounces. Settle exactly once on landing.
    const damagePrice = Math.round(4.8 * (c.R / Crash.SC.per) ** 1.375 * 10) / 10;
    c.price = clamp(Math.max(damagePrice, Math.ceil(c.span * 10 / HZ) / 10), SET.least, SET.most);
    c.dead = r.clock <= c.price;
    c.paid = 1;
    cost(r, c.price);
    r.stat.damage += c.R * 10;
    say('price', r, {s:c.price, damage:c.R * 10, hits:1, far:0});
    back(r);
  }
  function crashing(r, I) {
    const c = r.crash, k = ++c.k, t = k * STEP, sg = Math.sign(I.st);
    // Only a press made after the crash aims the leap, so the steering that caused it does not
    if (t <= SET.aimLock) { if (!sg || sg !== c.st0) c.free = 1; if (sg && c.free && sg !== c.aim) { c.aim = sg; say('aim', r, { dir: sg }); } }
    const kLock = Math.round(SET.aimLock * HZ), kGo = Math.round(SET.hold * HZ), T0 = F.most + F.grace;
    if (k === kLock) {
      c.sc = scene(r); const la = Crash.launches(c.seed, SET.tries); for (const l of la) l.aim = c.live ? 0 : c.aim;
      c.runs = (c.live ? la.slice(0, 1) : la).map(l => ({ b: Crash.begin(c.sc, l, { record: 1, T: T0 }) }));
    }
    // The first second of each try is worked out during the last tenth of a second of the hold. The rest of the flight is worked out as it is shown
    if (c.runs && k > kLock) {
      if (!c.live) { let left = k >= kGo ? 1e9 : Math.ceil(480 * c.runs.length / (kGo - kLock)); for (const q of c.runs) { const was = q.b.t; fly(q, c.sc, .999, 0, left); left -= Math.round((q.b.t - was) * 480); } }
      if (k >= kGo) {
        let best = c.runs[0]; if (!c.live) { for (const q of c.runs) { q.sim = q.b.end(); q.R = Crash.score(q.sim, c.sc).R; q.fun = Crash.fun(q.sim); }
          const ok = c.runs.filter(q => !q.sim.bad), l = ok.length ? ok : c.runs, m = l.map(q => q.R).sort((a, b) => a - b), med = (m[m.length - 1 >> 1] + m[m.length >> 1]) / 2;
          l.sort((a, b) => Math.abs(a.R - med) - Math.abs(b.R - med)); best = l.slice(0, 2).sort((a, b) => b.fun - a.fun)[0]; }
        c.fly = best; c.b = best.b; c.rec = best.b.rec; c.T = 0; if (r.bot) c.slow = []; c.toldEps = [c.b.eps[0]]; c.runs = null;
      }
    }
    if (k <= kGo) return;
    const q = c.fly, eps = c.b.eps;
    if (c.T < (q.end || 1e9)) {
      if (r.bot) {
        c.T += botFlightStep(c);
      } else {
        const elapsed = (R.tick - c.start) * STEP;
        // Leave enough time to run even the longest trajectory to completion
        // at the final tumble speed, plus the price beat. Never skip physics.
        const left = Math.max(0, SET.recovery.max - SET.tell - elapsed);
        const earliest = T0 - left * SET.recovery.tailRate;
        c.T = Math.max(c.T + STEP * flightRate(c), earliest);
      }
      fly(q, c.sc, c.T + (c.live ? 0 : SET.lead), c.live ? I.st : 0);
      if (q.end) c.T = Math.min(c.T, q.end);
      // Replay only the selected throw. A loose part can strike each rival
      // once, never while the solver is just evaluating possible throws.
      for(const hit of c.b.ricochets) if(!hit.played && c.T>=hit.t){
        hit.played=true;
        const b=c.sc.boxes[hit.box], other=R.racers[b.racer];
        // Never pull a human back into an old forecast after they dodged.
        if(other && !other.bot && (Math.abs(other.P.x-c.x-b.x)>1.5 ||
          Math.abs(other.P.s-base(c)-b.z-b.vz*hit.t)>3.2))continue;
        if(other && other.state==='run' && other.safe<=0) {
          if(hit.peak>=debrisLimit(hit.part)){
            // Use the same contact point as the moving collider in this shot.
            const pile=c.pile ||= {root:r.id,count:1};
            wreck(other,{kind:'debris',n:[hit.side,0],closing:Math.min(48,hit.peak),by:r.id});
            const child=other.crash;
            child.pile=pile;
            if(other.bot){
              child.s=clamp(base(c)+b.z+b.vz*hit.t,0,p.finish-5);
              child.x=child.bx=c.x+b.x;
            }
            pile.count++;
            say('pileup',r,{on:other.id,root:pile.root,count:pile.count,peak:hit.peak});
            continue;
          }
          other.loose=Math.max(other.loose,1.5);
          other.P.kick=clamp(other.P.kick+hit.side*Math.min(5,hit.peak*.18),-12,12);
          say('loose',other,{by:r.id});
        }
        else if(other) continue;
        say('ricochet',r,{box:hit.box,peak:hit.peak,racer:b.racer,car:b.car});
      }
      c.next = 9; for (const e of eps) if (!e.crash && !e.told) {
        const known = e.last > e.tp + .012 || q.end;
        if (e.tp > c.T) {
          if (known && e.peak > 5) c.next = Math.min(c.next, e.tp);
          if (r.bot && known && e.peak > 13 && !e.slow) {
            e.slow = 1;
            if (c.slow.length < 6 && c.slow.every(t => Math.abs(t - e.tp) > .22)) c.slow.push(e.tp);
          }
        } else if (known && e.peak > 5) { e.told = 1; c.toldEps.push(e); blow(r, e); }
      }
      const a = c.rec[Math.min(c.rec.length - 1, Math.max(0, c.T * 120 - 1 | 0))]; if (a) { c.z = a[8]; c.bx = a[6] + c.x; r.P.s = clamp(base(c) + a[8], c.s, p.finish - 5); }
      if (q.end && c.T >= q.end) {
        settle(r, Crash.score(c.sim = c.b.end(), c.sc));
        cost(r, c.price);
        r.stat.damage += c.R * 10;
        r.stat.far = Math.max(r.stat.far || 0, c.z);
        say('price', r, { s: c.price, damage: Math.round(c.R * 10), hits: c.hits, far: Math.round(c.z) });
      }
    } else if (t >= c.away) back(r);
  }
  // One price for the whole crash. The clock stands still during it, so the price is never less than the time that saved
  function settle(r, s) {
    const c = r.crash;
    c.R = s.R;
    const damagePrice = Math.round(4.8 * (s.R / Crash.SC.per) ** 1.375 * 10) / 10;
    let held;
    if (r.bot) {
      c.away = c.k * STEP + SET.botPace.tell;
      held = Math.ceil(c.away * 10) / 10;
    } else {
      // Body hits can skip aiming. Use actual race ticks for the deadline
      // and round up to the next tenth only once, when pricing the hold.
      const elapsed = R.tick - c.start;
      const wait = Math.max(Math.round(SET.tell * HZ), Math.round(SET.recovery.min * HZ) - elapsed);
      c.away = (c.k + wait) * STEP;
      held = Math.ceil((elapsed + wait) * 10 / HZ) / 10;
    }
    c.price = clamp(Math.max(damagePrice, held), SET.least, SET.most);
    c.dead = r.clock - c.price <= 0;
    c.paid = 1;
    c.damage = c.R;
  }
  function bodyHit(c,owner,other,side,peak,driver){
    const pile=c.pile ||= {root:owner.id,count:1};
    wreck(other,{kind:'debris',n:[side,0],closing:clamp(peak*2,22,46),by:owner.id,bodyHit:true});
    other.crash.pile=pile;
    // Keep the crush beat, skip the pre-impact aiming pause.
    other.crash.k=Math.round(SET.aimLock*HZ)-1;
    say('pileup',owner,{on:other.id,root:pile.root,count:++pile.count,peak,driver,bodyHit:true});
  }
  function blow(r, e) {
    const c = r.crash, b = e.o > 0 && e.o < Crash.KART ? c.sc.boxes[e.o - 1] : null, what = Crash.oname(e.o, c.sc); c.hits++; c.damage = Math.max(c.damage, Crash.score({ eps: c.toldEps, stretches: [], spun: 0 }, c.sc).R); say('hit', r, { part: e.i, what, peak: Math.min(30, e.peak), n: c.hits, box: b ? e.o - 1 : -1 });
    if(b?.car!==undefined && e.peak>=7 && !b.dented){
      b.dented=true;
      const car=cars[b.car],f=c.rec[Math.max(0,Math.min(c.rec.length-1,Math.round(e.tp*120)-1))],j=e.i*3;
      road.dent(car,{point:[f[j]-b.x,f[j+1],f[j+2]-b.z-b.vz*e.tp],normal:e.n.slice(),power:Math.min(1,e.peak/26)});
      if(e.peak>=18 && !car.braking && Math.abs(car.s-base(c)-b.z-b.vz*e.tp)<car.l)road.stop(car,r.id);
    }
    if(b?.racer!==undefined && e.i<3 && e.peak>=12){
      const o=R.racers[b.racer];
      if(o.state==='run' && o.safe<=0 && Math.abs(o.P.x-c.x-b.x)<1.5 &&
          Math.abs(o.P.s-base(c)-b.z-b.vz*e.tp)<3.2)
        bodyHit(c,r,o,-Math.sign(e.n[0])||1,e.peak);
    }
    if (b && b.racer !== undefined && !c.hitRival) { c.hitRival = 1; const o = R.racers[b.racer]; say('payback', r, { on: o.id }); if (o.state === 'run' && o.safe <= 0) { o.loose = 1.8; say('loose', o, { by: r.id }); } }
  }
  // Back in the kart where the driver landed, in the emptiest lane there: nobody close, nobody just ahead that you would run straight into, and never in an oncoming lane
  function clearing(s, x0, v, branch = 0) {
    const hw = Road.at(p, s, A).hw, z = p.zones.find(z => s > z.a - 60 && s < z.b + 20), lo = z ? z.right + 1.4 : 1.6 - hw; let best = 1e9, bx = 0;
    for (let x = lo; x <= hw - 1.6; x += .4) {
      if (A.island) {
        const dx = x - Road.DIVIDER;
        if (Math.abs(dx) < A.island + 1.4 || branch * dx < 0) continue;
      }
      let f = Math.abs(x - x0) * .1 + Math.abs(x) * .08; for(const o of road.scrap)if(o.scrap==='kart' && Math.abs(o.s-s)<6 && Math.abs(o.x-x)<1.9)f+=80;
      for (const c of cars) { const d = posOf(c) - s, gap = Math.max(0, Math.min(c.x, c.to ?? c.x) - x, x - Math.max(c.x, c.to ?? c.x)) - (c.w + KART.w) / 2; if (c.kind !== 'rig' && d > -14 && d < Math.max(20, (v - c.v) * 2.5) && gap < 1) f += (1 - gap) * (90 - d) * .2 + 5; } if (f < best) { best = f; bx = x; } }
    return { s, x: bx };
  }
  function back(r) {
    const c = r.crash, P = r.P;
    if (!c.tumble) road.leave(c,r.id,base(c));
    else if (r.clock <= 0) { r.last = c; r.crash = null; }
    if (r.clock <= 0) { r.clock = 0; return out(r, c.start); }
    const v = Math.max(24, c.v * SET.backPace);
    const at = c.tumble ? P : clearing(clamp(base(c) + c.z, c.s, p.finish - 5), c.bx, v);
    r.state = 'run';
    Object.assign(P, newKart(at.s, at.x), {v});
    r.safe = SET.safe;
    r.guard = {front: SET.guardBack, left: SET.guardBack, right: SET.guardBack};
    r.was.clear();
    r.last = c;
    r.crash = null;
    say('back', r);
  }
  function out(r, at) { r.state = 'out'; r.outAt = at; r.end = { s: r.P.s, v: r.P.v }; say('out', r); }

  /* ----- One racer, one step ----- */
  function live(r, I) {
    const P = r.P, dt = STEP; r.in = I; r.stat.top = Math.max(r.stat.top, P.v);
    if (r.state === 'crash') return r.crash.tumble ? tumbling(r) : crashing(r, I);
    if (r.state !== 'run') { P.v = Math.max(0, P.v - (r.state === 'out' ? 26 : 14) * dt); P.s = Math.min(p.len - 10, P.s + P.v * dt); P.h *= .97; P.x *= .999; return; }
    r.clock -= dt; r.stat.drove += dt; if (r.safe > 0 && (r.safe -= dt) <= 0) say('unsafe', r);
    if (r.clock <= 1e-8 || R.t >= p.timeLimit - 1e-8) { r.clock = 0; return out(r, R.tick); }
    const a = Road.at(p, P.s, A), J = { st: clamp(I.st, -1, 1), brake: I.brake, tap: I.tap, boost: I.boost && r.boost > 0 };
    if (Math.abs(I.st) > .15) r.steeredAt = R.t;
    if (r.towT > 0 && (r.towT -= dt) <= 0) r.tow = 0;
    if (r.loose > 0) { r.loose -= dt; J.st = clamp(J.st * .4 + Math.sin(R.t * 9) * .5, -1, 1); J.boost = 0; P.v -= 9 * dt; }
    if (r.wob) { const w = r.wob; w.t -= dt; P.kick += (w.dir * 3.4 - P.kick) * Math.min(1, dt * 6); if (I.st * w.dir < -.3) w.held += dt; if (w.held >= SET.save) { r.wob = null; P.kick = 0; r.stat.saves++; say('save', r); pay(r, 'recovery', .7, 30, 1); } else if (w.t <= 0) { r.wob = null; P.v *= .8; cost(r, SET.scrape); r.chain.n >>= 1; say('scrape', r, { s: SET.scrape }); } }
    if (J.boost) r.boost = Math.max(0, r.boost - dt * .3); r.boosting = !!J.boost; r.braking = !!J.brake;
    const sliding = P.drift; drive(P, J, a, dt);
    // Slides pay for how much of a bend they carry you round
    if (P.drift) { if (!sliding) { r.slide = 0; r.slideHit = 0; } r.slide += P.turned; }
    if ((sliding && !P.drift || r.slide > 2.1) && r.slide) { if (r.slide > .61 && !r.slideHit) { if (pay(r, 'slide', clamp(r.slide / 2.1, .35, .9), 30, clamp(r.slide / 1.3, .8, 1.4))) r.stat.slides++; } r.slide = 0; r.slideHit = 0; }
    if (P.wallV > .4) { const sd = Math.sign(P.x), k = meet(r, 'wall', P.wallV, sd, 'barrier'); r.slideHit = r.slideHit || k !== 'rub'; if (k === 'wreck') return wreck(r, { kind: 'wall', n: [-sd, 0], closing: P.wallV }); if (!(r.scr > R.t)) { r.scr = R.t + .25; say('rub', r, { v: P.wallV, what: 'barrier', side: sd }); } if (k !== 'rub') P.v *= .96; }
    const c = r.chain; if (c.n || c.kind) { c.t -= dt; if (c.t <= 0) { if (c.n > 0) { c.n--; c.t = SET.chainStep; } else c.kind = ''; } }
    for (const k in r.tired) r.tired[k] = Math.max(0, r.tired[k] - dt / SET.fadeBack[p.course]);
    { const z = p.zones[r.zone]; if (z && P.s > z.a - 280) { r.zone++; say('lane', r, { zone: r.zone - 1 }); } }
    const next = p.stages[r.stage + 1];
    if (next && P.s >= next.s) {
      const saved = r.clock < 3;
      r.stage++;
      r.clock += next.give;
      if (saved) say('saved', r);
      say('gate', r, { s: next.give, stage: r.stage });
    }
    if (P.s >= p.finish) { r.state = 'done'; r.doneAt = R.tick; say('done', r); }
  }

  /* ----- Computer drivers ----- */
  const KINDS = {
    steady: { pace: .95, gap: .6, slide: .35, near: 1.7, miss: .5 },   // the rival
    careful: { pace: .82, gap: 0, slide: 0, near: 3.2, miss: .3 },     // the rest are test drivers
    average: { pace: .9, gap: .5, slide: .5, near: 1.9, miss: .8 },
    brave: { pace: .99, gap: 1, slide: 1, near: .9, miss: .35 },
    wild: { pace: 1.1, gap: 1, slide: 1, near: .2, miss: 2.2 }
  };
  function think(r) {
    const K = KINDS[r.bot], P = r.P, T = r.think, a = Road.at(p, P.s, A), k0 = a.k, hw = a.hw, island = a.island, ahead = Road.at(p, P.s + P.v * .35, A).k, i = clamp((P.s + P.v * .25) / Road.DS | 0, 0, p.N - 1);
    if (R.t >= T.t) { // pick a line five times a second
      T.t = R.t + .2; T.wander = (r.rnd() - .5) * K.miss * 2; let best = 1e9; const seen = cars.filter(c => c.kind !== 'rig').map(c => ({ c, d: posOf(c) - P.s })).filter(o => o.d > -5 && o.d < Math.max(40, (P.v - o.c.v) * 2.6)), lane = p.zones.find(z => P.s > z.a - 120 && P.s < z.b + 30);
      // Pick a branch on approach. Faster rivals favour the inside unless
      // traffic blocks it. Once separated, plan only in the current lane.
      const fork = p.forkAt[i];
      const approach = fork && P.s < fork.a;
      const insideLine = K.gap > .5 || (K.gap === .5 && (r.id + r.stage) % 2 === 0);
      for (let x = -hw + 1.6; x <= hw - 1.6; x += .4) {
        let f = Math.abs(x - T.x) * .12 + Math.abs(x + Math.sign(k0) * -2 * Math.min(1, Math.abs(k0) * 90)) * .05;
        if (approach) f += .35 * Math.abs(x - (insideLine ? 4.8 : -3.5));
        if (lane && x < lane.right + 1.6) f += 80;
        if (island) {
          const side = P.x < Road.DIVIDER ? -1 : 1;
          if ((x - Road.DIVIDER) * side < island + 1.3) continue;
          f += .15 * Math.abs(x - side * (island + 4.5));
        }
        for (const { c, d } of seen) { const gap = (x < Math.min(c.x, c.to) ? Math.min(c.x, c.to) - x : x > Math.max(c.x, c.to) ? x - Math.max(c.x, c.to) : 0) - (c.w + KART.w) / 2, inside = c.pair && (c.x - x) * c.side > 0 && Math.abs(c.x - x) < c.gap, late = Math.abs(P.x - x) / 7 > (d - 6) / Math.max(6, P.v - c.v), reach = late ? 9 : 0; if (late && d > 0 && (P.x - c.x) * (x - c.x) < 0) f += 60; // no cutting across its nose
          if (gap < K.near && !inside) f += (K.near - gap) * 5 + (gap < .2 ? 40 : 0) + reach; if (inside) f += r.id * 0 + (T['p' + c.pair] ??= r.rnd() < K.gap ? -3 : 30) + Math.max(0, .9 - gap) * 3; }
        if (f < best) { best = f; T.x = x; }
      }
    }
    const want = clamp(T.x + (T.wander || 0) * .5, -hw + 1.2, hw - 1.2); let st = clamp((want - P.x - P.h * P.v * .5) * .3 + clamp(ahead * 22, -.45, .45), -1, 1), tap = 0;
    if (!P.drift && K.slide && Math.abs(ahead) > .0075 && P.v > 36 && T.bend !== Math.round(P.s / 260)) { T.bend = Math.round(P.s / 260); if (r.rnd() < K.slide) { st = Math.sign(ahead); T.go = R.t + .25; } }
    if (T.go > R.t) { st = Math.sign(ahead) || 1; tap = 1; }
    if (P.drift) { const e = (want - P.x) * P.drift - P.h * P.drift * P.v * .45; st = P.drift * clamp(.15 + e * .3 - (Math.abs(ahead) < .003 ? 1.2 : 0), -1, 1); }
    if (r.wob && r.rnd() < .5 + .4 * K.pace) st = -r.wob.dir;
    const cap = (p.v[i] || 80) * K.pace * (P.drift ? 1.12 : 1), clear = Math.abs(p.ky[clamp(i + 25, 0, p.N - 1)]) < .004;
    return { st, tap, brake: P.v > cap + 5, boost: P.v < cap + 4 && r.boost > .45 - (T.b ? .35 : 0) && clear ? T.b = 1 : T.b = 0 };
  }

  const none = { st: 0, brake: 0, tap: 0, boost: 0 };
  R.step = (inputs = []) => {
    R.tick++; R.t += STEP; if (Math.abs(R.t) < 1e-9) R.t = 0;
    if (R.t < 0) return;
    road.step();
    for (const c of cars) road.advance(c,moveCar);
    drivers.step((c,id,other,side,peak)=>{
      bodyHit(c,R.racers[cars[id].owner]||other,other,side,peak,id);
    });
    for (const r of R.racers) live(r, r.bot && !inputs[r.id] ? think(r) : inputs[r.id] || none);
    for(const r of R.racers)if(r.state==='run' && r.safe<=0 && road.active.size){
      const hit=road.danger(r);
      if(!hit)continue;
      const {o,speed,side}=hit;
      wreck(r,{kind:'debris',n:[side,0],closing:Math.min(48,speed),by:o.owner});
      const source=R.racers[o.owner].crash;
      if(source)r.crash.pile=source.pile ||= {root:o.owner,count:1};
      const pile=r.crash.pile ||= {root:o.owner,count:1};
      say('pileup',R.racers[o.owner],{on:r.id,root:pile.root,count:++pile.count,peak:speed,vehicle:o.id});
    }
    for (const r of R.racers) if (r.state === 'run') for (const c of cars) { if(c.motion)continue; touchCar(r, c, STEP); if (r.state !== 'run') break; }
    for(const r of R.racers)if(r.state==='run' && r.safe<=0){
      for(const o of road.scrap){
        if(o.spent || o.motion || Math.abs(o.s-r.P.s)>(o.l+KART.l)*.5 || Math.abs(o.x-r.P.x)>(o.w+KART.w)*.5)continue;
        if(o.scrap==='kart' && r.P.v>=25){
          wreck(r,{kind:'debris',n:[Math.sign(r.P.x-o.x)||1,0],closing:Math.min(45,r.P.v),by:o.owner});
          break;
        }
        if(o.scrap!=='kart'){
          o.spent=true;r.P.kick+=(r.P.x<o.x?-1:1)*(o.scrap==='lamp'?1:4);
        }
      }
    }
    for (let i = 0; i < R.racers.length; i++) for (let j = i + 1; j < R.racers.length; j++) touchRacer(R.racers[i], R.racers[j]);
    // A side impact can push a kart back onto the divider after drive().
    for (const r of R.racers) if (r.state === 'run') besideIsland(r.P, Road.islandAt(p, r.P.s));
    R.over = R.racers.every(r => r.state === 'out' || r.state === 'done');
  };
  // First across the line wins. Break simultaneous timeouts by distance at expiry,
  // never by the kart coasting after the clock ran out.
  const aheadAtExpiry = (o, r) => o.outAt > r.outAt || (o.outAt === r.outAt &&
    (o.end.s > r.end.s || (o.end.s === r.end.s && o.id < r.id)));
  R.place = r => 1 + R.racers.filter(o => o !== r && (o.state === 'done' ? r.state !== 'done' || o.doneAt < r.doneAt : r.state === 'done' ? 0 : r.state === 'out' ? o.state !== 'out' || aheadAtExpiry(o, r) : o.state !== 'out' && o.P.s > r.P.s)).length;
  // Look ahead using a private copy of the kart. Never call meet() here:
  // it spends armour and can trigger sound, scoring and collision events.
  R.wallAhead = (r, input, horizon = .24) => {
    if (R.t < 0 || r.state !== 'run' || r.safe > horizon || r.P.v < 6) return null;
    const q = {...r.P}, sample = {}, I = {...input};
    for (let i=1; i<=Math.ceil(horizon*HZ); i++) {
      const eta=i*STEP, a=Road.at(p,q.s,sample);
      drive(q,I,a,STEP);
      I.tap=false;
      if (q.wallV<=.4) continue;
      const side=Math.sign(q.x);
      if (r.safe>eta || q.wallV < line(r,'wall',side)*SET.shunt) return null;
      return {eta, side, s:q.s, x:q.x, v:q.v, closing:q.wallV};
    }
    return null;
  };
  R.posOf = posOf; R.base = base;
  R.hash = id => { let x = 2166136261; const f = new Float64Array(1), b = new Uint8Array(f.buffer), P = R.racers[id]; for (const v of [P.P.s, P.P.x, P.P.v, P.P.h, P.clock, P.boost, P.chain.n]) { f[0] = v; for (const c of b) x = Math.imul(x ^ c, 16777619); } return x >>> 0; };
  R.wreck = (id, w) => wreck(R.racers[id], w);
  return R;
}
const API = { drive, debrisLimit, make, boards, traffic, ride, SET, KART, RIDES, BOARD, WALL, EDGE: C.wall, STEP, HZ };
if (node) module.exports = API; else root.RunRace = API;
})(typeof window !== 'undefined' ? window : globalThis);
