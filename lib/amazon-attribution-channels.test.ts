import assert from 'node:assert/strict';
import test from 'node:test';
import registry from '../data/amazon-attribution-channels.json';
import { channelAmazonHref, previewAmazonHref, websiteAmazonHref, type AmazonPromotionChannel } from './amazon-attribution';
import { tagEmailPublishingLink } from './email-campaign-links';

const channels: AmazonPromotionChannel[] = ['email', 'threads', 'instagram', 'linkedin'];
test('all six eligible editions have 24 distinct issued channel links, separate from website', () => {
  const ids = new Set<string>();
  assert.equal(Object.keys(registry).length, 6);
  for (const [canonical, tags] of Object.entries(registry)) {
    assert.equal(Object.keys(tags).length, 4);
    for (const channel of channels) {
      const tagged = channelAmazonHref(canonical, channel);
      const u = new URL(tagged);
      assert.equal(tagged, tags[channel]);
      assert.equal(u.origin + u.pathname, canonical);
      assert.match(u.searchParams.get('maas') ?? '', /^maas_adg_[0-9A-F]{32}_afap_abs$/);
      assert.equal(u.searchParams.get('ref_'), 'aa_maas');
      assert.equal(u.searchParams.get('tag'), 'maas');
      assert.notEqual(tagged, websiteAmazonHref(canonical));
      ids.add(u.searchParams.get('maas')!);
      assert.equal(channelAmazonHref(tagged, channel), tagged);
      assert.equal(channelAmazonHref(websiteAmazonHref(canonical), channel), tagged);
      assert.equal(previewAmazonHref(tagged), canonical);
      assert.equal(tagEmailPublishingLink(canonical, 'editorial-newsletter', 'fixture'), tags.email);
      assert.equal(tagEmailPublishingLink(tagged, 'analytics-verification', 'fixture'), canonical);
    }
  }
  assert.equal(ids.size, 24);
});
test('unknown destinations and queries are not rewritten', () => {
  for (const href of ['https://www.amazon.com/dp/UNKNOWN', 'https://www.amazon.com/dp/B0HQ8NL2SX?tag=other', 'https://www.amazon.com/dp/B0HQ8NL2SX#x', 'https://www.amazon.com.evil.example/dp/B0HQ8NL2SX', '/subscribe/verify#secret']) {
    assert.equal(channelAmazonHref(href, 'email'), href);
    assert.equal(previewAmazonHref(href), href);
  }
});
