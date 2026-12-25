import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';

import { BOOKS, HOME_BOOKS, booksByAvailability, booksByReleaseDate, bookStatusLabel, getBook } from '../data/books';
import { bookJsonLd } from './book-schema';
import { websiteAmazonHref } from './amazon-attribution';
import { COLLECTION } from './collection';

test('books sort by stated release date descending, with undated books last', () => {
  const sorted = booksByReleaseDate(BOOKS);
  assert.equal(sorted.length, BOOKS.length);
  assert.deepEqual(sorted.slice(0, 4).map((book) => book.releaseYear), [2028, 2028, 2027, 2027]);
  assert.ok(sorted.indexOf(getBook('estelles-children')!) < sorted.indexOf(getBook('this-is-what-i-do-for-fun')!));
  assert.ok(sorted.indexOf(getBook('the-painted-cat')!) < sorted.indexOf(getBook('bait-and-switch')!));
  assert.ok(sorted.slice(-2).every((book) => !book.releaseYear && !book.releaseDate));
});

test('released books precede upcoming books, with newest releases and nearest upcoming dates first', () => {
  const { released, upcoming } = booksByAvailability(BOOKS);
  assert.deepEqual(released.map((book) => book.slug), [
    'estelles-children', 'this-is-what-i-do-for-fun', 'the-painted-cat', 'bait-and-switch', 'a-fuzzy-place', 'closet-cats',
  ]);
  assert.deepEqual(upcoming.map((book) => book.slug), [
    'the-two-flat-cats', 'it-takes-a-zoo', 'butterfly-exe', 'the-witch-who-sold-the-world',
  ]);
  assert.equal(released.length + upcoming.length, BOOKS.length);
});

test('the eight-story book sells Kindle first and keeps the seven free stories separate', () => {
  const book = getBook('this-is-what-i-do-for-fun')!;
  assert.equal(book.publisher, 'Free Play Publishing');
  assert.equal(book.releaseYear, 2026);
  assert.equal(book.actions[0].label, 'Buy on Kindle · $4.99');
  assert.equal(book.actions[0].href, 'https://www.amazon.com/dp/B0HM8J2Z87');
  assert.equal(book.actions[0].kind, 'purchase');
  assert.equal(book.actions[2].label, 'Read seven stories free');
  assert.equal(book.actions[2].href, '/this-is-what-i-do-for-fun');
  assert.equal(COLLECTION.length, 7);
  assert.ok(!COLLECTION.some((story) => story.slug === 'foxtails'));
  assert.match(book.description, /Eight stories/);
  assert.match(book.description, /Foxtails is only in the book/);
  assert.ok(existsSync(`public${book.coverImage}`));
  assert.equal(HOME_BOOKS[0].coverImage, book.coverImage);
});

test('the user-verified paperback has its ISBN, clean purchase URL and USD offer', () => {
  const book = getBook('this-is-what-i-do-for-fun')!;
  assert.deepEqual(book.paperback, { isbn: '9798160804194', price: '12.99', status: 'available' });
  assert.equal(book.actions[1].label, 'Buy the paperback · $12.99');
  assert.equal(book.actions[1].href, 'https://www.amazon.com/dp/B0HMFDFVNH');
  assert.equal(book.actions[1].external, true);
  const schema = bookJsonLd(book);
  assert.equal(schema.isbn, '9798160804194');
  assert.equal(schema.workExample?.[0].bookFormat, 'https://schema.org/Paperback');
  assert.equal(schema.offers?.length, 2);
  assert.equal(schema.offers[0].price, '4.99');
  assert.equal(schema.offers[0].priceCurrency, 'USD');
  assert.equal(schema.offers[0].url, book.actions[0].href);
  assert.equal(schema.offers[0].itemOffered.bookFormat, 'https://schema.org/EBook');
  assert.equal(schema.offers[1].price, '12.99');
  assert.equal(schema.offers[1].priceCurrency, 'USD');
  assert.equal(schema.offers[1].url, 'https://www.amazon.com/dp/B0HMFDFVNH');
  assert.equal(schema.offers[1].itemOffered.bookFormat, 'https://schema.org/Paperback');
});

test('original Bait and Switch remains available while The Painted Cat is out of circulation', () => {
  const bait = getBook('bait-and-switch')!;
  assert.equal(bait.stage, 'available');
  assert.equal(bait.author, 'Austen Crowder');
  assert.equal(bait.publisher, 'Anthropomorphic Dreams Publishing');
  assert.equal(bait.releaseYear, 2010);
  assert.deepEqual(bait.actions.map((action) => action.href), [
    'https://www.amazon.com/dp/145631890X', 'https://www.amazon.com/dp/B004XD9WZO',
  ]);
  assert.match(bait.editionNote!, /new Free Play Publishing edition is coming in 2027/);
  const painted = getBook('the-painted-cat')!;
  assert.equal(painted.author, 'Austen Crowder');
  assert.equal(painted.releaseYear, 2015);
  assert.equal(bookStatusLabel(painted), 'Out of circulation');
  assert.deepEqual(painted.actions, []);
  assert.equal(bookJsonLd(painted).offers, undefined);
  assert.match(painted.editionNote!, /author’s request/);
  assert.match(painted.editionNote!, /new Free Play Publishing edition is planned for 2027/);
});

