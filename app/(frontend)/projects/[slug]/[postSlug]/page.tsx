import BirdoReading from '@/app/components/BirdoReading';
import { buildPostCanonicalUrl } from '@/lib/post-canonical';
import type { Metadata } from 'next';
import { SITE_NAME } from '@/lib/site-brand';
import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import { getProjectBySlug } from '@/lib/projects';
import { getGroupBySlug } from '@/lib/blog';
import { projectCategoryLabels } from '@/lib/project-model';
import EndOfPieceSubscribe from '@/app/components/EndOfPieceSubscribe';
import EssayBookCard from '@/app/components/EssayBookCard';
import PieceBar from '@/app/components/PieceBar';
import { PieceActions } from '@/app/components/PieceActions';
import ReadingContinuityTracker from '@/app/components/ReadingContinuityTracker';
import ReadingNextSteps from '@/app/components/ReadingNextSteps';
import NextInSeries from '@/app/components/NextInSeries';
import { getReadingCatalog } from '@/lib/reading-catalog';
import { formatSiteDate } from '@/lib/site-time';
import { JsonLd } from '@/lib/structured-data';
import {
  buildPostUrl,
  buildGroupIntroUrl,
  parsePostPartSegment,
  partNum,
} from '@/lib/post-url';
import MarkdownPostBody from '@/app/components/MarkdownPostBody';
import ReaderTelemetry from '@/app/components/ReaderTelemetry';
import SubscriptionForm from '@/app/components/SubscriptionForm';
import queerColumnsStyles from '@/app/(frontend)/queercolumns/queercolumns.module.css';

import { absoluteSiteUrl, SITE_URL } from '@/lib/site-url';
import { DEFAULT_SOCIAL_IMAGE } from '@/lib/social-image';
import { stripGeneratedTitleSuffix } from '@/lib/metadata-title';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string; postSlug: string }> };

async function redirectIfNumeric(groupSlug: string, segment: string): Promise<void> {
  const idx = parsePostPartSegment(segment);
  if (idx === null) return;
  if (idx === 0) {
    permanentRedirect(groupSlug === 'queer-columns' ? '/queercolumns' : buildGroupIntroUrl(groupSlug));
  }
  const group = await getGroupBySlug(groupSlug);
  const post = group?.posts[idx - 1];
  if (post) permanentRedirect(buildPostUrl(groupSlug, post.slug));
  notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, postSlug } = await params;

  if (parsePostPartSegment(postSlug) !== null) return {};

  const [project, group] = await Promise.all([
    getProjectBySlug(slug),
    getGroupBySlug(slug),
  ]);
  if (!project || !group) return {};

  const idx = group.posts.findIndex((p) => p.slug === postSlug);
  if (idx < 0) return {};
  const post = group.posts[idx];

  const metaTitle = post.meta?.title?.trim() || post.title;
  const titleWithoutGeneratedSuffix = stripGeneratedTitleSuffix(metaTitle, project.title, SITE_NAME);
  const metaDescription = post.meta?.description?.trim() || post.excerpt || undefined;
  const titleForOg = `${titleWithoutGeneratedSuffix} | ${project.title} | ${SITE_NAME}`;
  const canonicalUrl = buildPostCanonicalUrl(slug, postSlug);
  return {
    title: `${titleWithoutGeneratedSuffix} | ${project.title}`,
    description: metaDescription,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: titleForOg,
      description: metaDescription,
      type: 'article',
      url: canonicalUrl,
      images: [post.hero ? { url: post.hero.src, alt: post.hero.alt } : DEFAULT_SOCIAL_IMAGE],
    },
    twitter: {
      card: post.hero ? 'summary_large_image' : 'summary',
      title: titleForOg,
      description: metaDescription,
      images: [post.hero?.src ?? DEFAULT_SOCIAL_IMAGE.url],
    },
  };
}

const furtherReading = new Map([
  ['the-singularity-log/the-hidden-tax-on-senior-engineers', ['ai-enablement', 'See how we introduced AI coding tools at ActiveCampaign']],
  ['the-singularity-log/the-tollbooth-is-gone', ['heinlein', 'See how Heinlein turns a manuscript into book editions']],
  ['on-writing/novel-writing-is-just-engineering-with-more-steps', ['heinlein', 'Explore Heinlein, the writing workspace I built for my novels']],
]);

