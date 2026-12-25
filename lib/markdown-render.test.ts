import assert from 'node:assert/strict';
import test from 'node:test';

import { markdownToPlaintext, markdownToSafeHtml } from './markdown-render';

test('renders semantic Markdown while escaping raw HTML and unsafe links', () => {
  const html = markdownToSafeHtml('# Title\n\nA **bold** [link](https://example.test).\n\n- One\n- Two\n\n<script>alert(1)</script> [bad](javascript:alert(1))');
  assert.match(html, /<h1>Title<\/h1>/);
  assert.match(html, /<strong>bold<\/strong>/);
  assert.match(html, /<ul><li>One<\/li><li>Two<\/li><\/ul>/);
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /href="javascript:/);
});

test('renders underscore emphasis and accessible privacy-enhanced YouTube embeds', () => {
  const markdown = 'The _makura_ says _come with me._ Keep foo_bar_baz literal and [this URL](https://example.test/path-_alpha_/?q=_beta_). `code_with_underscores` ![_alt_](https://example.test/_image_).\n\n@[youtube](jm1j_kY89Q4 "Watch Katsura Sunshine explain the idea.")';
  const html = markdownToSafeHtml(markdown, { allowEmbeds: true });
  assert.match(html, /<em>makura<\/em>/);
  assert.match(html, /<em>come with me\.<\/em>/);
  assert.match(html, /foo_bar_baz/);
  assert.match(html, /href="https:\/\/example\.test\/path-_alpha_\/\?q=_beta_"/);
  assert.match(html, /<code>code_with_underscores<\/code>/);
  assert.match(html, /<img src="https:\/\/example\.test\/_image_" alt="_alt_" \/>/);
  assert.match(html, /src="https:\/\/www\.youtube-nocookie\.com\/embed\/jm1j_kY89Q4"/);
  assert.match(html, /title="Watch Katsura Sunshine explain the idea\."/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /referrerpolicy="strict-origin-when-cross-origin"/);
  assert.match(html, /allowfullscreen/);
  assert.match(html, /href="https:\/\/www\.youtube\.com\/shorts\/jm1j_kY89Q4"[^>]*>Watch Katsura Sunshine explain the idea\.<\/a>/);
  assert.doesNotMatch(markdownToSafeHtml('@[youtube](not-a-valid-id)'), /<iframe/);
  const fallback = markdownToSafeHtml(markdown);
  assert.doesNotMatch(fallback, /<iframe/);
  assert.match(fallback, /<p><a href="https:\/\/www\.youtube\.com\/shorts\/jm1j_kY89Q4"[^>]*>Watch Katsura Sunshine explain the idea\.<\/a><\/p>/);
  assert.equal(markdownToPlaintext(markdown).endsWith('Watch Katsura Sunshine explain the idea.'), true);
});

test('links full-length YouTube embeds to the watch page', () => {
  const markdown = '@[youtube-watch](zCWjoe5nzWI "Watch the premiere")';
  const html = markdownToSafeHtml(markdown, { allowEmbeds: true });
  assert.match(html, /href="https:\/\/www\.youtube\.com\/watch\?v=zCWjoe5nzWI"/);
  assert.match(html, /src="https:\/\/www\.youtube-nocookie\.com\/embed\/zCWjoe5nzWI"/);
  assert.equal(markdownToPlaintext(markdown), 'Watch the premiere');
});

test('produces readable plaintext for teasers', () => {
  assert.equal(markdownToPlaintext('## Hello\n\nRead [this](https://example.test) **now**.'), 'Hello Read this now.');
});

test('renders standalone images as figures with optional escaped captions', () => {
  const markdown = 'Before.\n![Moxie bowling](https://example.test/moxie.png "Moxie in the bowling scene (first pass) <b>!</b>")\n\n![Plain](https://example.test/plain.gif)\n\nInline ![icon](https://example.test/icon.png) stays inline.\n\n![bad](javascript:alert(1) "x")';
  const html = markdownToSafeHtml(markdown);
  assert.match(html, /<p>Before\.<\/p>\n<figure><img src="https:\/\/example\.test\/moxie\.png" alt="Moxie bowling" loading="lazy" decoding="async" \/><figcaption>Moxie in the bowling scene \(first pass\) &lt;b&gt;!&lt;\/b&gt;<\/figcaption><\/figure>/);
  assert.match(html, /<figure><img src="https:\/\/example\.test\/plain\.gif" alt="Plain" loading="lazy" decoding="async" \/><\/figure>/);
  assert.match(html, /<p>Inline <img src="https:\/\/example\.test\/icon\.png" alt="icon" \/> stays inline\.<\/p>/);
  assert.doesNotMatch(html, /src="javascript:/);
  assert.equal(markdownToPlaintext('A ![Moxie](https://example.test/m.png "Caption (with parens)") b'), 'A Moxie b');
});

test('keeps intentional line breaks inside a blockquote', () => {
  const markdown = ['> First\\', '> Second', '> Third  ', '> Fourth'].join('\n');
  const html = markdownToSafeHtml(markdown);
  assert.match(html, /<blockquote><p>First<br \/>Second Third<br \/>Fourth<\/p><\/blockquote>/);
  assert.doesNotMatch(html, /First\\|Third  /);
});

test('Markdown hard breaks keep chat messages on separate lines', () => {
  assert.equal(markdownToSafeHtml('*Jack:* Here.  \n*Vivian:* Jack?'), '<p><em>Jack:</em> Here.<br /><em>Vivian:</em> Jack?</p>');
  assert.equal(markdownToSafeHtml('A wrapped\nparagraph.'), '<p>A wrapped paragraph.</p>');
});
