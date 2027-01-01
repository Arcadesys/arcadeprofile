import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const directory = path.join(process.cwd(), 'public/race');
const html = readFileSync(path.join(directory, 'index.html'), 'utf8');
const menu = readFileSync(path.join(directory, 'run/poster.js'), 'utf8');
const play = readFileSync(path.join(directory, 'run/play.js'), 'utf8');

test('the racing game ships every file it loads', () => {
  const files = [
    ...[...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(([, src]) => src),
    ...[...html.matchAll(/url\((vendor\/[^)]+)\)/g)].map(([, src]) => src),
    ...['roadster', 'couple', 'coupe', 'hatch', 'van', 'truck', 'villa', 'windmill', 'pagoda', 'temple'].map((name) => `models/${name}.js`),
  ];
  assert.ok(files.length > 15);
  files.push('run/music.mp3', 'cover.jpg');
  for (const [, href] of html.matchAll(/<link rel="stylesheet" href="(run\/[^"]+)"/g)) {
    files.push(href);
    const css = readFileSync(path.join(directory, href.split('?')[0]), 'utf8');
    for (const [, art] of css.matchAll(/url\((art\/[^)]+)\)/g)) files.push(`run/${art}`);
  }
  for (const file of files) {
    const pathname = new URL(file, 'https://www.thearcades.me/race/').pathname;
    assert.ok(pathname.startsWith('/race/'), file);
    assert.ok(existsSync(path.join(directory, pathname.slice('/race/'.length))), `missing file: ${file}`);
  }
});

test('Time Extended loads assets from /race and names its canonical address', () => {
  assert.ok(html.includes('<base href="/race/">'), 'files would load from the wrong folder');
  assert.ok(html.includes('<link rel="canonical" href="https://www.thearcades.me/race">'));
});

test('Time Extended offers solo and two-player races directly at /race', () => {
  assert.ok(html.includes('<body data-race="run">'));
  assert.match(html, /src="run\/duo\.js[^"]*"[\s\S]+src="run\/poster\.js[^"]*"[\s\S]+src="run\/race-ui\.js[^"]*"[\s\S]+src="run\/play\.js/);
  assert.ok(menu.includes("'Full race','5:30 max',()=>start('full')"));
  assert.ok(menu.includes("'Short race','1:05 max',()=>start('short')"));
  assert.ok(menu.includes("'Split screen','2 players',setup"));
  assert.ok(play.includes('RunPoster.menu('));
  assert.ok(play.includes('RunUI.results('));
  assert.ok(play.includes('RunDuo.create('));
  assert.ok(!html.includes('openLegacyRace()'));
});

test('Time Extended invites use the dedicated room service at /race', () => {
  const host = 'time-extended-races.arcadesys.workers.dev';
  assert.ok(html.includes(`data-time-server="https://${host}"`));
  assert.ok(menu.includes("'Race online'"));
  assert.ok(!html.includes('data-draft-pass'));
  assert.ok(!html.includes('time-extended-itch-preview'));
  assert.ok(html.includes('Only checkpoints add time.'));
  assert.ok(html.includes('earn boost from close passes'));
  assert.match(html, /src="run\/net-state\.js[^"]*"[\s\S]+src="run\/lobby\.js[^"]*"[\s\S]+src="run\/play\.js/);
  assert.ok(play.includes('RunLobby.open('));
  const config = readFileSync(path.join(process.cwd(), 'next.config.mjs'), 'utf8');
  assert.ok(config.split('\n').some(line => line.includes('connect-src') && line.includes(`wss://${host}`)));
});

test('the menu and the race load the illustrated artwork and driver portraits', () => {
  for (const [style, images] of [
    ['poster.css', ['coast.webp', 'portrait.webp']],
    ['summer.css', ['drivers.webp']],
  ] as const) {
    assert.ok(html.includes(`href="run/${style}`));
    const css = readFileSync(path.join(directory, 'run', style), 'utf8');
    for (const image of images) assert.ok(css.includes(`url(art/${image})`));
  }
  assert.ok(html.includes('rel="preload" as="image" href="run/art/drivers.webp"'));
  assert.ok(html.includes('creator.portrait(creator.current)'));
});

test('saved Time Extended links retain their query and invitation when returning to /race', () => {
  const legacy = readFileSync(path.join(directory, 'extended.html'), 'utf8');
  assert.ok(legacy.includes("location.replace('/race' + location.search + location.hash)"));
});

test('Classic multiplayer links remain available', () => {
  const online = readFileSync(path.join(directory, 'online.js'), 'utf8');
  assert.ok(play.includes('/race?race=classic'));
  assert.ok(online.includes("const RELAY = 'https://afterglow-run.arcadesys.workers.dev'"));
});

test('Classic links back to Time Extended before game scripts load', () => {
  assert.match(html, /<a\b[^>]*\bhref="\/race\?race=run"[^>]*>Time Extended<\/a>/);
});

test('the street race remains available with its own assets and return links', () => {
  assert.ok(play.includes("location.assign('/race/street.html')"));
  const street = readFileSync(path.join(directory, 'street.html'), 'utf8');
  const folder = 'street-11d82ba';
  assert.ok(street.includes(`<base href="/race/${folder}/">`));
  assert.ok(street.includes('openLegacyRace()'));
  assert.ok(street.includes('src="run/panels.js"'));
  for (const [, src] of street.matchAll(/<script[^>]+src="([^"]+)"/g)) {
    assert.ok(existsSync(path.join(directory, folder, src)), src);
  }
  const menu = readFileSync(path.join(directory, folder, 'run/play.js'), 'utf8');
  assert.ok(menu.includes('/race?race=classic'));
  assert.ok(menu.includes('/race?race=run'));
});
