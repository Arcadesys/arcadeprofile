import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

function source(relativePath: string): string {
  return readFileSync(path.join(process.cwd(), relativePath), 'utf8');
}

test('reader controls are unified, modal, and mounted once in navigation', () => {
  const layout = source('app/(frontend)/layout.tsx');
  const navbar = source('app/components/NavbarClient.tsx');
  const reader = source('app/components/ReadingDock.tsx');

  assert.match(navbar, /<ReadingDock\b/);
  assert.doesNotMatch(layout, /<DockStack\b/);
  assert.match(reader, /<LightsToggle\s*\/>/);
  assert.match(reader, /role="dialog"/);
  assert.match(reader, /hidden=!open|hidden=\{!open\}/);
  assert.match(reader, /aria-controls="reading-panel"/);
});

test('global shell exposes a keyboard skip target', () => {
  const layout = source('app/(frontend)/layout.tsx');

  assert.match(layout, /href="#main-content"/);
  assert.match(layout, /id="main-content"/);
  assert.match(layout, />Skip to content</);
});

test('the shared footer keeps the general signup off Queer Columns', () => {
  const layout = source('app/(frontend)/layout.tsx');
  const footer = source('app/components/Footer.tsx');
  const footerSubscribe = source('app/components/FooterSubscribe.tsx');
  const queerColumns = source('app/(frontend)/queercolumns/page.tsx');

  assert.match(layout, /<Footer\s*\/>/);
  assert.match(footer, /<FooterSubscribe\s*\/>/);
  assert.match(footerSubscribe, /<SubscriptionForm/);
  assert.match(footerSubscribe, /source="footer"/);
  assert.match(footerSubscribe, /audiences=\{\['all'\]\}/);
  assert.match(footerSubscribe, /Send confirmation email/);
  assert.match(footerSubscribe, /pathname === '\/queercolumns'/);
  assert.match(queerColumns, /Get the next column/);
  assert.match(queerColumns, /<SubscriptionForm/);
  assert.match(queerColumns, /audiences=\{\['queer-columns'\]\}/);
  assert.doesNotMatch(queerColumns, /kit\.com|KitSignup/);
});

test('project prose has an article landmark and mobile controls have accessible sizing', () => {
  const projectPost = source('app/(frontend)/projects/[slug]/[postSlug]/page.tsx');
  const css = source('app/globals.css');

  assert.match(projectPost, /<article className="longform-article">/);
  assert.match(css, /\.reading-dock \.seg button[\s\S]*?min-height: 44px[\s\S]*?font-size: 1rem/);
});

test('long-form routes put next steps before the end-of-piece signup', () => {
  const projectPost = source('app/(frontend)/projects/[slug]/[postSlug]/page.tsx');
  const zooChapter = source('app/(frontend)/novels/it-takes-a-zoo/[chapter]/page.tsx');
  const collectionStory = source('app/(frontend)/this-is-what-i-do-for-fun/[slug]/page.tsx');
  const portfolioPiece = source('app/(frontend)/portfolio/[slug]/page.tsx');
  const labCaseStudy = source('app/(frontend)/lab/[slug]/page.tsx');
  const endOfPieceSubscribe = source('app/components/EndOfPieceSubscribe.tsx');
  const footerSubscribe = source('app/components/FooterSubscribe.tsx');

  assert.ok(projectPost.indexOf('<NextInSeries') < projectPost.indexOf('<EndOfPieceSubscribe'));
  assert.ok(projectPost.indexOf('<EndOfPieceSubscribe') < projectPost.indexOf('<ReadingNextSteps'));
  assert.ok(zooChapter.indexOf('<ReadingNextSteps') < zooChapter.indexOf('<EndOfPieceSubscribe'));
  assert.ok(collectionStory.indexOf('<ReadingNextSteps') < collectionStory.indexOf('<EndOfPieceSubscribe'));
  assert.ok(portfolioPiece.indexOf('<ReadingNextSteps') < portfolioPiece.indexOf('<EndOfPieceSubscribe'));
  assert.ok(labCaseStudy.indexOf('<EndOfPieceSubscribe') < labCaseStudy.indexOf('<div className={styles.pieceActions}>'));
  assert.match(endOfPieceSubscribe, /Send me new writing/);
  assert.match(endOfPieceSubscribe, /END_OF_PIECE_AUDIENCES: readonly Audience\[\] = \['all'\]/);
  assert.match(endOfPieceSubscribe, /audience === 'queer-columns'/);
  assert.match(projectPost, /slug !== 'queer-columns'[\s\S]*?<EndOfPieceSubscribe/);
  assert.match(footerSubscribe, /hasPieceSpecificSignup/);
});

test('project captures map fiction, writing, and build work to their matching lists', () => {
  const projectPost = source('app/(frontend)/projects/[slug]/[postSlug]/page.tsx');

  assert.match(projectPost, /project\.category === 'fiction'[\s\S]*?'fiction'/);
  assert.match(projectPost, /project\.category === 'writing'[\s\S]*?'essays'/);
  assert.match(projectPost, /:\s*'lab';/);
});

test('project article metadata makes local hero images absolute', () => {
  const projectPost = source('app/(frontend)/projects/[slug]/[postSlug]/page.tsx');

  assert.match(projectPost, /image: absoluteSiteUrl\(post\.hero\?\.src \?\? DEFAULT_SOCIAL_IMAGE\.url\)/);
});

test('subscription form keeps large controls, visible status, and focus repair', () => {
  const form = source('app/components/SubscriptionForm.tsx');
  const css = source('app/components/SubscriptionForm.module.css');

  assert.match(form, /aria-live|role="status"/);
  assert.match(form, /role="alert"/);
  assert.match(form, /autoComplete="email"/);
  assert.match(form, /statusRef\.current\?\.focus/);
  assert.match(css, /min-height: 56px/);
  assert.match(css, /font-size: 18px/);
  assert.match(css, /min-height: 44px/);
});

test('reader telemetry initializes Vercel before cold-load reader effects', () => {
  const telemetry = source('lib/reader-analytics.ts');

  assert.match(telemetry, /useLayoutEffect/);
  assert.match(telemetry, /initializeReaderAnalytics\(\)/);
  assert.match(telemetry, /injectAnalytics\(\{ framework: 'react', beforeSend: sanitizeVercelAnalyticsEvent \}\)/);
});


test('footer navigation links only to the wider ecosystem, not the main menu', () => {
  const footer = source('app/components/Footer.tsx');
  assert.match(footer, /href=\{BUILDER_SITE_NAV_ITEM.href\}/);
  assert.match(footer, /href="https:\/\/freeplaypublishing.com"/);
  assert.match(footer, />Free Play Publishing /);
  assert.match(footer, /href="\/feed.xml"/);
  assert.doesNotMatch(footer, /href="\/(portfolio|bookshelf|latest|bio|books|contact)"/);
  assert.match(footer, /minHeight: 44/);
  assert.match(footer, /<FooterSubscribe\s*\/>/);
});
