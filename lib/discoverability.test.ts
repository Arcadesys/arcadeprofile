import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import BirdoReading from '../app/components/BirdoReading';
import { loadMarkdownGroups, loadMarkdownPosts, selectPublicMarkdownPosts } from './markdown-posts';
import { buildPostCanonicalUrl } from './post-canonical';
import { buildMarkdownSitemapEntries, buildStaticSitemapEntries } from './sitemap';
import { SITE_URL } from './site-url';

test('Birdo reading links lead to canonical public pages and exclude future posts', () => {
  const posts = selectPublicMarkdownPosts(loadMarkdownPosts());
  const urls = new Set([
    ...buildMarkdownSitemapEntries(loadMarkdownGroups(), posts, SITE_URL),
    ...buildStaticSitemapEntries(SITE_URL),
  ].map(entry => entry.url));
  const html = renderToStaticMarkup(createElement(BirdoReading));
  for (const path of ['/projects/pride-essays/wicked-little-town', '/books/estelles-children']) {
    assert.ok(html.includes(`href="${path}"`));
    assert.ok(urls.has(SITE_URL + path));
  }
  for (const part of ['part-i', 'part-ii', 'part-iii']) {
    const url = SITE_URL + '/projects/birdo/' + part;
    assert.equal(buildPostCanonicalUrl('birdo', part), url);
    assert.ok(urls.has(url));
  }
  const first = posts.find(post => post.group === 'birdo' && post.slug === 'part-i');
  assert.ok(first);
  assert.deepEqual(selectPublicMarkdownPosts([first], new Date('2008-01-01')), []);
});
