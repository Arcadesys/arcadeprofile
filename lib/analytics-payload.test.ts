import assert from 'node:assert/strict';
import test from 'node:test';
import { CREATIVE_ORIGINALS_WITH_WORK_COPIES } from './post-canonical-originals.fixture';
import { sanitizeAnalyticsPayload, sanitizeEntryContext, sanitizeReaderProperties } from './analytics-payload';
import { readAnalyticsSession } from './analytics-session';
import { websiteAmazonHref } from './amazon-attribution';

const id = '9e833036-9f38-44d9-9d26-3d9c1b332f94';
const site = 'https://www.thearcades.me';
const payload = (event = '$pageview', properties: Record<string, unknown> = {}) => ({ event, distinct_id: id, properties: { $current_url: `${site}/stories?email=secret#token`, ...properties } });
const reader = { canonicalId: '/novels/it-takes-a-zoo/cold-boot', contentType: 'chapter', placement: 'reader-body', destination: 'none' };

test('receipt metadata is a complete bounded ISO/UUID tuple; provider-reserved fields cannot be injected', () => {
  const now = new Date().toISOString();
  const safe = { ...payload(), uuid: id, timestamp: now };
  assert.equal(sanitizeAnalyticsPayload(safe, 'sitewide')?.timestamp, now);
  assert.equal(sanitizeAnalyticsPayload(safe, 'sitewide')?.uuid, id);
  for (const patch of [{ uuid: 'email@example.com' }, { timestamp: 'secret' }, { timestamp: '2026-02-30T00:00:00.000Z' }, { timestamp: new Date(Date.now() - 6 * 60_000).toISOString() }, { timestamp: undefined }, { uuid: undefined }]) assert.equal(sanitizeAnalyticsPayload({ ...safe, ...patch }, 'sitewide'), null);
  const result = sanitizeAnalyticsPayload(payload('$pageview', { $device_type: 'Desktop', $referring_domain: 'forged', $initial_referring_domain: 'private', $set_once: { private: true }, $referrer: 'https://google.com/path?email=private#token' }), 'sitewide');
  assert.equal(result?.properties.$device_type, undefined);
  assert.equal(result?.properties.$referring_domain, 'google.com');
  assert.equal(result?.properties.$initial_referring_domain, undefined);
  assert.equal(result?.properties.$set_once, undefined);
});

test('pageleave requires original page/session and bounded metrics; arbitrary fields never survive', () => {
  const fields = { $pageview_id: id, $session_id: readAnalyticsSession(null, 'session').session.id,
    $prev_pageview_duration: 12.5, visible_seconds: 5, lifecycle_reason: 'pagehide',
    $prev_pageview_pathname: '/subscribe/verify', email: 'private@example.com' };
  const result = sanitizeAnalyticsPayload(payload('$pageleave', fields), 'sitewide');
  assert.equal(result?.properties.$prev_pageview_pathname, '/stories');
  assert.equal(result?.properties.email, undefined);
  for (const patch of [{ $pageview_id: 'forged' }, { $session_id: id }, { visible_seconds: 13 }, { visible_seconds: -1 }, { visible_seconds: 0.5 }, { $prev_pageview_duration: Infinity }, { $prev_pageview_duration: 1800 }, { lifecycle_reason: 'private text' }]) assert.equal(sanitizeAnalyticsPayload(payload('$pageleave', { ...fields, ...patch }), 'sitewide'), null);
});

test('homepage reading placements survive only on public internal links from home', () => {
  for (const placement of ['home_sample', 'home_shelf', 'home_browse']) {
    const fields = { $current_url: `${site}/?private#token`, placement, href: '/stories?email=private#token', label: 'private text' };
    const result = sanitizeAnalyticsPayload(payload('site link clicked', fields), 'sitewide');
    assert.equal(result?.properties.placement, placement);
    assert.equal(result?.properties.conversion_stage, 'reading_navigation_intent');
    assert.equal(result?.properties.href, '/stories'); assert.equal(result?.properties.label, undefined);
    for (const patch of [{ $current_url: `${site}/stories` }, { href: '/subscribe/verify#secret' }, { href: 'https://evil.test/private' }, { placement: 'private@example.com' }]) assert.equal(sanitizeAnalyticsPayload(payload('site link clicked', { ...fields, ...patch }), 'sitewide')?.properties.placement, undefined);
  }
});

