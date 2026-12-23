import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

import { GET } from '@/app/(frontend)/novels/it-takes-a-zoo/complete/pdf/route';
import assets from '@/data/zoo-collection-assets.json';
import { zooCompleteEditionHash, zooCompleteEditionSource } from './zoo-complete-edition';

test('the complete edition manifest describes the deterministic compiled PDF', async () => {
  assert.equal(assets.completeEdition.url, '/editions/it-takes-a-zoo-complete.pdf');
  assert.equal(assets.completeEdition.chapterCount, 13);
  assert.match(assets.completeEdition.sha256, /^[a-f0-9]{64}$/);
  const pdf = await readFile(path.join(process.cwd(), 'public', 'editions', 'it-takes-a-zoo-complete.pdf'));
  assert.equal(pdf.byteLength, assets.completeEdition.bytes);
  assert.equal(createHash('sha256').update(pdf).digest('hex'), assets.completeEdition.sha256);
  // This hashes the current reader compilation, not the separately pinned complete PDF.
  // New reader chapters do not republish the existing combined edition.
  assert.equal(zooCompleteEditionHash(), 'f3a625aa63a133b4b223188bcb945915b7202d58b363d1acbed0c86910107905');
  assert.match(zooCompleteEditionSource(), /"cold-boot"[\s\S]*"gallery-view"[\s\S]*"permissions"[\s\S]*"goodgirl-tv"[\s\S]*"soft-reset"[\s\S]*"open-port"[\s\S]*"failover"[\s\S]*"follower-count"[\s\S]*"kernel-panic"[\s\S]*"uplink"[\s\S]*"sleep-cycles"[\s\S]*"milspec"[\s\S]*"signal-chain"/);
  assert.doesNotMatch(zooCompleteEditionSource(), /It takes a Zoo to raise a child,/);
});

test('the complete edition attachment is cacheable, canonical, and noindex', async () => {
  const pdf = await readFile(path.join(process.cwd(), 'public', 'editions', 'it-takes-a-zoo-complete.pdf'));
  const response = await GET(new Request('https://example.test/novels/it-takes-a-zoo/complete/pdf'));
  const etag = `"${assets.completeEdition.sha256}"`;
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/pdf');
  assert.equal(response.headers.get('content-disposition'), 'attachment; filename="it-takes-a-zoo-complete.pdf"');
  assert.equal(response.headers.get('etag'), etag);
  assert.match(response.headers.get('link') ?? '', /<https:\/\/www\.thearcades\.me\/novels\/it-takes-a-zoo>; rel="canonical"/);
  assert.equal(response.headers.get('x-robots-tag'), 'noindex');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), pdf);

  const notModified = await GET(new Request('https://example.test/novels/it-takes-a-zoo/complete/pdf', { headers: { 'if-none-match': etag } }));
  assert.equal(notModified.status, 304);
  assert.equal(notModified.headers.get('etag'), etag);
  assert.equal(notModified.headers.get('x-robots-tag'), 'noindex');
});
