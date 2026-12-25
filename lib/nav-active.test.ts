import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { getAllProjectHubs } from './projects';
import { ORIENTATION_NAV_ITEMS } from './nav-items';
import { isNavItemActive, readProjectSlugs } from './nav-active';

const slugs = { fiction: ['it-takes-a-zoo'], essays: ['the-singularity-log', 'queer-columns'] };
const lit = (pathname: string) => ORIENTATION_NAV_ITEMS.filter((item) => isNavItemActive(item.href, pathname, slugs)).map((item) => item.label);

test('an essay in a series lights Blog', () => {
  assert.deepEqual(lit('/projects/the-singularity-log/campfire-logic'), ['Blog']);
  assert.deepEqual(lit('/projects/the-singularity-log'), ['Blog']);
  assert.deepEqual(lit('/projects/queer-columns/the-safe-door'), ['Blog']);
});

test('fiction routes light Bookshelf', () => {
  for (const pathname of ['/writing', '/stories', '/bookshelf', '/books', '/books/estelles-children', '/novels/it-takes-a-zoo/cold-boot', '/this-is-what-i-do-for-fun/carl', '/projects/it-takes-a-zoo/anything']) {
    assert.deepEqual(lit(pathname), ['Bookshelf'], pathname);
  }
});

test('build projects light nothing, since the header has no door for them', () => {
  for (const pathname of ['/projects', '/projects/reaction-stickers', '/projects/reaction-stickers/some-post', '/projects/unknown-series/post']) {
    assert.deepEqual(lit(pathname), [], pathname);
  }
});

test('other destinations are unchanged', () => {
  assert.deepEqual(lit('/'), []);
  assert.deepEqual(lit('/latest'), ['Blog']);
  assert.deepEqual(lit('/essays'), ['Blog']);
  assert.deepEqual(lit('/queercolumns'), ['Blog']);
  assert.deepEqual(lit('/latest/anything'), ['Blog']);
  assert.deepEqual(lit('/bio'), ['About']);
  assert.equal(isNavItemActive('/', '/', slugs), true);
  assert.equal(isNavItemActive('/', '/writing', slugs), false);
});

test('a path that only shares a prefix with a reading route does not light either destination', () => {
  assert.deepEqual(lit('/writingdesk'), []);
  assert.deepEqual(lit('/bookstore'), []);
  assert.deepEqual(lit('/projects/the-singularity-log-two/post'), []);
});

test('the real project data splits essays and fiction from builds', async () => {
  const hubs = await getAllProjectHubs();
  const reading = readProjectSlugs(hubs);
  assert.ok(reading.fiction.includes('it-takes-a-zoo'));
  for (const slug of ['the-singularity-log', 'queer-columns', 'on-writing']) assert.ok(reading.essays.includes(slug), slug);
  for (const slug of ['reaction-stickers', 'ai-art-experiments']) assert.ok(![...reading.fiction, ...reading.essays].includes(slug), slug);
});

test('the rail asks this helper and is told which series are read', () => {
  const client = readFileSync(path.join(process.cwd(), 'app/components/NavbarClient.tsx'), 'utf8');
  const server = readFileSync(path.join(process.cwd(), 'app/components/Navbar.tsx'), 'utf8');
  assert.match(client, /isNavItemActive\(item\.href, pathname, readProjectSlugs\)/);
  assert.doesNotMatch(client, /pathname\.startsWith\(`\$\{item\.href\}\/`\)/);
  assert.match(server, /readProjectSlugs=\{readProjectSlugs\(projects\)\}/);
});
