import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const directory = path.join(process.cwd(), 'public/race');
const html = readFileSync(path.join(directory, 'index.html'), 'utf8');
const play = readFileSync(path.join(directory, 'run/play.js'), 'utf8');

test('the racing game ships every file it loads', () => {
  const files = [
    ...[...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(([, src]) => src),
    ...[...html.matchAll(/url\((vendor\/[^)]+)\)/g)].map(([, src]) => src),
    ...['roadster', 'couple', 'coupe', 'hatch', 'van', 'truck', 'villa', 'windmill', 'pagoda', 'temple'].map((name) => `models/${name}.js`),
  ];
  assert.ok(files.length > 15);
  files.push('run/summer.css', 'run/music.mp3', 'cover.jpg');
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
  assert.match(html, /src="run\/duo\.js[^"]*"[\s\S]+src="run\/duo-hud\.js[^"]*"[\s\S]+src="run\/play\.js/);
  assert.ok(play.includes("['Full race', () => start('full')"));
  assert.ok(play.includes("['Short race', () => start('short')"));
  assert.ok(play.includes("['Split screen', setup]"));
  assert.ok(play.includes('RunDuo.create('));
  assert.ok(!html.includes('openLegacyRace()'));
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
