import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { loadMarkdownBlog } from './blog';
import { SHELF_NAMES } from '../data/bookshelf';

const bookshelfPage = readFileSync('app/(frontend)/bookshelf/page.tsx', 'utf8');
const welcomePage = readFileSync('app/(frontend)/welcome/page.tsx', 'utf8');

const allLinks = SHELF_NAMES.flatMap((group) => [
  ...group.findMe,
  ...group.lists.flatMap((list) => list.entries.flatMap((entry) => entry.links ?? [])),
]);

test('the shared shelf covers all three pen names', () => {
  assert.deepEqual(SHELF_NAMES.map((group) => group.name), ['As Austen Tucker', 'As Slyford T. Rabbit', 'As Sly Rabbit']);
});

test('fiction, poetry and historical creative links stay on Bookshelf; external essays move to Blog', () => {
  const proseLinks = SHELF_NAMES.flatMap((group) => group.lists.filter((list) => list.heading === 'Essays').flatMap((list) => list.entries.flatMap((entry) => entry.links ?? [])));
  const essayHrefs = new Set(proseLinks.map((link) => link.href));
  for (const link of allLinks) {
    if (essayHrefs.has(link.href)) assert.ok(!bookshelfPage.includes(`href="${link.href}"`), link.href);
    else assert.ok(bookshelfPage.includes(`href="${link.href}"`), link.href);
  }
  assert.match(readFileSync('app/(frontend)/latest/page.tsx', 'utf8'), /SHELF_NAMES.flatMap/);
});

test('every external link on Bookshelf is in the shared data', () => {
  const shelfHrefs = new Set(allLinks.map((link) => link.href));
  const pageHrefs = [...bookshelfPage.matchAll(/<Ext href="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(pageHrefs.length > 10);
  for (const href of pageHrefs) assert.ok(shelfHrefs.has(href), href);
});

test('every shelf link has words, not just an icon', () => {
  for (const link of allLinks) assert.ok(link.label.trim().length > 2, link.href);
});

test('welcome shows the books and the shared shelf in its own labeled section', () => {
  assert.match(welcomePage, /aria-labelledby="welcome-bookshelf-heading"/);
  assert.match(welcomePage, /id="welcome-bookshelf-heading">My bookshelf</);
  assert.match(welcomePage, /BOOKS\.filter/);
  assert.match(welcomePage, /list.heading !== 'Essays'/);
  assert.match(welcomePage, /SHELF_NAMES\.map/);
  assert.match(welcomePage, /href=\{bookPath\(book\)\}/);
});

test('the welcome shelf shows Austen Tucker, not Austen Crowder, in visible text', () => {
  for (const group of SHELF_NAMES) {
    assert.doesNotMatch(group.name, /Crowder/);
    for (const link of group.findMe) assert.doesNotMatch(link.label, /crowder/i);
    for (const list of group.lists) {
      for (const entry of list.entries) {
        assert.doesNotMatch(entry.title, /Crowder/);
        assert.doesNotMatch(entry.detail, /Crowder/);
        for (const link of entry.links ?? []) assert.doesNotMatch(link.label, /crowder/i);
      }
    }
  }
});

test('the Birdo series identifies all three archived installments and the Strong collection', () => {
  const archival = SHELF_NAMES[0].lists.find((list) => list.heading === 'Archival collections');
  const entry = archival?.entries.find((item) => item.title.includes('Birdo'));
  assert.ok(entry);
  const series = loadMarkdownBlog().groups.find((group) => group.slug === 'birdo');
  assert.ok(series);
  assert.deepEqual(series.posts.map((post) => post.slug), ['part-i', 'part-ii', 'part-iii']);
  for (const [index, post] of series.posts.entries()) {
    const href = `/projects/birdo/${post.slug}`;
    assert.equal(entry.links?.[index]?.href, href);
    assert.ok(bookshelfPage.includes(`href="${href}"`));
    assert.equal(post.author, 'Austen Crowder');
    assert.equal(post.date.slice(0, 10), `2009-12-${19 + index}`);
    assert.match(post.markdownBody, /web\.archive\.org\/web\/20091223\d+\/http:\/\/www\.bilerico\.com\/2009\/12\//);
  }
  for (const value of ['120.4257', 'A205.pdf', 'A126.pdf', 'A204.pdf']) {
    assert.ok(entry.detail.includes(value));
    assert.ok(bookshelfPage.includes(value));
  }
  assert.ok(entry.links?.some((link) => link.href.endsWith('#page=13')));
  assert.ok(entry.links?.some((link) => link.href.endsWith('#page=10')));
  assert.match(bookshelfPage, /id="archival-collections"/);
});
