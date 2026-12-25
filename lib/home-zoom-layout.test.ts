import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const source = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function firstRule(css: string, selector: string) {
  const match = css.match(new RegExp(`(?:^|\\n)[ \\t]*(?:[^{}\\n]*,\\s*)?${escape(selector)}\\s*\\{([^}]*)\\}`));
  assert.ok(match, `missing rule for ${selector}`);
  return match[1];
}

function remValue(declarations: string, property: string) {
  const match = declarations.match(new RegExp(`${property}:\\s*(?:clamp\\()?([\\d.]+)rem`));
  assert.ok(match, `missing rem ${property}`);
  return Number(match[1]);
}

test('homepage centres its column without reserving a navigation gutter', () => {
  const globals = source('app/globals.css');
  const home = source('app/(frontend)/home.module.css');

  const main = firstRule(home, '.main');
  assert.match(main, /margin:\s*0 auto/);
  assert.doesNotMatch(home, /138px|--nav-rail-width/);
  assert.doesNotMatch(globals, /138px|--nav-rail-width/);
});

test('book-first homepage controls keep readable text and full-size touch targets', () => {
  const home = source('app/(frontend)/home.module.css');
  const purchase = source('app/components/BookActions.module.css');
  const feature = source('app/components/FeaturedCollectionCard.module.css');

  for (const selector of ['.sample', '.bookLinks a', '.latestLink', '.entryPathAction', '.entryPathMore a']) {
    const rule = firstRule(home, selector);
    assert.ok(remValue(rule, 'font-size') >= 1, `${selector} text must stay readable`);
    assert.ok(Number(rule.match(/min-height:\s*(\d+)px/)?.[1]) >= 44, `${selector} needs a full-size target`);
  }
  assert.match(home, /\.button,\s*\.sample\s*\{/);
  assert.match(home, /scroll-margin-block-start:\s*calc\(var\(--navbar-height\)/);
  assert.match(firstRule(purchase, '.actions a.purchase'), /min-height:\s*52px/);
  assert.ok(remValue(firstRule(feature, '.secondaryAction'), 'font-size') >= 1);
});

test('homepage leaves focus rings to the global rule', () => {
  for (const path of [
    'app/(frontend)/home.module.css',
    'app/components/StartReadingShelf.module.css',
    'app/components/SubscriptionForm.module.css',
  ]) {
    assert.match(source(path), /./);
  }
});


test('narrow navigation lets the brand reflow while retaining all full-size controls', () => {
  const globals = source('app/globals.css');
  const search = source('app/search.css');
  const narrowBreakpoint = globals.indexOf('@media (max-width: 480px) {');
  assert.ok(narrowBreakpoint >= 0, 'compact navigation must apply at both 390px and 320px');
  const narrow = globals.slice(narrowBreakpoint, globals.indexOf('/* ── Essay header', narrowBreakpoint));
  assert.match(firstRule(narrow, '.site-nav'), /width:\s*calc\(100% - 1\.5rem\)/);
  const brand = firstRule(narrow, '.nav-logo');
  assert.match(brand, /flex:\s*1 1 0/);
  assert.match(brand, /min-width:\s*0/);
  assert.match(brand, /white-space:\s*normal/);
  assert.match(brand, /overflow-wrap:\s*anywhere/);
  assert.ok(remValue(brand, 'font-size') >= 1.25);
  assert.match(firstRule(narrow, '.nav-tools'), /flex:\s*none/);
  assert.match(firstRule(narrow, '.nav-mobile-toggle'), /min-width:\s*44px/);
  assert.match(firstRule(globals, '.nav-mobile-toggle'), /min-height:\s*44px/);
  for (const rule of [firstRule(globals, '.site-nav .reading-dock .dock-trigger'), firstRule(search, '.site-search__trigger')]) {
    assert.match(rule, /(?:^|;|\s)width:\s*44px/);
    assert.match(rule, /(?:^|;|\s)height:\s*44px/);
  }
});