test('engagement requires matching public content and bounded metrics; QA labels survive', () => {
  const fields = { ...reader, $current_url: `${site}${reader.canonicalId}?utm_campaign=analytics-verification`, active_seconds: 30, depth_percent: 50, engagement_checkpoint: '30s', engagement_version: 'forged', utm_campaign: 'analytics-verification', email: 'private@example.com' };
  const result = sanitizeAnalyticsPayload(payload('reading-engagement', fields), 'sitewide');
  assert.equal(result?.properties.active_seconds, 30); assert.equal(result?.properties.engagement_version, 'visible_active_v1');
  assert.equal(result?.properties.utm_campaign, 'analytics-verification'); assert.equal(result?.properties.email, undefined);
  for (const patch of [{ active_seconds: -1 }, { depth_percent: 99 }, { engagement_checkpoint: 'unknown' }, { canonicalId: '/stories' }]) assert.equal(sanitizeAnalyticsPayload(payload('reading-engagement', { ...fields, ...patch }), 'sitewide'), null);
});

test('résumé/contact intent enrich existing link receipts without forwarding addresses; signup remains a request stage', () => {
  const contact = sanitizeAnalyticsPayload(payload('site link clicked', { link_kind: 'contact', href: 'mailto:private@example.com?body=private', email: 'private' }), 'sitewide');
  assert.deepEqual(Object.fromEntries(Object.entries(contact!.properties).filter(([key]) => ['link_kind', 'conversion_stage', 'href', 'destination_host'].includes(key))), { link_kind: 'contact', conversion_stage: 'contact_intent' });
  for (const kind of ['resume', 'resume_pdf']) {
    const result = sanitizeAnalyticsPayload(payload('site link clicked', { link_kind: 'external', destination_host: 'work.thearcades.me', destination_kind: kind }), 'sitewide');
    assert.equal(result?.properties.conversion_stage, kind === 'resume' ? 'resume_navigation_intent' : 'resume_download_intent');
  }
  assert.equal(sanitizeAnalyticsPayload(payload('site link clicked', { destination_host: 'evil.test', destination_kind: 'resume_pdf' }), 'sitewide')?.properties.conversion_stage, undefined);
  for (const [name, stage] of [['signup request submitted', 'request_intent'], ['signup request failed', 'request_failed'], ['signup confirmation requested', 'verification_request_accepted']]) assert.equal(sanitizeAnalyticsPayload(payload(name, { ...reader, conversion_stage: 'active_subscription' }), 'sitewide')?.properties.conversion_stage, stage);
});

test('event allowlist and UUID shape reject arbitrary or malformed submissions', () => {
  for (const value of [null, [], 'secret', 42, {}, payload('unknown'), { ...payload(), distinct_id: 'private@example.com' }, { ...payload(), properties: [] }]) assert.equal(sanitizeAnalyticsPayload(value, 'sitewide'), null);
});

test('shared context strips arbitrary properties, person updates, full URLs and unsafe entry data', () => {
  const result = sanitizeAnalyticsPayload(payload('$pageview', {
    email: 'private@example.com', $set: { email: 'private@example.com' }, $identify: true, $raw_user_agent: 'forged',
    landing_page: '/subscribe/verify', $referrer: 'https://example.com/private?email=secret#token', referring_domain: 'forged',
    utm_source: 'THEARCADES', utm_campaign: 'professional_handoff', utm_content: 'home_header', utm_term: 'email@example.com',
    $session_id: id, $window_id: id,
  }), 'sitewide');
  assert.ok(result);
  assert.deepEqual(result.properties, {
    $referrer: 'https://example.com', referring_domain: 'example.com', $referring_domain: 'example.com', utm_source: 'thearcades', utm_campaign: 'professional_handoff', utm_content: 'home_header',
    pathname: '/stories', $pathname: '/stories', $host: 'www.thearcades.me', $current_url: `${site}/stories`, hostname: 'www.thearcades.me', analytics_surface: 'sitewide', $session_id: id, $window_id: id, session_model: 'legacy_v1',
  });
  for (const content of ['home_header', 'home_entry', 'start_entry']) assert.equal(sanitizeEntryContext({ utm_campaign: 'professional_handoff', utm_content: content }).utm_content, content);
  for (const value of [null, [], 'secret', { landing_page: '/unknown', $session_id: 'forged', utm_source: 'a'.repeat(65), $referrer: 'javascript:secret' }]) assert.deepEqual(sanitizeEntryContext(value), {});
});

