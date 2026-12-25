import assert from 'node:assert/strict';
import test from 'node:test';

import { buildPostNewsletterContent } from './newsletter';

test('buildPostNewsletterContent renders Markdown and the canonical essay URL', () => {
  const result = buildPostNewsletterContent({
    title: 'A Small Test',
    slug: 'a-small-test',
    excerpt: 'The excerpt.',
    markdownBody: '## Hello\n\nA **bold** paragraph.',
    group: { slug: 'arcade-blog', title: 'Arcade Blog' },
  }, 'https://thearcades.me');

  assert.match(result.htmlBody, /<h2>Hello<\/h2>/);
  assert.match(result.htmlBody, /<strong>bold<\/strong>/);
  assert.match(result.htmlBody, /https:\/\/www\.thearcades\.me\/projects\/arcade-blog\/a-small-test\?utm_source=resend&amp;utm_medium=email&amp;utm_campaign=editorial-newsletter&amp;utm_content=a-small-test/);
  assert.match(result.textBody, /utm_campaign=editorial-newsletter&utm_content=a-small-test/);
  assert.match(result.textBody, /A bold paragraph\./);
  assert.doesNotMatch(result.htmlBody, /Lexical|Payload/);
});

test('buildPostNewsletterContent prefers a post hero and escapes its alt text', () => {
  const result = buildPostNewsletterContent({
    title: 'Hero',
    slug: 'hero',
    markdownBody: 'Body.',
    hero: { src: '/hero.png', alt: 'A <bright> image' },
    group: { slug: 'arcade-blog', image: '/group.png' },
  }, 'https://thearcades.me');

  assert.match(result.htmlBody, /src="https:\/\/thearcades\.me\/hero\.png"/);
  assert.match(result.htmlBody, /alt="A &lt;bright&gt; image"/);
  assert.doesNotMatch(result.htmlBody, /group\.png/);
});

test('preview email marks eligible links as QA and preserves external and transactional links', () => {
  const result = buildPostNewsletterContent({
    title: 'Preview', slug: 'preview', group: { slug: 'arcade-blog' },
    markdownBody: '[Book](/books/estelles-children) [External](https://www.amazon.com/dp/B0HQ8NL2SX) [Private](/subscribe/verify#secret) [Gift](/lead-magnets/carl.pdf)',
  }, 'https://www.thearcades.me', { preview: true });
  assert.match(result.htmlBody, /https:\/\/www\.thearcades\.me\/books\/estelles-children\?utm_source=resend&amp;utm_medium=email&amp;utm_campaign=analytics-verification&amp;utm_content=preview/);
  assert.match(result.htmlBody, /href="https:\/\/www\.amazon\.com\/dp\/B0HQ8NL2SX"/);
  assert.match(result.htmlBody, /href="\/subscribe\/verify#secret"/);
  assert.match(result.htmlBody, /href="\/lead-magnets\/carl\.pdf"/);
  assert.match(result.textBody, /utm_campaign=analytics-verification/);
});

 test('production newsletter tags direct Amazon links in HTML and plain text', () => {
  const result = buildPostNewsletterContent({ title: 'Book', slug: 'book', group: { slug: 'arcade-blog' }, markdownBody: '[Book](https://www.amazon.com/dp/B0HQ8NL2SX)' }, 'https://www.thearcades.me');
  const expected = 'https://www.amazon.com/dp/B0HQ8NL2SX?maas=maas_adg_3FB55DA2FDB72E01860112FCF7960851_afap_abs&ref_=aa_maas&tag=maas';
  assert.ok(result.htmlBody.includes(expected.replace(/&/g, '&amp;')));
  assert.ok(result.textBody.includes(expected));
});

 test('newsletter reuses already-issued email URLs without double-escaping and previews safely', () => {
  const url = 'https://www.amazon.com/dp/B0HQ8NL2SX?maas=maas_adg_3FB55DA2FDB72E01860112FCF7960851_afap_abs&ref_=aa_maas&tag=maas';
  const post = { title: 'Book', slug: 'book', group: { slug: 'arcade-blog' }, markdownBody: `[Book](${url})` };
  const production = buildPostNewsletterContent(post, 'https://www.thearcades.me');
  assert.ok(production.htmlBody.includes(url.replace(/&/g, '&amp;')));
  assert.ok(production.textBody.includes(url));
  const preview = buildPostNewsletterContent(post, 'https://www.thearcades.me', { preview: true });
  assert.doesNotMatch(preview.htmlBody, /maas_adg_/);
  assert.doesNotMatch(preview.textBody, /maas_adg_/);
  assert.ok(preview.textBody.includes('https://www.amazon.com/dp/B0HQ8NL2SX'));
});
