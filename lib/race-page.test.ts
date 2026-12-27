import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const directory = path.join(process.cwd(), 'public/race');
const html = readFileSync(path.join(directory, 'index.html'), 'utf8');

test('the racing game ships every file it loads', () => {
  const files = [
    ...[...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(([, src]) => src),
    ...[...html.matchAll(/url\((vendor\/[^)]+)\)/g)].map(([, src]) => src),
    ...['roadster', 'couple', 'coupe', 'hatch', 'van', 'truck', 'villa', 'windmill', 'pagoda', 'temple'].map((name) => `models/${name}.js`),
  ];
  assert.ok(files.length > 15);
  for (const file of files) assert.ok(existsSync(path.join(directory, file)), `missing file: ${file}`);
});

test('the racing game works at /race and names its own address', () => {
  assert.ok(html.includes('<base href="/race/">'), 'files would load from the wrong folder');
  assert.ok(html.includes('<link rel="canonical" href="https://www.thearcades.me/race">'));
});
