/**
 * Rendered-HTML SEO contract (#294). Runs against a running build, never the
 * live site: `npm run build && npm start`, then
 * `SEO_BASE_URL=http://localhost:3000 npm run test:seo`. CI does the same.
 * Expected URLs are the production origin because metadata always names it.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { SITE_URL } from '../lib/site-url';
import { COLLECTION } from '../lib/collection';
import { websiteAmazonHref } from '../lib/amazon-attribution';

const htmlPurchaseHref = (href: string) => websiteAmazonHref(href).replace(/&/g, '&amp;');

const BASE = (process.env.SEO_BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

async function get(path: string, redirect: RequestRedirect = 'manual') {
  const response = await fetch(`${BASE}${path}`, { redirect, signal: AbortSignal.timeout(30_000) });
  return { status: response.status, headers: response.headers, body: await response.text() };
}

const all = (source: string, pattern: RegExp) => [...source.matchAll(pattern)].map((match) => match[1]);
const canonicals = (html: string) => all(html, /<link rel="canonical" href="([^"]*)"/g);
const ogUrls = (html: string) => all(html, /<meta property="og:url" content="([^"]*)"/g);
const ogImages = (html: string) => all(html, /<meta property="og:image" content="([^"]*)"/g);
const titles = (html: string) => all(html, /<title>([^<]*)<\/title>/g);
const descriptions = (html: string) => all(html, /<meta name="description" content="([^"]*)"/g);
const robotsMeta = (html: string) => all(html, /<meta name="robots" content="([^"]*)"/g);
function jsonLd(html: string): Array<Record<string, unknown>> {
  return all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map((raw) => JSON.parse(raw));
}

// Representative public routes and their own canonical. The three originals
// also have work copies that point here (map v2, docs/seo/canonical-policy.md).
const PAGES: Array<{ path: string; schema?: string }> = [
  { path: '/' },
  { path: '/welcome' },
  { path: '/contact' },
  { path: '/stories' },
  { path: '/essays' },
  { path: '/bookshelf' },
  { path: '/latest' },
  { path: '/books/this-is-what-i-do-for-fun', schema: 'Book' },
  { path: '/this-is-what-i-do-for-fun', schema: 'CollectionPage' },
  { path: '/this-is-what-i-do-for-fun/carl', schema: 'ShortStory' },
  { path: '/novels/it-takes-a-zoo', schema: 'CollectionPage' },
  { path: '/novels/it-takes-a-zoo/cold-boot', schema: 'Chapter' },
  { path: '/projects/it-takes-a-zoo/the-first-drafts-free', schema: 'BlogPosting' },
  { path: '/projects/the-singularity-log/rabies-capitalism', schema: 'BlogPosting' },
  { path: '/projects/bunch/bunch', schema: 'BlogPosting' },
  { path: '/projects/arcade-blog/four-stages-nobody-tells-you-about', schema: 'BlogPosting' },
  { path: '/projects/the-singularity-log/claude-design-and-the-novel-t', schema: 'BlogPosting' },
];
const expectedUrl = (path: string) => (path === '/' ? SITE_URL : `${SITE_URL}${path}`);

test('the welcome QR destination identifies Austen and offers working public next steps', async () => {
  const { status, body } = await get('/welcome');
  assert.equal(status, 200);
  assert.match(body, /<h1[^>]*>Austen Tucker<\/h1>/);
  assert.match(body, /Builder · Leader · Writer/);
  for (const href of ['https://work.thearcades.me/', 'https://work.thearcades.me/resume', '/books', '/bookshelf', '/latest', '/bio', 'mailto:austen@thearcades.me']) {
    assert.ok(body.includes(`href="${href}"`), `welcome link: ${href}`);
  }
  assert.match(body, />My bookshelf</);
  for (const href of ['/books/estelles-children', 'https://www.goodreads.com/author/show/4509394.Austen_Crowder', 'https://en.wikifur.com/wiki/Sly_Rabbit']) {
    assert.ok(body.includes(`href="${href}"`), `welcome bookshelf link: ${href}`);
  }
});

test('public pages emit one self-canonical, matching og:url, a title, a description and an absolute image', async () => {
  const seenTitles = new Map<string, string>();
  for (const { path } of PAGES) {
    const { status, body } = await get(path);
    assert.equal(status, 200, `${path} status`);
    assert.deepEqual(canonicals(body), [expectedUrl(path)], `${path} canonical`);
    assert.deepEqual(ogUrls(body), [expectedUrl(path)], `${path} og:url`);
    const [title] = titles(body);
    assert.ok(title, `${path} title`);
    assert.ok(!seenTitles.has(title), `${path} repeats the title of ${seenTitles.get(title)}`);
    seenTitles.set(title, path);
    assert.equal(descriptions(body).length, 1, `${path} description`);
    assert.ok(robotsMeta(body).every((value) => !/noindex/i.test(value)), `${path} must stay indexable`);
    const images = ogImages(body);
    assert.ok(images.length >= 1, `${path} og:image`);
    for (const image of images) assert.match(image, /^https:\/\//, `${path} og:image must be absolute HTTPS`);
  }
});

test('query strings and spoofed canonical parameters do not change the canonical', async () => {
  for (const path of ['/stories', '/projects/bunch/bunch']) {
    const { body } = await get(`${path}?utm_source=seo-test&canonical=https%3A%2F%2Fevil.example`);
    assert.deepEqual(canonicals(body), [expectedUrl(path)], path);
  }
});

test('structured data parses and article identity agrees with the canonical', async () => {
  for (const { path, schema } of PAGES) {
    const { body } = await get(path);
    const documents = jsonLd(body);
    assert.ok(documents.some((doc) => doc['@type'] === 'WebSite'), `${path} WebSite`);
    if (!schema) continue;
    const entity = documents.find((doc) => doc['@type'] === schema);
    assert.ok(entity, `${path} ${schema}`);
    if (schema === 'BlogPosting') {
      const main = entity.mainEntityOfPage;
      const id = typeof main === 'string' ? main : (main as Record<string, unknown> | undefined)?.['@id'];
      assert.equal(id, expectedUrl(path), `${path} mainEntityOfPage`);
      assert.ok(typeof entity.datePublished === 'string', `${path} datePublished`);
    }
  }
});

test('the book offers Kindle first and the user-verified paperback second', async () => {
  const { body } = await get('/books/this-is-what-i-do-for-fun');
  const book = jsonLd(body).find((entity) => entity['@type'] === 'Book');
  assert.ok(book);
  assert.equal(book.isbn, '9798160804194');
  const offers = book.offers as Array<Record<string, unknown>>;
  assert.equal(offers.length, 2);
  assert.equal(offers[0].url, 'https://www.amazon.com/dp/B0HM8J2Z87');
  assert.equal(offers[0].price, '4.99');
  assert.equal(offers[0].priceCurrency, 'USD');
  assert.equal(offers[1].url, 'https://www.amazon.com/dp/B0HMFDFVNH');
  assert.equal(offers[1].price, '12.99');
  assert.equal(offers[1].priceCurrency, 'USD');
  assert.doesNotMatch(body, /Paperback coming soon/);
  assert.ok(body.indexOf('Buy on Kindle') < body.indexOf('Buy the paperback'));
  assert.ok(body.indexOf('Buy the paperback') < body.indexOf('Read seven stories free'));
  assert.ok(body.indexOf('Buy on Kindle') < body.indexOf('Read seven stories free'));
});

test('the collection has seven reading links and a book-only Foxtails card', async () => {
  const { body } = await get('/this-is-what-i-do-for-fun');
  assert.match(body, /Seven of the eight stories are free/);
  assert.match(body, /Buy on Kindle/);
  assert.match(body, /<h2>Foxtails<\/h2>/);
  assert.doesNotMatch(body, /href="[^\"]*\/foxtails(?:\/|\")/);
  const textMarkup = body.replaceAll('<!-- -->', '');
  for (const story of COLLECTION) assert.ok(textMarkup.includes(`Read ${story.title}`));
});

test('every free story points to the book above the story and before newsletter signup', async () => {
  for (const story of COLLECTION) {
    const { status, body } = await get(`/this-is-what-i-do-for-fun/${story.slug}`);
    assert.equal(status, 200);
    assert.match(body, /From the collection/);
    assert.match(body, /href="\/books\/this-is-what-i-do-for-fun">Buy<\/a>/);
    assert.ok(body.includes(`href="${htmlPurchaseHref('https://www.amazon.com/dp/B0HM8J2Z87')}"`));
    assert.ok(body.includes(`href="${htmlPurchaseHref('https://www.amazon.com/dp/B0HMFDFVNH')}"`));
    assert.doesNotMatch(body, /Paperback coming soon/);
    assert.ok(body.indexOf('id="story-book-heading"') < body.indexOf('id="end-of-piece-subscribe-heading"'));
    assert.doesNotMatch(body, /All seven stories/);
  }
});

test('the default share card is served as an image', async () => {
  const { status, headers } = await get('/social-card');
  assert.equal(status, 200);
  assert.match(headers.get('content-type') ?? '', /^image\//);
});

test('sitemap lists only production-origin public URLs and keeps the intended exclusions', async () => {
  const { status, body } = await get('/sitemap.xml');
  assert.equal(status, 200);
  // The bare origin and its trailing-slash form are the same URL.
  const urls = all(body, /<loc>([^<]*)<\/loc>/g).map((url) => (url === `${SITE_URL}/` ? SITE_URL : url));
  assert.ok(urls.length > 20, 'expected a full sitemap');
  for (const url of urls) assert.ok(url === SITE_URL || url.startsWith(`${SITE_URL}/`), `${url} has the wrong origin`);
  for (const { path } of PAGES) assert.ok(urls.includes(expectedUrl(path)), `${path} missing from sitemap`);
  assert.ok(!urls.some((url) => url.endsWith('/resume')), 'the résumé moved to work.thearcades.me');
  assert.ok(!urls.some((url) => /\/(preview|admin|api|drafts)\b/.test(url)), 'private routes leaked into the sitemap');
});

test('robots.txt keeps its exclusions and points at the sitemap', async () => {
  const { status, body } = await get('/robots.txt');
  assert.equal(status, 200);
  for (const rule of ['Disallow: /preview/', 'Disallow: /admin/', 'Disallow: /api/']) assert.ok(body.includes(rule), rule);
  assert.ok(body.includes(`Sitemap: ${SITE_URL}/sitemap.xml`));
});

test('retired résumé routes redirect permanently and missing pages 404', async () => {
  const resume = await get('/resume');
  assert.equal(resume.status, 308);
  assert.equal(resume.headers.get('location'), 'https://work.thearcades.me/resume');
  const pdf = await get('/resume/pdf');
  assert.equal(pdf.status, 308);
  assert.equal(pdf.headers.get('location'), 'https://work.thearcades.me/resume.pdf');
  assert.equal((await get('/definitely-not-a-real-page-seo-test')).status, 404);
});


test('the homepage opens with Estelle, a format chooser and one local Broomsticks signup', async () => {
  const { status, body } = await get('/');
  assert.equal(status, 200);
  const main = body.match(/<main id="arcades-home"[^>]*>[\s\S]*?<\/main>/)?.[0];
  assert.ok(main, 'homepage main content');
  const hero = main.match(/^<main[^>]*>\s*<header[^>]*>([\s\S]*?)<\/header>/)?.[1];
  assert.ok(hero);
  assert.match(hero, /<h1[^>]*id="estelle-release-heading"[^>]*>Estelle(?:&#x27;|')s Children<\/h1>/);
  assert.match(hero, /<img[^>]+alt="Cover of Estelle’s Children by Austen Tucker:/);
  const editions = hero;
  assert.doesNotMatch(hero, /<details/, 'both prices show without a click');
  assert.match(hero, /Buy on Kindle · \$4\.99/);
  assert.match(hero, /Buy the paperback · \$14\.99/);
  for (const destination of ['amazon_kindle', 'amazon_paperback']) {
    assert.ok(editions.includes(`data-analytics-destination="${destination}"`), `tracked ${destination}`);
  }
  assert.equal((editions.match(/data-analytics-placement="home_estelle"/g) ?? []).length, 2);
  assert.match(hero, /href="#home-signup-heading"[^>]*data-analytics-placement="home_sample"/);
  assert.ok(hero.includes('href="/books/estelles-children"'));
  assert.doesNotMatch(hero, /href="\/(start|latest)"/);
  const signup = main.match(/<section[^>]*aria-labelledby="home-signup-heading"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(signup);
  assert.match(signup, /<h2[^>]*id="home-signup-heading"/);
  assert.match(signup, /<input[^>]*type="email"/);
  assert.match(signup, /<button[^>]*type="submit"[^>]*>Get Broomsticks free<\/button>/);
  assert.equal((main.match(/<form\b/g) ?? []).length, 1);
  assert.match(descriptions(body)[0], /Broomsticks/);
  assert.doesNotMatch(main, /Get Carl free|\/lead-magnets\/broomsticks/i);
  for (const id of ['home-author-heading', 'home-entry-paths-heading', 'recent-heading']) {
    assert.ok(main.indexOf(signup) < main.indexOf(`id="${id}"`), `signup before ${id}`);
  }
  assert.ok(main.includes('href="/bookshelf"'), 'Bookshelf remains discoverable');
});

test('the author bio and related essays lead readers to the Estelle edition chooser', async () => {
  const book = 'href="/books/estelles-children"';
  const bio = await get('/bio');
  assert.equal(bio.status, 200);
  assert.deepEqual(canonicals(bio.body), [expectedUrl('/bio')]);
  const [description] = descriptions(bio.body);
  assert.match(description, /Estelle(?:&#x27;|')s Children/);
  assert.ok(bio.body.includes(`property="og:description" content="${description}"`));
  assert.ok(bio.body.includes(`name="twitter:description" content="${description}"`));
  const sections = all(bio.body, /<section\b[^>]*>([\s\S]*?)<\/section>/g);
  for (const heading of ['Writer', 'Bibliography']) {
    const section = sections.find((content) => content.includes(`>${heading}</h2>`));
    assert.ok(section?.includes(book), heading);
  }

  for (const essay of [
    'on-writing/novel-writing-is-just-engineering-with-more-steps',
    'on-writing/the-dream-space',
    'queer-columns/the-safe-door',
    'pride-essays/wicked-little-town',
    'arcade-blog/communities-are-magic-spells-and-spells-can-be-broken',
    'the-singularity-log/after-scarcity',
  ]) {
    const { status, body } = await get(`/projects/${essay}`);
    assert.equal(status, 200, essay);
    const article = body.match(/<article\b[^>]*>([\s\S]*?)<\/article>/)?.[1];
    assert.ok(article && article.includes(book), essay);
    assert.doesNotMatch(article, /amazon\.com\/s\?/, essay);
  }
});

test('Estelle’s Children shows the cover and buy link on each entry point with accurate release metadata', async () => {
  const buyUrl = 'https://www.amazon.com/dp/B0HQ8NL2SX';
  for (const path of ['/', '/books', '/books/estelles-children', '/novels/estelles-children']) {
    const { status, body } = await get(path);
    assert.equal(status, 200);
    assert.ok(!/preorder|Releases November 30/i.test(body), `${path} must not read as a preorder`);
    if (path !== '/books') {
      assert.ok(body.includes('Magic is real, and it belongs to the dolls.'), `${path} approved hook`);
      if (path !== '/') assert.ok(body.includes('Then Glitter decides magic should belong to everyone.'), `${path} approved synopsis`);
      else assert.ok(body.includes('For every trans kid who finds Lady Estelle Extravaganza'), 'homepage approved short synopsis');
      assert.match(body, /<img[^>]+alt="Cover of Estelle’s Children by Austen Tucker:/);
      assert.ok(body.includes('estelles-children-approved-cover.webp'), `${path} approved cover`);
      assert.ok(!body.includes('228474b0414dc1feaebb962b008679b8d100548db8d396725aa92a2496a9baa9'), `${path} must not show the superseded cover`);
    }
    for (const url of [
      buyUrl,
      'https://www.amazon.com/dp/B0HQ8SNBPK',
      'https://www.goodreads.com/book/show/263161931-estelle-s-children',
      'https://app.thestorygraph.com/books/91529299-4565-4a1c-a76f-693db3f4075b/editions',
      path === '/' ? '#home-signup-heading' : '/novels/estelles-children#opening-heading',
    ]) assert.ok(body.includes(`href="${htmlPurchaseHref(url)}"`), `${path} should link to ${url}`);
    assert.ok(body.includes(path === '/' ? 'Get Broomsticks free' : 'Get Broomsticks free by email'));
  }
  const { body } = await get('/books/estelles-children');
  assert.ok(body.includes('Adult fantasy'));
  assert.ok(body.includes('November 30, 2026'));
  assert.ok(body.includes('Kindle · 263 pages'));
  assert.ok(body.includes('Paperback · 316 pages'));
  assert.ok(body.includes('Paperback ISBN 9798167387140'));
  const book = jsonLd(body).find((entity) => entity['@type'] === 'Book');
  assert.ok(book);
  assert.equal(book.datePublished, '2026-11-30');
  assert.match(String(book.image), /^https:\/\/puhixbchomgvn0ti\.public\.blob\.vercel-storage\.com\/images\//);
  const offers = book.offers as Array<Record<string, unknown>>;
  assert.equal(offers.length, 2);
  assert.equal(offers[0].url, buyUrl);
  assert.equal(offers[1].url, 'https://www.amazon.com/dp/B0HQ8SNBPK');
  assert.ok(offers.every((offer) => offer.availability === 'https://schema.org/InStock'));
  assert.deepEqual(canonicals(body), [`${SITE_URL}/books/estelles-children`]);
});


test('legacy Read URL redirects and Bookshelf and Blog have distinct contents', async () => {
  const legacy = await get('/writing');
  assert.equal(legacy.status, 308);
  assert.match(legacy.headers.get('location') ?? '', /\/bookshelf$/);
  const shelf = await get('/bookshelf');
  const blog = await get('/latest');
  assert.match(shelf.body, /<h1[^>]*>Bookshelf<\/h1>/);
  assert.ok(shelf.body.includes('href="/this-is-what-i-do-for-fun/carl"'));
  assert.ok(blog.body.includes('href="/queercolumns"'));
  assert.ok(blog.body.includes('href="/essays"'));
});


test('the main menu has one fiction destination, and the secondary book catalog remains reachable', async () => {
  const shelf = await get('/bookshelf');
  const menu = shelf.body.match(/<ul[^>]*id="main-nav-links"[^>]*>[\s\S]*?<\/ul>/)?.[0] ?? '';
  assert.ok(menu.includes('href="/bookshelf"'));
  assert.ok(menu.includes('href="/latest"'));
  assert.ok(menu.includes('href="/bio"'));
  assert.ok(menu.includes('href="/contact"'));
  assert.ok(!menu.includes('href="/books"'));
  assert.ok(shelf.body.includes('href="/books"'));
  assert.ok(shelf.body.includes('https://www.amazon.com/dp/B0HQ8NL2SX'));
  const catalog = await get('/books');
  assert.equal(catalog.status, 200);
  assert.match(catalog.body, /href="\/bookshelf"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/bookshelf"/);
});


test('footer keeps three ecosystem destinations and the newsletter signup', async () => {
  const { status, body } = await get('/bookshelf');
  assert.equal(status, 200);
  const footer = body.match(/<nav[^>]*aria-label="Footer"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? '';
  const links = all(footer, /<a[^>]*href="([^"]+)"/g);
  assert.equal(links.length, 3);
  assert.ok(links.some((href) => href.startsWith('https://work.thearcades.me/')));
  assert.ok(links.includes('https://freeplaypublishing.com'));
  assert.ok(links.includes('/feed.xml'));
  assert.ok(footer.includes('Free Play Publishing'));
  assert.ok(body.includes('Get new writing by email'));
});

test('retired installments lead directly to public editions and preserve campaign tags', async () => {
  for (const [source, target] of [
    ['/projects/it-takes-a-zoo/goodgirl-tv-3-the-fox', '/novels/it-takes-a-zoo/goodgirl-tv'],
    ['/blog/cold-boot-2-dinner', '/novels/it-takes-a-zoo/cold-boot'],
    ['/projects/parts-of-the-whole', '/this-is-what-i-do-for-fun/parts-of-the-whole'],
    ['/projects/short-stories/our-hope-chest-2-coney-beach', '/this-is-what-i-do-for-fun/our-hope-chest'],
  ]) {
    const { status, headers } = await get(source + '?utm_source=reader');
    assert.equal(status, 308);
    const url = new URL(headers.get('location')!, BASE);
    assert.equal(url.pathname, target);
    assert.equal(url.searchParams.get('utm_source'), 'reader');
    const page = await get(target);
    assert.equal(page.status, 200);
    assert.deepEqual(canonicals(page.body), [SITE_URL + target]);
  }
  assert.equal((await get('/projects/it-takes-a-zoo/cold-boot-unpublished')).status, 404);
});

test('the Kindle listing names the published author without changing the book canonical', async () => {
  const path = '/books/a-fuzzy-place';
  const { body } = await get(path);
  assert.match(titles(body)[0], /A Fuzzy Place.*Austen Crowder/);
  assert.match(descriptions(body)[0], /Austen Crowder on Kindle/);
  assert.deepEqual(canonicals(body), [SITE_URL + path]);
});

test('book recommendations offer sharing while keeping campaign tags out of canonical URLs', async () => {
  const { body } = await get('/books/estelles-children?utm_source=example');
  assert.match(body, /Share this book/);
  assert.deepEqual(canonicals(body), [SITE_URL + '/books/estelles-children']);
});
