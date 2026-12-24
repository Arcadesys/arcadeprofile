import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';

import { ZOO_CHAPTERS, ZOO_HERO, zooChapterToEditorialPiece } from './zoo-collection';

test('the collection contains the thirteen published chapter editions in order', () => {
  assert.deepEqual(ZOO_CHAPTERS.map(({ title, slug, order }) => ({ title, slug, order })), [
    { title: 'Cold Boot', slug: 'cold-boot', order: 1 },
    { title: 'Gallery View', slug: 'gallery-view', order: 2 },
    { title: 'Permissions', slug: 'permissions', order: 3 },
    { title: 'Goodgirl.tv', slug: 'goodgirl-tv', order: 4 },
    { title: 'Soft Reset', slug: 'soft-reset', order: 5 },
    { title: 'Open Port', slug: 'open-port', order: 6 },
    { title: 'Failover', slug: 'failover', order: 7 },
    { title: 'Follower Count', slug: 'follower-count', order: 8 },
    { title: 'Kernel Panic', slug: 'kernel-panic', order: 9 },
    { title: 'Uplink', slug: 'uplink', order: 10 },
    { title: 'Sleep Cycles', slug: 'sleep-cycles', order: 11 },
    { title: 'MilSpec', slug: 'milspec', order: 12 },
    { title: 'Signal Chain', slug: 'signal-chain', order: 13 },
  ]);
});

test('chapter Markdown is full web text without planning notes or the separate poem', () => {
  for (const chapter of ZOO_CHAPTERS) {
    assert.ok(chapter.wordCount > 1000, `${chapter.title} should contain full chapter text`);
    assert.doesNotMatch(chapter.markdown, /^# (?!#)/m);
    assert.doesNotMatch(chapter.markdown, /<!--|<claude>/i);
    assert.doesNotMatch(chapter.markdown, /It takes a Zoo to raise a child,/);
    assert.match(chapter.pdfUrl, /^(https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\/|\/editions\/(?:follower-count|kernel-panic|uplink|sleep-cycles|milspec|signal-chain)-[a-f0-9]{12}\.pdf$)/);
    assert.match(chapter.pdfSha256, /^[a-f0-9]{64}$/);
  }
  assert.match(ZOO_CHAPTERS[1].markdown, /collections\/it-takes-a-zoo\/gallery-view-artwork/);
  const failover = ZOO_CHAPTERS[6];
  assert.match(failover.markdown, /^## Kat\n\nThe kitten was on our doorstep/);
  assert.match(failover.markdown, /I stayed awake, listening to the monitors count for all three of us\.$/);
});

test('the approved hero and PDF route contract are complete', () => {
  const cover = fs.readFileSync(new URL(`../public${ZOO_HERO.url}`, import.meta.url));
  assert.equal(ZOO_HERO.width, 1024);
  assert.equal(ZOO_HERO.height, 1536);
  assert.equal(ZOO_HERO.bytes, cover.byteLength);
  assert.equal(ZOO_HERO.sha256, createHash('sha256').update(cover).digest('hex'));
  assert.match(ZOO_HERO.alt, /cyan.*orange/i);
  const piece = zooChapterToEditorialPiece(ZOO_CHAPTERS[0]);
  assert.equal(piece.pdfOverrideUrl, ZOO_CHAPTERS[0].pdfUrl);
  assert.equal(piece.canonicalPath, '/novels/it-takes-a-zoo/cold-boot');
  assert.equal(piece.pdfPath, '/novels/it-takes-a-zoo/cold-boot/pdf');
  assert.ok(piece.blocks.length > 10);
});

test('the separate opening poem remains linked outside the published chapter edition', () => {
  const landing = fs.readFileSync(new URL('../app/(frontend)/novels/it-takes-a-zoo/page.tsx', import.meta.url), 'utf8');
  assert.match(landing, /Read the opening poem/);
  assert.match(landing, /it-takes-a-zoo-to-raise-the-child/);
});

test('Kernel Panic pairs the chapter-specific cover with its downloadable edition', () => {
  const chapter = ZOO_CHAPTERS[8];
  const piece = zooChapterToEditorialPiece(chapter);
  assert.equal(piece.image?.src, '/images/books/kernel-panic.webp');
  assert.match(piece.image?.alt ?? '', /Geoff, Jamie, and CeeCee/);
  assert.ok(fs.existsSync(`public${piece.image?.src}`));
  const pdf = fs.readFileSync(`public${chapter.pdfUrl}`);
  assert.equal(createHash('sha256').update(pdf).digest('hex'), chapter.pdfSha256);
});

test('the closing chapters pair their own covers with exact downloadable editions', () => {
  for (const chapter of ZOO_CHAPTERS.slice(9)) {
    assert.equal(chapter.cover?.url, `/images/books/${chapter.slug}.webp`);
    assert.ok(fs.existsSync(`public${chapter.cover.url}`));
    const pdf = fs.readFileSync(`public${chapter.pdfUrl}`);
    assert.equal(createHash('sha256').update(pdf).digest('hex'), chapter.pdfSha256);
  }
  assert.match(ZOO_CHAPTERS[12].markdown, /She kept her other hand on the bird\.$/);
});

test('Follower Count has the current opening, final scene and an exact downloadable PDF', () => {
  const chapter = ZOO_CHAPTERS[7];
  assert.match(chapter.markdown, /^## Vivian\n\nI had been polishing/);
  assert.match(chapter.markdown, /Here\. How bad is it\?/);
  assert.match(chapter.markdown, /The old guest routes were accepting connections on both clusters/);
  const bytes = fs.readFileSync(`public${chapter.pdfUrl}`);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), chapter.pdfSha256);
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
});

test('each Zoo chapter has its own numbered series cover in the reader and editorial metadata', () => {
  for (const chapter of ZOO_CHAPTERS) {
    const { url, alt, width, height } = chapter.cover;
    assert.equal(url, `/images/books/${chapter.slug}.webp`);
    assert.ok(alt.startsWith(`${chapter.title} by Austen Tucker.`));
    assert.deepEqual([width, height], [992, 1587]);
    assert.ok(fs.existsSync(`public${url}`));
    assert.deepEqual(zooChapterToEditorialPiece(chapter).image, { src: url, alt });
  }
});
