import { buildPostDiscoveryUrl } from '@/lib/post-canonical';
import type { Metadata } from 'next';
import { SITE_NAME } from '@/lib/site-brand';
import EssayEntry from '@/app/components/EssayEntry';
import Link from 'next/link';
import { getAllPosts, buildPostUrlMap } from '@/lib/blog';
import { buildGroupIntroUrl } from '@/lib/post-url';
import { formatSiteDate } from '@/lib/site-time';
import SubscriptionForm from '@/app/components/SubscriptionForm';
import { markdownToPlaintext } from '@/lib/markdown-render';
import { DEFAULT_SOCIAL_IMAGE } from '@/lib/social-image';
import { getAllProjectHubs } from '@/lib/projects';
import { getReadingCatalog } from '@/lib/reading-catalog';
import ContinueReadingBanner from '@/app/components/ContinueReadingBanner';
import StartReadingShelf from '@/app/components/StartReadingShelf';
import { getStartReadingShelf } from '@/lib/reader-discovery';
import { SHELF_NAMES } from '@/data/bookshelf';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Blog',
  description: `Essays, columns, and nonfiction by Austen Tucker, newest first.`,
  alternates: { canonical: '/latest' },
  openGraph: {
    type: 'website',
    title: `Blog | ${SITE_NAME}`,
    description: `Essays, columns, and nonfiction by Austen Tucker, newest first.`,
    url: '/latest',
    images: [DEFAULT_SOCIAL_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Blog | ${SITE_NAME}`,
    description: `Essays, columns, and nonfiction by Austen Tucker, newest first.`,
    images: [DEFAULT_SOCIAL_IMAGE.url],
  },
};

function first100Words(text: string): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= 100) return text.trim();
  return words.slice(0, 100).join(' ') + '…';
}

export default async function LatestPage() {
  const [posts, urlMap, hubs, catalog, shelf] = await Promise.all([getAllPosts(), buildPostUrlMap(), getAllProjectHubs(), getReadingCatalog(), getStartReadingShelf()]);
  const fictionGroups = new Set(hubs.filter((hub) => hub.category === 'fiction').map((hub) => hub.slug));
  const published = posts.filter(p => p.date && urlMap.has(p.slug) && !fictionGroups.has(urlMap.get(p.slug)!.groupSlug));
  const externalEssays = SHELF_NAMES.flatMap((group) => group.lists.filter((list) => list.heading === 'Essays').flatMap((list) => list.entries));

  return (
    <main style={{ maxWidth: '680px', margin: '0 auto', padding: 'clamp(2rem, 5vw, 4rem) 1rem clamp(3rem, 8vw, 6rem)' }}>
      <h1 style={{ fontSize: 'clamp(1.5rem, 5vw, 2rem)', marginBottom: '0.25rem' }}>Blog</h1>
      <p style={{ color: 'var(--fg-muted)', marginBottom: '1rem', fontSize: '1.125rem' }}>
        Essays, queer columns, and nonfiction, newest first. Tap a series name to read it in order.
      </p>

      <EssayEntry />
      <nav aria-label="Explore the blog" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1.5rem', marginBottom: '2rem' }}>
        <Link href="/essays" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>Essays by series</Link>
        <Link href="/queercolumns" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>Queer Columns</Link>
        <a href="#external-essays" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>Earlier publications</a>
      </nav>
      <ContinueReadingBanner availablePaths={catalog.filter((piece) => piece.contentType === 'essay').map((piece) => piece.canonicalPath)} />
      <StartReadingShelf items={shelf.filter((piece) => piece.kind === 'essay')} heading="Start with an essay" description="Two pieces to begin with." />
      <h2 style={{ margin: '2.5rem 0 1.5rem', fontSize: '1.5rem' }}>Latest posts</h2>
      <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '3rem' }}>
        {published.map(post => {
          const rawText = post.excerpt || markdownToPlaintext(post.markdownBody);
          const teaser = rawText ? first100Words(rawText) : '';
          const loc = urlMap.get(post.slug)!;
          const href = buildPostDiscoveryUrl(loc.groupSlug, post.slug);

          return (
            <li key={post.slug}>
              <article>
                <Link
                  href={buildGroupIntroUrl(loc.groupSlug)}
                  style={{
                    display: 'inline-block',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '1.125rem',
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'var(--neon-pink)',
                    border: '1px solid rgba(255,60,172,0.4)',
                    background: 'rgba(255,60,172,0.07)',
                    borderRadius: '999px',
                    padding: '0.2rem 0.65rem',
                    textDecoration: 'none',
                    marginBottom: '0.6rem',
                  }}
                >
                  {loc.groupTitle}
                </Link>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 600, marginBottom: '0.3rem', lineHeight: 1.25 }}>
                  <Link href={href} style={{ color: 'var(--fg)', textDecoration: 'none' }}>
                    {post.title}
                  </Link>
                </h2>
                <p style={{
                  fontSize: '1.125rem',
                  color: 'var(--fg-muted)',
                  fontFamily: 'var(--font-mono)',
                  letterSpacing: '0.04em',
                  marginBottom: '0.85rem',
                }}>
                  {formatSiteDate(post.date)}
                  {post.author && post.author !== 'Austen Tucker' && ` · ${post.author}`}
                </p>
                <p style={{ color: 'var(--fg)', lineHeight: 1.7, margin: '0 0 0.85rem' }}>
                  {teaser}
                </p>
                <Link
                  href={href}
                  style={{
                    fontSize: '1.125rem',
                    color: 'var(--neon-pink)',
                    textDecoration: 'none',
                    fontWeight: 500,
                  }}
                >
                  Continue reading →
                </Link>
              </article>
              <hr style={{ marginTop: '3rem', border: 'none', height: '1px', background: 'linear-gradient(90deg, transparent, var(--neon-pink), var(--accent), transparent)' }} />
            </li>
          );
        })}

        {published.length === 0 && (
          <li style={{ color: 'var(--fg-muted)', fontStyle: 'italic' }}>
            No posts yet. Check back soon.
          </li>
        )}
      </ol>

      <section id="external-essays" aria-labelledby="external-essays-heading" style={{ margin: '4rem 0 0' }}>
        <h2 id="external-essays-heading" style={{ fontSize: '1.5rem' }}>Earlier essays and columns</h2>
        <ul style={{ display: 'grid', gap: '1.5rem', paddingLeft: '1.25rem' }}>
          {externalEssays.map((entry) => (
            <li key={entry.title}>
              <h3>{entry.title}</h3>
              <p>{entry.detail}</p>
              <ul style={{ paddingLeft: '1.25rem' }}>
                {entry.links?.map((link) => <li key={link.href}><a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a></li>)}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section style={{ margin: '4rem 0 0' }}>
        <SubscriptionForm
          source="latest"
          audiences={['all']}
          updateMode="add"
          magnet="carl"
          presentation="compact"
          submitLabel="Send me new work"
        />
      </section>
    </main>
  );
}
