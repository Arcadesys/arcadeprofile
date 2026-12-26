import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';

import { loadMarkdownDrafts } from './markdown-drafts';
import {
  loadMarkdownPosts,
  loadMarkdownGroups,
  markdownPostFrontmatterSchema,
  selectPublicMarkdownPosts,
} from './markdown-posts';

const FIXTURES_DIRECTORY = path.join(process.cwd(), 'lib', 'fixtures', 'markdown-posts');

test('loads strict Markdown post frontmatter in deterministic group and post order', () => {
  const posts = loadMarkdownPosts({ contentDirectory: FIXTURES_DIRECTORY });

  assert.deepEqual(posts.map((post) => `${post.group}/${post.slug}`), [
    'alpha/first',
    'alpha/second',
    'beta/future',
  ]);
  assert.equal(posts[0]?.body, '# First Alpha Post\n\nThe first fixture post.');
  assert.equal(posts[0]?.hero?.alt, 'A clear description of the alpha hero image.');
});

test('loads strict group manifests alongside post directories', () => {
  const groups = loadMarkdownGroups({ contentDirectory: FIXTURES_DIRECTORY });
  assert.deepEqual(groups.map((group) => group.slug), ['alpha', 'beta']);
  assert.equal(groups[0]?.title, 'Alpha');
});

test('publishDate is the sole visibility control and can use an injected current time', () => {
  const posts = loadMarkdownPosts({ contentDirectory: FIXTURES_DIRECTORY });
  const publicPosts = selectPublicMarkdownPosts(posts, new Date('2026-08-22T00:00:00Z'));

  assert.deepEqual(publicPosts.map((post) => post.id), ['alpha-first', 'alpha-second']);
});

test('strict frontmatter rejects unknown fields, status fields, and incomplete hero accessibility text', () => {
  const base = {
    id: 'valid-post',
    title: 'Valid Post',
    slug: 'valid-post',
    group: 'valid-group',
    publishDate: '2026-08-20T09:00:00-05:00',
  };

  assert.equal(markdownPostFrontmatterSchema.safeParse({ ...base, status: 'published' }).success, false);
  assert.equal(markdownPostFrontmatterSchema.safeParse({ ...base, previewToken: 'secret' }).success, false);
  assert.equal(
    markdownPostFrontmatterSchema.safeParse({
      ...base,
      hero: { src: '/hero.webp', alt: '   ' },
    }).success,
    false,
  );
});

test('frontmatter preserves legacy zero-based ordering', () => {
  const base = {
    id: 'legacy-zero-order',
    title: 'Legacy Zero Order',
    slug: 'legacy-zero-order',
    group: 'valid-group',
    publishDate: '2026-08-20T09:00:00-05:00',
  };
  assert.equal(markdownPostFrontmatterSchema.safeParse({ ...base, order: 0 }).success, true);
  assert.equal(markdownPostFrontmatterSchema.safeParse({ ...base, order: -1 }).success, false);
});

test('frontmatter requires a valid RFC 3339 date-time offset or Z suffix', () => {
  const base = {
    id: 'valid-post',
    title: 'Valid Post',
    slug: 'valid-post',
    group: 'valid-group',
  };

  assert.equal(
    markdownPostFrontmatterSchema.safeParse({ ...base, publishDate: '2026-08-20T09:00:00Z' }).success,
    true,
  );
  assert.equal(
    markdownPostFrontmatterSchema.safeParse({ ...base, publishDate: '2026-08-20T09:00:00-05:00' }).success,
    true,
  );
  assert.equal(
    markdownPostFrontmatterSchema.safeParse({ ...base, publishDate: '2026-08-20' }).success,
    false,
  );
  assert.equal(
    markdownPostFrontmatterSchema.safeParse({ ...base, publishDate: '2026-02-30T09:00:00Z' }).success,
    false,
  );
});

test('loader rejects filename and directory disagreement, duplicate ids and slugs, and empty bodies', () => {
  const fixture = (name: string) => path.join(process.cwd(), 'lib', 'fixtures', 'markdown-posts-invalid', name);

  assert.throws(() => loadMarkdownPosts({ contentDirectory: fixture('filename-slug') }), /expected wrong from its filename/);
  assert.throws(() => loadMarkdownPosts({ contentDirectory: fixture('directory-group') }), /expected .* from its directory/);
  assert.throws(() => loadMarkdownPosts({ contentDirectory: fixture('duplicate-id') }), /Duplicate Markdown post id/);
  assert.throws(() => loadMarkdownPosts({ contentDirectory: fixture('duplicate-slug') }), /Duplicate Markdown post slug/);
  assert.throws(() => loadMarkdownPosts({ contentDirectory: fixture('empty-body') }), /nonempty Markdown body/);
});

test('checked-in public corpus contains 51 essays, the Zoo poem and announcement, and the sticker release', () => {
  const contentDirectory = path.join(process.cwd(), 'content', 'posts');
  const posts = loadMarkdownPosts({ contentDirectory });
  const groups = loadMarkdownGroups({ contentDirectory });
  const essayGroups = [
    'ai-art-experiments',
    'arcade-blog',
    'birdo',
    'bunch',
    'on-writing',
    'pride-essays',
    'queer-columns',
    'the-singularity-log',
    'white-cane-chronicles',
  ];

  assert.equal(posts.length, 54);
  assert.deepEqual(groups.map((group) => group.slug).sort(), [...essayGroups, 'it-takes-a-zoo', 'reaction-stickers'].sort());
  assert.equal(posts.filter((post) => essayGroups.includes(post.group)).length, 51);
  const paintbrushEssay = posts.find((post) => post.group === 'the-singularity-log' && post.slug === 'you-dont-get-to-choose-my-tools');
  assert.ok(paintbrushEssay);
  assert.equal(paintbrushEssay.title, "You don't get to choose my paintbrush");
  assert.equal(paintbrushEssay.seo?.title, paintbrushEssay.title);
  assert.equal(posts.some((post) => post.group === 'the-singularity-log' && post.slug === 'when-art-gets-cheap-enough-to-waste'), true);
  assert.equal(posts.some((post) => post.group === 'queer-columns' && post.slug === 'the-safe-door'), true);
  assert.equal(posts.some((post) => post.group === 'queer-columns' && post.slug === 'wig-in-a-box' && post.publishDate === '2026-10-23T21:16:24.000Z'), true);
  assert.equal(posts.some((post) => post.slug === 'it-takes-a-zoo-to-raise-the-child'), true);
  const announcement = posts.find((post) => post.group === 'it-takes-a-zoo' && post.slug === 'the-first-drafts-free');
  assert.equal(announcement?.title, "The First Draft's Free");
  assert.match(announcement?.body ?? '', /\[Read \*It Takes a Zoo\*\]\(\/novels\/it-takes-a-zoo\)/);
});

test('The Fox and the Eval remains a private draft and is absent from the public corpus', () => {
  const drafts = loadMarkdownDrafts();
  const posts = loadMarkdownPosts();
  const draft = drafts.find((item) => item.slug === 'the-fox-and-the-eval');
  assert.ok(draft);
  assert.ok(draft.body.length > 100);
  assert.equal(posts.some((post) => post.slug === draft.slug), false);
});
