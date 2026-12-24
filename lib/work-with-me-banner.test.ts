import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const source = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

test('the top bar’s call to action opens the contact page on this site', () => {
  const navbar = source('app/components/NavbarClient.tsx');

  assert.match(navbar, /<Link className="nav-cta" href="\/contact"/);
  assert.match(navbar, /Let’s chat/);
  assert.doesNotMatch(navbar, /Work with me|work\.thearcades\.me/);
  assert.match(source('app/globals.css'), /a\.nav-cta\[aria-current="page"\] \{ background: var\(--accent\)/);
  // No Subscribe link in the bar while email signups are paused site-wide;
  // see app/components/SubscriptionForm.tsx.
  assert.doesNotMatch(navbar, /href="\/subscribe"/);
});
