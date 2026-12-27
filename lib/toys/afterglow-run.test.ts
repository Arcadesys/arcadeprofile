import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

test('the hosted game keeps every script and model it loads on this site', () => {
  const directory = path.join(process.cwd(), 'public/toys/afterglow-run');
  const html = readFileSync(path.join(directory, 'play.html'), 'utf8');

  for (const [, src] of html.matchAll(/<script[^>]+src="([^"]+)"/g)) {
    assert.ok(!/^(?:https?:)?\/\//.test(src), `script loaded from another site: ${src}`);
    assert.ok(existsSync(path.join(directory, src)), `missing script: ${src}`);
  }
  for (const model of ['roadster', 'couple', 'coupe', 'hatch', 'van', 'truck', 'villa', 'temple', 'windmill', 'pagoda']) {
    assert.ok(html.includes(model), `${model} is no longer used`);
    assert.ok(existsSync(path.join(directory, 'models', `${model}.js`)), `missing model: ${model}`);
  }
  assert.ok(html.includes('href="https://www.thearcades.me/toys/afterglow-run"'));
});