test('backlist Kindle prices and author names match the confirmed catalog', () => {
  for (const [slug, author, asin] of [
    ['closet-cats', undefined, 'B0B311T8P1'],
    ['a-fuzzy-place', 'Austen Crowder', 'B00H7K7EYQ'],
  ]) {
    const book = getBook(slug!)!;
    assert.equal(book.author, author);
    assert.equal(book.actions[0].price, '0.99');
    assert.equal(book.actions[0].href, `https://www.amazon.com/dp/${asin}`);
  }
  for (const book of BOOKS.filter((item) => item.stage !== 'available' && !item.actions.some((action) => action.kind === 'purchase' && action.availability === 'preorder'))) {
    assert.equal(bookJsonLd(book).offers, undefined, `${book.slug} must have no sale offers`);
  }
});

test('Estelle’s Children reads as released on November 30, 2026', () => {
  const book = getBook('estelles-children')!;
  assert.equal(book.stage, 'available');
  assert.equal(book.section, 'current');
  assert.equal(book.releaseDate, '2026-11-30');
  assert.equal(book.coverImage, 'https://puhixbchomgvn0ti.public.blob.vercel-storage.com/images/b15b8caee1e94d28ee2cac9ea662f9a2fb0740ea1c3432ad8dea599cc579fddd/estelles-children-approved-cover.webp');
  assert.match(book.coverAlt!, /Cover of Estelle’s Children by Austen Tucker/);
  assert.match(book.coverAlt!, /brown journal/);
  assert.equal(bookJsonLd(book).image, book.coverImage);
  assert.equal(bookStatusLabel(book), '2026 · available now');
  assert.doesNotMatch(book.editionNote!, /preorder|Releases/i);
  assert.equal(bookJsonLd(book).datePublished, '2026-11-30');
});

test('Estelle’s Children sells the ebook as InStock, and preorders still map to PreOrder', () => {
  const book = getBook('estelles-children')!;
  assert.equal(book.actions[0].href, 'https://www.amazon.com/dp/B0HQ8NL2SX');
  assert.equal(book.actions[0].label, 'Buy on Kindle · $4.99');
  assert.equal(book.actions[0].kind, 'purchase');
  assert.equal(book.actions[0].availability, undefined);
  assert.equal(book.actions[1].href, 'https://www.amazon.com/dp/B0HQ8SNBPK');
  assert.equal(book.actions[1].label, 'Buy the paperback · $14.99');
  assert.equal(book.paperback?.price, '14.99');
  const schema = bookJsonLd(book);
  assert.equal(schema.offers?.length, 2);
  assert.equal(schema.offers?.[0].url, 'https://www.amazon.com/dp/B0HQ8NL2SX');
  assert.equal(schema.offers?.[0].price, '4.99');
  assert.equal(schema.offers?.[1].url, 'https://www.amazon.com/dp/B0HQ8SNBPK');
  assert.equal(schema.offers?.[1].price, '14.99');
  assert.ok(schema.offers?.every((offer) => offer.availability === 'https://schema.org/InStock'));
  const preorder = bookJsonLd({ ...book, actions: [{ ...book.actions[0], availability: 'preorder' as const }] });
  assert.equal(preorder.offers?.[0].availability, 'https://schema.org/PreOrder');
  assert.ok(bookJsonLd(getBook('this-is-what-i-do-for-fun')!).offers?.every((offer) => offer.availability === 'https://schema.org/InStock'));
});

test('website Attribution covers six eligible offers and preserves canonical URLs', () => {
  let count = 0;
  for (const book of BOOKS) for (const action of book.actions) {
    const tagged = websiteAmazonHref(action.href);
    if (tagged === action.href) continue;
    assert.equal(action.kind, 'purchase');
    const original = new URL(action.href);
    const destination = new URL(tagged);
    assert.equal(destination.origin, original.origin);
    assert.equal(destination.pathname, original.pathname);
    assert.match(destination.searchParams.get('maas') ?? '', /^maas_adg_[A-F0-9]{32}_afap_abs$/);
    assert.equal(destination.searchParams.get('ref_'), 'aa_maas');
    assert.equal(destination.searchParams.get('tag'), 'maas');
    assert.equal(websiteAmazonHref(tagged), tagged);
    assert.ok(bookJsonLd(book).offers?.some(offer => offer.url === action.href));
    count += 1;
  }
  assert.equal(count, 6);
  for (const url of ['https://www.amazon.com/dp/145631890X', 'https://www.amazon.com/dp/B004XD9WZO', 'https://evil.example/dp/B0HQ8NL2SX', 'https://www.amazon.com/dp/B0HQ8NL2SX?existing=1']) {
    assert.equal(websiteAmazonHref(url), url);
  }
});