test('claimed context cannot override production origin/public page validation', () => {
  for (const properties of [{ $current_url: 'https://preview.vercel.app/stories' }, { $current_url: `${site}/subscribe/verify#token` }, { $current_url: `${site}/unknown` }, { $current_url: `https://user:pass@www.thearcades.me/stories` }, { hostname: 'preview.vercel.app' }, { $host: 'evil.test' }, { pathname: '/mff' }, { $pathname: '/subscribe/unsubscribe' }]) assert.equal(sanitizeAnalyticsPayload(payload('$pageview', properties), 'sitewide'), null);
});

test('all reader events preserve canonical identity, trigger names and safe destination', () => {
  for (const event of ['reading-start', 'end-reached', 'onward-reading', 'resume-click', 'signup confirmation requested']) {
    const result = sanitizeAnalyticsPayload(payload(event, { ...reader, destination: '/stories?email=secret#token' }), 'sitewide');
    assert.ok(result); assert.equal(result.event, event); assert.equal(result.properties.canonicalId, reader.canonicalId); assert.equal(result.properties.destination, '/stories');
  }
  assert.equal(sanitizeReaderProperties({ ...reader, canonicalId: '/unknown' }), null);
  assert.equal(sanitizeReaderProperties({ ...reader, destination: 'mailto:private@example.com' }), null);
  assert.equal(sanitizeReaderProperties({ ...reader, placement: 'private@example.com' }), null);
  assert.deepEqual(sanitizeReaderProperties({ ...reader, destination: 'https://work.thearcades.me/blog?secret#token', unexpected: 'private' }), { ...reader, destination: 'https://work.thearcades.me/blog' });
});

test('link counts retain safe path/host context while query/hash and non-HTTP values never survive', () => {
  for (const [href, expected] of [['/stories?secret#token', '/stories'], ['https://work.thearcades.me/blog/private?secret#token', 'https://work.thearcades.me']]) assert.equal(sanitizeAnalyticsPayload(payload('site link clicked', { href }), 'sitewide')?.properties.href, expected);
  for (const href of ['mailto:private@example.com', 'javascript:secret', '/subscribe/verify#token', '/unknown?secret', 'https://example.com/private?secret']) assert.equal(sanitizeAnalyticsPayload(payload('site link clicked', { href }), 'sitewide')?.properties.href, undefined);
});

test('public reader PDF activation is classified without retaining its route or claiming a saved file', () => {
  const path = '/novels/it-takes-a-zoo/cold-boot';
  const pdf = sanitizeAnalyticsPayload(payload('site link clicked', {
    $current_url: `${site}${path}`, href: `${path}/pdf?token=private#secret`,
  }), 'sitewide');
  assert.equal(pdf?.properties.destination_kind, 'public_pdf');
  assert.equal(pdf?.properties.conversion_stage, 'public_pdf_download_intent');
  assert.equal(pdf?.properties.href, undefined);
  assert.equal(pdf?.properties.destination_host, 'www.thearcades.me');
  assert.deepEqual(sanitizeAnalyticsPayload(pdf, 'sitewide'), pdf);
  for (const [current, href] of [
    [`${site}/stories`, `${path}/pdf`],
    [`${site}${path}`, `${path}/not-pdf`],
    [`${site}${path}`, 'https://downloads.example.com/file.pdf'],
    [`${site}${path}`, `${path}/unknown/pdf`],
    [`${site}/stories`, '/stories/pdf'],
  ]) {
    const result = sanitizeAnalyticsPayload(payload('site link clicked', { $current_url: current, href }), 'sitewide');
    assert.notEqual(result?.properties.destination_kind, 'public_pdf');
    assert.notEqual(result?.properties.conversion_stage, 'public_pdf_download_intent');
  }
  for (const properties of [
    { $current_url: `${site}${path}`, link_kind: 'internal', destination_host: 'www.thearcades.me', destination_kind: 'public_pdf' },
    { $current_url: `${site}${path}`, link_kind: 'internal', destination_host: 'www.thearcades.me', conversion_stage: 'public_pdf_download_intent' },
    { $current_url: `${site}${path}`, link_kind: 'external', destination_host: 'downloads.example.com', destination_kind: 'public_pdf', conversion_stage: 'public_pdf_download_intent' },
    { $current_url: `${site}/stories`, link_kind: 'internal', destination_host: 'www.thearcades.me', destination_kind: 'public_pdf', conversion_stage: 'public_pdf_download_intent' },
    { $current_url: `${site}/subscribe/verify`, link_kind: 'internal', destination_host: 'www.thearcades.me', destination_kind: 'public_pdf', conversion_stage: 'public_pdf_download_intent' },
  ]) {
    const result = sanitizeAnalyticsPayload(payload('site link clicked', properties), 'sitewide');
    assert.notEqual(result?.properties.destination_kind, 'public_pdf');
    assert.notEqual(result?.properties.conversion_stage, 'public_pdf_download_intent');
  }
});

