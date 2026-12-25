import test from 'node:test';
import assert from 'node:assert/strict';
import { promoLink } from './promo-link.mjs';

test('matches the existing Threads Friday campaign exactly', () => {
  assert.equal(promoLink('estelles-children', 'threads', 'fri_20261225'),
    'https://www.thearcades.me/books/estelles-children?utm_source=threads&utm_medium=organic_social&utm_campaign=estelles_children&utm_content=fri_20261225');
});

test('uses one public campaign across book and preview destinations', () => {
  for (const destination of ['estelles-children', 'estelles-preview']) {
    const url = new URL(promoLink(destination, 'resend', 'holiday_2026'));
    assert.equal(url.origin, 'https://www.thearcades.me');
    assert.equal(url.searchParams.get('utm_campaign'), 'estelles-children');
    assert.equal(url.searchParams.get('utm_medium'), 'email');
    assert.equal(url.searchParams.get('utm_content'), 'holiday_2026');
  }
});

test('uses the established social and referral channels', () => {
  for (const [source, medium] of [['instagram', 'social'], ['linkedin', 'social'], ['partner', 'referral']]) {
    const url = new URL(promoLink('it-takes-a-zoo', source, 'archive'));
    assert.equal(url.searchParams.get('utm_source'), source);
    assert.equal(url.searchParams.get('utm_medium'), medium);
  }
});

test('rejects private or arbitrary destinations, unknown sources, and malformed labels', () => {
  assert.throws(() => promoLink('https://evil.example/', 'threads', 'post'));
  assert.throws(() => promoLink('__proto__', 'threads', 'post'));
  assert.throws(() => promoLink('estelles-children', 'other', 'post'));
  for (const content of ['reader@example.com', 'name with spaces', 'x'.repeat(65), 'test?secret=1', '']) {
    assert.throws(() => promoLink('estelles-children', 'threads', content));
  }
});
