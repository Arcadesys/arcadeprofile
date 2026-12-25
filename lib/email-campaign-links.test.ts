import assert from 'node:assert/strict';
import test from 'node:test';
import { tagPublicEmailLink, tagPublishedEssayLink } from './email-campaign-links';

test('tag public first-party reading links using canonical host and shared email labels', () => {
  const expected = 'https://www.thearcades.me/books/estelles-children?utm_source=resend&utm_medium=email&utm_campaign=welcome-series&utm_content=day-3';
  for (const url of ['/books/estelles-children', 'https://thearcades.me/books/estelles-children', 'https://www.thearcades.me/books/estelles-children']) {
    assert.equal(tagPublicEmailLink(url, 'welcome-series', 'day-3'), expected);
  }
  assert.equal(tagPublicEmailLink(expected, 'writing-welcome', 'welcome'), expected);
});

test('leave protected, ambiguous, external and already-tagged URLs alone', () => {
  for (const url of ['/subscribe/verify#token', '/api/subscribe/unsubscribe?token=test', '/lead-magnets/carl.pdf', '/books/estelles-children?token=test', '/books/estelles-children#anchor', 'https://www.amazon.com/dp/B0HQ8NL2SX', '//evil.example/books/estelles-children', 'https://www.thearcades.me.evil.example/books/estelles-children', 'https://user@www.thearcades.me/books/estelles-children', '/unlisted-unknown']) {
    assert.equal(tagPublicEmailLink(url, 'welcome-series', 'day-3'), url);
  }
  assert.equal(tagPublicEmailLink('/books/estelles-children', 'welcome-series', 'name@example.com'), '/books/estelles-children');
});

test('explicit publishing route is scoped to exact known essay identity', () => {
  const url = 'https://thearcades.me/projects/arcade-blog/fixture';
  assert.match(tagPublishedEssayLink(url, 'arcade-blog', 'fixture'), /utm_campaign=editorial-newsletter&utm_content=fixture$/);
  assert.match(tagPublishedEssayLink(url, 'arcade-blog', 'fixture', true), /utm_campaign=analytics-verification&utm_content=fixture$/);
  assert.equal(tagPublishedEssayLink(url, 'arcade-blog', 'other'), url);
  assert.equal(tagPublishedEssayLink('https://example.invalid/projects/arcade-blog/fixture', 'arcade-blog', 'fixture'), 'https://example.invalid/projects/arcade-blog/fixture');
});