test('homepage Amazon book clicks retain only fixed placement and format labels', () => {
  const properties = (href: string, destinationKind: string) => sanitizeAnalyticsPayload(payload('site link clicked', {
    $current_url: `${site}/`, href, link_kind: 'external', destination_host: 'www.amazon.com',
    destination_kind: destinationKind, placement: 'home_hero',
  }), 'sitewide')?.properties;
  const kindle = properties('https://www.amazon.com/dp/B0HM8J2Z87?tag=private#offer', 'amazon_kindle');
  assert.equal(kindle?.href, undefined);
  assert.equal(kindle?.destination_host, 'www.amazon.com');
  assert.equal(kindle?.destination_kind, 'amazon_kindle');
  assert.equal(kindle?.placement, 'home_hero');
  const paperback = properties('https://www.amazon.com/dp/B0HMFDFVNH', 'amazon_paperback');
  assert.equal(paperback?.destination_kind, 'amazon_paperback');
  assert.equal(paperback?.placement, 'home_hero');
  const sanitized = sanitizeAnalyticsPayload(payload('site link clicked', { $current_url: `${site}/`, href: 'https://www.amazon.com/dp/B0HM8J2Z87?secret', placement: 'home_hero', destination_kind: 'amazon_kindle' }), 'sitewide');
  assert.deepEqual(sanitizeAnalyticsPayload(sanitized, 'sitewide'), sanitized);

  for (const invalid of [
    { destination_kind: 'amazon_kindle', placement: 'footer' },
    { destination_kind: 'amazon_kindle', placement: 'home_hero', href: 'https://www.amazon.com/gp/cart' },
    { destination_kind: 'amazon_paperback', placement: 'home_hero', href: 'https://evil.test/dp/B0HMFDFVNH' },
  ]) {
    const linkFields: Record<string, unknown> = {
      $current_url: `${site}/`, href: 'https://www.amazon.com/dp/B0HM8J2Z87',
      link_kind: 'external', destination_host: 'www.amazon.com', destination_kind: 'amazon_kindle', placement: 'home_hero',
    };
    const result = sanitizeAnalyticsPayload(payload('site link clicked', {
      ...linkFields, ...invalid,
    }), 'sitewide');
    assert.equal(result?.properties.destination_kind, undefined);
    assert.equal(result?.properties.placement, undefined);
  }
});

test("Estelle's Children purchase intent retains exact placement and edition across both sanitizer passes", () => {
  for (const [path, placement] of [
    ['/', 'home_estelle'], ['/novels/estelles-children', 'estelle_preview'],
    ['/books/estelles-children', 'estelle_detail'], ['/books', 'estelle_shelf'], ['/start', 'estelle_start'],
    ['/projects/queer-columns/the-safe-door', 'estelle_essay_end'],
  ]) {
    for (const [asin, destination_kind] of [
      ['B0HQ8NL2SX', 'amazon_kindle'], ['B0HQ8SNBPK', 'amazon_paperback'],
    ]) {
      const input = { $current_url: site + path, href: `https://www.amazon.com/dp/${asin}?tag=private#offer`, destination_kind, placement };
      const sanitized = sanitizeAnalyticsPayload(payload('site link clicked', input), 'sitewide');
      assert.equal(sanitized?.properties.destination_kind, destination_kind);
      assert.equal(sanitized?.properties.placement, placement);
      assert.equal(sanitized?.properties.href, undefined);
      assert.deepEqual(sanitizeAnalyticsPayload(sanitized, 'sitewide'), sanitized);
      for (const invalid of [
        { placement: 'footer' }, { $current_url: site + '/stories' },
        { href: 'https://www.amazon.com/dp/B0HM8J2Z87' },
        { href: 'https://evil.test/dp/' + asin },
        { destination_kind: destination_kind === 'amazon_kindle' ? 'amazon_paperback' : 'amazon_kindle' },
      ]) {
        const result = sanitizeAnalyticsPayload(payload('site link clicked', { ...input, ...invalid }), 'sitewide');
        assert.equal(result?.properties.destination_kind, undefined);
        assert.equal(result?.properties.placement, undefined);
      }
    }
  }
});

