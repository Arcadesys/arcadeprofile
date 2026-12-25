import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file: string) => readFileSync(file, 'utf8');

test('Bookshelf is the canonical fiction hub; the old Read URL redirects to it', () => {
  const shelf = read('app/(frontend)/bookshelf/page.tsx');
  assert.match(shelf, /title: 'Bookshelf'/);
  assert.match(shelf, /<h1>Bookshelf<\/h1>/);
  assert.match(shelf, /canonical: '\/bookshelf'/);
  assert.match(shelf, /shelf\.filter\(\(piece\) => piece.kind === 'fiction'\)/);
  assert.match(shelf, /book.stage === 'available' \|\| book.stage === 'out-of-print'/);
  assert.match(shelf, /href="\/stories"/);
  assert.match(shelf, /href="\/books"/);
  assert.match(shelf, /<BookActions book=\{book\} purchaseOnly \/>/);
  assert.match(shelf, /Full book catalog and forthcoming releases/);
  assert.match(shelf, /Publication history/);
  assert.match(read('app/(frontend)/writing/page.tsx'), /permanentRedirect\('\/bookshelf'\)/);
  assert.match(read('lib/nav-items.ts'), /label: 'Bookshelf', href: '\/bookshelf'/);
});

test('Blog links to essays and columns, and filters fictional series out of its feed', () => {
  const blog = read('app/(frontend)/latest/page.tsx');
  assert.match(blog, /href="\/essays"/);
  assert.match(blog, /href="\/queercolumns"/);
  assert.match(blog, /!fictionGroups.has/);
  assert.match(blog, /shelf\.filter\(\(piece\) => piece.kind === 'essay'\)/);
  assert.match(blog, /id="external-essays"/);
  assert.match(read('app/(frontend)/queercolumns/page.tsx'), /<Link href="\/latest">Blog<\/Link>/);
});