export default async function ProjectPostPage({ params }: Props) {
  const { slug, postSlug } = await params;

  await redirectIfNumeric(slug, postSlug);

  const [project, group] = await Promise.all([
    getProjectBySlug(slug),
    getGroupBySlug(slug),
  ]);
  if (!project || !group) notFound();

  const posts = group.posts;
  const idx = posts.findIndex((p) => p.slug === postSlug);
  if (idx < 0) notFound();
  const post = posts[idx];
  const relatedStudy = furtherReading.get(`${slug}/${postSlug}`);
  const partIndex = idx + 1;
  const totalCount = posts.length;

  const introHref = slug === 'queer-columns' ? '/queercolumns' : buildGroupIntroUrl(slug);
  const prevPartHref =
    partIndex === 1 ? introHref : buildPostUrl(slug, posts[idx - 1].slug);
  const nextPartHref =
    partIndex < posts.length ? buildPostUrl(slug, posts[idx + 1].slug) : undefined;

  const readingCatalog = await getReadingCatalog();

  const canonicalUrl = buildPostCanonicalUrl(slug, postSlug);
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.meta?.description?.trim() || post.excerpt || undefined,
    datePublished: post.date,
    dateModified: post.updatedDate || post.date,
    author: {
      '@type': 'Person',
      name: post.author || 'Austen Tucker',
      '@id': `${SITE_URL}/#person`,
    },
    publisher: { '@id': `${SITE_URL}/#person` },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    url: canonicalUrl,
    isPartOf: {
      '@type': 'CreativeWorkSeries',
      name: project.title,
      url: `${SITE_URL}${introHref}`,
    },
    articleSection: project.category ?? undefined,
    image: absoluteSiteUrl(post.hero?.src ?? DEFAULT_SOCIAL_IMAGE.url),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { name: 'Projects', item: `${SITE_URL}/projects` },
      { name: project.title, item: `${SITE_URL}${introHref}` },
      { name: post.title, item: canonicalUrl },
    ].map((b, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: b.name,
      item: b.item,
    })),
  };

  const categoryLabel = project.category ? (projectCategoryLabels[project.category] ?? project.category) : null;
  const subscriptionAudience = project.category === 'fiction'
    ? 'fiction'
    : project.category === 'writing'
      ? 'essays'
      : 'lab';
  const subscriptionKind = project.category === 'fiction'
    ? 'story'
    : project.category === 'writing'
      ? 'essay'
      : 'build note';
  const readingPiece = readingCatalog.find((candidate) => candidate.canonicalPath === buildPostUrl(slug, postSlug))!;
  const prevTitle = partIndex === 1 ? (slug === 'queer-columns' ? project.title : 'Introduction') : posts[idx - 1].title;

  return (
    <>
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <ReadingContinuityTracker piece={readingPiece} />
      <PieceBar
        backHref={introHref}
        backLabel={project.title}
        title={post.title}
        position={partIndex}
        total={totalCount}
        readingMinutes={readingPiece.readingMinutes}
      />
      <main className="dd-post-main">
        <article className="longform-article">
          <header className={slug === 'the-singularity-log' && postSlug === 'we-forgot-how-to-sit-around-a-campfire' ? 'post-header zoo-title-treatment' : 'post-header'}>
            <Link className="post-header__series" href={introHref}><span aria-hidden="true">← </span>{project.title}</Link>
            <h1>{post.title}</h1>
            {post.excerpt ? <p className="post-header__lede">{post.excerpt}</p> : null}
            <p className="post-header__meta">
              {post.author ? `${post.author} · ` : ''}{formatSiteDate(post.date)} · Part {partNum(partIndex)} of {partNum(posts.length)}
            </p>
            {relatedStudy && (
              <a className="related-study" href={`https://work.thearcades.me/work/${relatedStudy[0]}?utm_source=thearcades&utm_medium=site&utm_campaign=professional_handoff&utm_content=${postSlug}`}>
                {relatedStudy[1]} <span aria-hidden="true">→</span>
              </a>
            )}
          </header>

          <ReaderTelemetry key={readingPiece.canonicalPath} canonicalId={readingPiece.canonicalPath} contentType={readingPiece.contentType} placement="reader-body" destination="none"><MarkdownPostBody markdown={post.markdownBody} /></ReaderTelemetry>
        </article>

        <NextInSeries
          canonicalId={readingPiece.canonicalPath}
          contentType={readingPiece.contentType}
          seriesTitle={project.title}
          next={nextPartHref ? { href: nextPartHref, title: posts[idx + 1].title, partNumber: partIndex + 1, totalParts: totalCount } : undefined}
        />

        {slug !== 'queer-columns' && (
          <EndOfPieceSubscribe
            audience={subscriptionAudience}
            source="post-end"
            kind={subscriptionKind}
            seriesTitle={project.title}
            totalParts={posts.length}
            seriesActive={project.status === 'active'}
          />
        )}

        {slug === 'birdo' ? <BirdoReading /> : slug !== 'queer-columns' && <EssayBookCard />}

        <ReadingNextSteps piece={readingPiece} catalog={readingCatalog} skipNext />

        <footer style={{ marginTop: '4rem', paddingTop: '2rem', borderTop: '1px solid var(--border)' }}>
          <PieceActions
            title={post.title}
            readHref={buildPostUrl(slug, postSlug)}
            pdfHref={`${buildPostUrl(slug, postSlug)}/pdf`}
            shareUrl={canonicalUrl}
            showRead={false}
          />
          {slug === 'queer-columns' && (
            <section className={`${queerColumnsStyles.signup} ${queerColumnsStyles.signupInline}`} aria-labelledby="signup-title">
              <div>
                <h2 id="signup-title">Get the next Queer Columns issue</h2>
                <p>One essay a month, sent to your inbox.</p>
              </div>
              <div className={queerColumnsStyles.signupForm}>
                <SubscriptionForm source="post" audiences={['queer-columns']} updateMode="add" magnet="carl" submitLabel="Send confirmation email" successMessage="Check your inbox to confirm your subscription." />
              </div>
            </section>
          )}
          {slug === 'queer-columns' && <EssayBookCard />}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            {prevPartHref ? (
              <Link href={prevPartHref} style={{ display: 'inline-flex', minHeight: '44px', alignItems: 'center', color: 'var(--neon-pink)', textDecoration: 'none', fontSize: '1.125rem' }}>
                ← {prevTitle}
              </Link>
            ) : <span />}
          </div>
        </footer>
      </main>
    </>
  );
}