test('MFF events preserve numeric milestones and exact public labels with separate property allowlists', () => {
  const mff = (event: string, properties: Record<string, unknown> = {}) => sanitizeAnalyticsPayload(payload(event, { $current_url: `${site}/mff?secret#token`, ...properties }), 'mff_manifesto');
  for (const percent of [25, 50, 75, 90, 100]) assert.equal(mff('mff scroll reached', { percent })?.properties.percent, percent);
  for (const percent of ['25', 0, 101, NaN]) assert.equal(mff('mff scroll reached', { percent }), null);
  assert.equal(mff('mff section viewed', { section: 'Why this matters to me' })?.properties.section, 'Why this matters to me');
  assert.equal(mff('mff section viewed', { section: 'private@example.com' })?.properties.section, undefined);
  assert.equal(mff('mff exhibit viewed', { heading: 'It Takes a Zoo', exhibit: 'Exhibit 06 · Fiction' })?.properties.exhibit, 'Exhibit 06 · Fiction');
  assert.equal(mff('mff sources opened', { section: 'Sources & further reading' })?.properties.section, 'Sources & further reading');
  const link = mff('mff link clicked', { href: 'https://example.com/private?secret#token', label: 'Start here', section: 'Name the harm', percent: 50, $session_id: id });
  assert.equal(link?.properties.href, 'https://example.com'); assert.equal(link?.properties.percent, undefined); assert.equal(link?.properties.$session_id, undefined);
  assert.equal(mff('mff link clicked', { href: 'mailto:private@example.com', label: 'Email me' })?.properties.link_kind, 'other');
  assert.equal(sanitizeAnalyticsPayload(payload('mff page viewed'), 'mff_manifesto'), null);
  assert.equal(mff('reading-start', reader), null);
});


test('reader completion and recommendations to the creative originals remain measurable', () => {
  assert.ok(sanitizeAnalyticsPayload(payload('end-reached', { ...reader, placement: 'reader-end' }), 'sitewide'));
  for (const { creativePath, workCopyUrl } of CREATIVE_ORIGINALS_WITH_WORK_COPIES) {
    const props = sanitizeReaderProperties({ ...reader, canonicalId: creativePath, placement: 'recommended-reading', destination: `${creativePath}?secret#token` });
    assert.ok(props); assert.equal(props.destination, creativePath); assert.equal(props.canonicalId, creativePath);
    // Unmapped work URLs are no longer recommendation targets and stay unrecorded.
    assert.equal(sanitizeReaderProperties({ ...reader, canonicalId: creativePath, placement: 'recommended-reading', destination: workCopyUrl }), null);
  }
});

test('catalog outbound intent covers every current public offer and directory link, without retaining the URL', () => {
  const offers = [
    ['this-is-what-i-do-for-fun', 'https://www.amazon.com/dp/B0HM8J2Z87', 'amazon_kindle'],
    ['this-is-what-i-do-for-fun', 'https://www.amazon.com/dp/B0HMFDFVNH', 'amazon_paperback'],
    ['estelles-children', 'https://www.amazon.com/dp/B0HQ8NL2SX', 'amazon_kindle'],
    ['estelles-children', 'https://www.amazon.com/dp/B0HQ8SNBPK', 'amazon_paperback'],
    ['bait-and-switch', 'https://www.amazon.com/dp/145631890X', 'amazon_paperback'],
    ['bait-and-switch', 'https://www.amazon.com/dp/B004XD9WZO', 'amazon_kindle'],
    ['a-fuzzy-place', 'https://www.amazon.com/dp/B00H7K7EYQ', 'amazon_kindle'],
    ['closet-cats', 'https://www.amazon.com/dp/B0B311T8P1', 'amazon_kindle'],
    ['estelles-children', 'https://www.goodreads.com/book/show/263161931-estelle-s-children', 'goodreads'],
    ['estelles-children', 'https://app.thestorygraph.com/books/91529299-4565-4a1c-a76f-693db3f4075b/editions', 'storygraph'],
  ];
  for (const [book, href, destination] of offers) {
    const sanitized = sanitizeAnalyticsPayload(payload('site link clicked', { $current_url: site + '/books', href: href + '?secret=private#token' }), 'sitewide');
    assert.ok(sanitized);
    assert.equal(sanitized.properties.catalog_book, book);
    assert.equal(sanitized.properties.catalog_destination, destination);
    assert.equal(sanitized.properties.catalog_action, destination.startsWith('amazon_') ? 'purchase_intent' : 'reading_list_intent');
    assert.equal(sanitized.properties.catalog_version, 'book_catalog_v1');
    assert.equal(sanitized.properties.href, undefined);
    assert.doesNotMatch(JSON.stringify(sanitized), /secret|private|token|\/dp\//);
    assert.deepEqual(sanitizeAnalyticsPayload(sanitized, 'sitewide'), sanitized);
  }
});

test('catalog outbound rejects unknown URLs and forged minimized or mislabeled tuples', () => {
  for (const input of [
    { href: 'https://www.amazon.com/dp/AAAAAAAAAA' },
    { href: 'https://evil.example/dp/B0HQ8NL2SX' },
    { href: 'https://www.goodreads.com/book/show/12345' },
    { link_kind: 'external', destination_host: 'www.amazon.com', catalog_book: 'private@example.com', catalog_destination: 'amazon_kindle', catalog_action: 'purchase_intent', catalog_version: 'book_catalog_v1' },
    { link_kind: 'external', destination_host: 'www.goodreads.com', catalog_book: 'estelles-children', catalog_destination: 'amazon_kindle', catalog_action: 'purchase_intent', catalog_version: 'book_catalog_v1' },
  ]) {
    const result = sanitizeAnalyticsPayload(payload('site link clicked', { $current_url: site + '/books', ...input }), 'sitewide');
    assert.equal(result?.properties.catalog_book, undefined);
  }
});

test('Amazon Attribution tags stay on the destination URL and never enter event receipts', () => {
  const href = websiteAmazonHref('https://www.amazon.com/dp/B0HQ8NL2SX');
  const sanitized = sanitizeAnalyticsPayload(payload('site link clicked', {
    $current_url: site + '/books/estelles-children',
    href, placement: 'estelle_detail', destination_kind: 'amazon_kindle',
  }), 'sitewide');
  assert.ok(sanitized);
  assert.equal(sanitized.properties.catalog_book, 'estelles-children');
  assert.equal(sanitized.properties.catalog_destination, 'amazon_kindle');
  assert.equal(sanitized.properties.destination_kind, 'amazon_kindle');
  assert.doesNotMatch(JSON.stringify(sanitized), /maas|aa_maas|B0HQ8NL2SX/);
  assert.deepEqual(sanitizeAnalyticsPayload(sanitized, 'sitewide'), sanitized);
});

test('discovery placements require their exact public route and destination', () => {
  const essay = '/projects/arcade-blog/communities-are-magic-spells-and-spells-can-be-broken';
  for (const [path, href, placement] of [['/bio', essay, 'featured_essay'], ['/latest', essay, 'featured_essay'], ['/books', '/books', 'books_signup']]) {
    const fields = { $current_url: site + path, href, placement };
    const send = (patch: Record<string, string>) => sanitizeAnalyticsPayload(payload('site link clicked', { ...fields, ...patch }), 'sitewide')?.properties;
    assert.equal(send({})?.placement, placement);
    assert.equal(send({ href: '/stories' })?.placement, undefined);
    assert.equal(send({ $current_url: site + '/stories' })?.placement, undefined);
    assert.equal(send({ placement: 'private@example.com' })?.placement, undefined);
  }
});
