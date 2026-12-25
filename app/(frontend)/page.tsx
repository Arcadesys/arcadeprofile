import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { connection } from 'next/server';

import BookActions from '@/app/components/BookActions';

import ContinueReadingBanner from '@/app/components/ContinueReadingBanner';
import FeaturedCollectionCard from '@/app/components/FeaturedCollectionCard';
import SubscriptionForm from '@/app/components/SubscriptionForm';
import { buildPostDiscoveryUrl } from '@/lib/post-canonical';
import { getAllPosts, buildPostUrlMap } from '@/lib/blog';
import { formatSiteDate } from '@/lib/site-time';
import { SITE_NAME, SITE_PROMISE_HEADLINE, SITE_PROMISE_LINE } from '@/lib/site-brand';
import { SITE_URL } from '@/lib/site-url';
import { ZOO_FEATURED_COLLECTION } from '@/lib/zoo-collection-meta';
import { getBook } from '@/data/books';
import { getReadingCatalog } from '@/lib/reading-catalog';
import moxieHero480 from '@/public/images/moxie/moxie-sitting-text-gaze-480.webp';
import moxieHero960 from '@/public/images/moxie/moxie-sitting-text-gaze-960.webp';
import moxieHero1536 from '@/public/images/moxie/moxie-sitting-text-gaze.webp';

import styles from './home.module.css';

const RECENT_POSTS_MAX = 4;
const estelle = getBook('estelles-children')!;
const homeTitle = SITE_PROMISE_HEADLINE.replace(/\.$/, '');
const homepageDescription = 'Strange fiction with heart by Austen Tucker. Everything here used to be something else. Find what to read next and get Carl free with the newsletter.';

export const metadata: Metadata = {
  title: homeTitle,
  description: homepageDescription,
  openGraph: {
    title: `${homeTitle} | ${SITE_NAME}`,
    description: homepageDescription,
    url: SITE_URL,
  },
  twitter: {
    title: `${homeTitle} | ${SITE_NAME}`,
    description: homepageDescription,
  },
};

export default async function HomePage() {
  if (process.env.SCHEDULED_ESSAY_MARKDOWN) await connection();
  const [posts, urlMap, readingCatalog] = await Promise.all([getAllPosts(), buildPostUrlMap(), getReadingCatalog()]);
  const recentPosts = posts.filter((post) => urlMap.has(post.slug)).slice(0, RECENT_POSTS_MAX).map((post) => {
    const location = urlMap.get(post.slug)!;
    const href = buildPostDiscoveryUrl(location.groupSlug, post.slug);
    return { ...post, href, groupTitle: location.groupTitle };
  });

  return (
    <main id="arcades-home" className={styles.main}>
      <header className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.byline}>Out now: Estelle&apos;s Children, by Austen Tucker</p>
          <h1 className={styles.title}>{estelle.synopsis?.[0]}</h1>
          <p className={styles.subhead}>A novel about trans inheritance, chosen family, and what happens when the people who opened the door become the ones holding the keys.</p>
          <BookActions book={estelle} purchaseOnly placement="home_estelle" />
          <Link className={styles.entryPathAction} href="/books/estelles-children">Explore Estelle&apos;s Children <span aria-hidden="true">→</span></Link>
          <div className={styles.heroSignup} id="carl-signup">
            <p>Not ready to buy? Get the story “Carl” free.</p>
            <SubscriptionForm
              source="home-hero"
              audiences={['all']}
              updateMode="add"
              magnet="carl"
              presentation="compact"
              showGiftDetails={false}
              submitLabel="Get Carl free"
            />
          </div>
        </div>
        {estelle.coverImage ? <Image className={styles.heroCover} src={estelle.coverImage} alt={estelle.coverAlt ?? `Cover of ${estelle.title}.`} width={900} height={1440} sizes="(max-width: 800px) 140px, 380px" loading="eager" fetchPriority="high" /> : null}
      </header>

      <section className={styles.entryPaths} aria-labelledby="home-entry-paths-heading">
        <h2 id="home-entry-paths-heading">{SITE_PROMISE_LINE}</h2>
        <p className={styles.entryIntro}>{SITE_PROMISE_HEADLINE} Speculative fiction and essays by Austen Tucker. Choose what brought you here.</p>
        <ul>
          <li>
            <h3>Read fiction</h3>
            <p>Start <em>It Takes a Zoo</em> with “Cold Boot.”</p>
            <Link className={styles.entryPathAction} href="/novels/it-takes-a-zoo/cold-boot">Read Cold Boot <span aria-hidden="true">→</span></Link>
            <p className={styles.entryPathMore}><Link href="/stories">All fiction</Link></p>
          </li>
          <li>
            <h3>Read essays and columns</h3>
            <p>Begin with “The Safe Door,” a Queer Columns essay.</p>
            <Link className={styles.entryPathAction} href="/projects/queer-columns/the-safe-door">Read The Safe Door <span aria-hidden="true">→</span></Link>
            <p className={styles.entryPathMore}><Link href="/essays">All essays</Link></p>
          </li>
          <li>
            <h3>Explore professional work</h3>
            <p>See professional projects, case studies, and writing.</p>
            <a className={styles.entryPathAction} href="https://work.thearcades.me/?utm_source=thearcades&utm_medium=site&utm_campaign=professional_handoff&utm_content=home_entry">
              Visit the work site <span aria-hidden="true">↗</span>
            </a>
          </li>
        </ul>
        <Link className={styles.button} href="/start">Start Here <span aria-hidden="true">→</span></Link>
      </section>

      <div className={styles.resume}>
        <ContinueReadingBanner availablePaths={readingCatalog.map((piece) => piece.canonicalPath)} />
      </div>

      <section className={styles.recent} aria-labelledby="recent-heading">
        <div className={styles.recentHeader}>
          <h2 id="recent-heading">Latest on the blog</h2>
          <Link className={styles.latestLink} href="/latest">Read the whole blog <span aria-hidden="true">→</span></Link>
        </div>
        {recentPosts.length ? <ol className={styles.recentList}>{recentPosts.map((post) => (
          <li className={styles.recentRow} key={post.slug}>
            <p className={styles.recentMeta}>{post.groupTitle}<br />{formatSiteDate(post.date)}</p>
            <div>
              <h3><Link href={post.href}>{post.title}</Link></h3>
              {post.excerpt ? <p className={styles.recentExcerpt}>{post.excerpt}</p> : null}
            </div>
          </li>
        ))}</ol> : <p>No recent publications are available yet.</p>}
      </section>

      <section className={styles.release} aria-labelledby="estelle-release-heading">
        {estelle.coverImage ? <Image className={styles.releaseCover} src={estelle.coverImage} alt={estelle.coverAlt ?? `Cover of ${estelle.title}.`} width={900} height={1440} sizes="(max-width: 700px) 200px, 220px" /> : null}
        <div className={styles.releaseCopy}>
          <p className={styles.eyebrow}>Out now</p>
          <h2 id="estelle-release-heading">Estelle&apos;s Children</h2>
          {estelle.synopsis?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <p>Out now in ebook and paperback.</p>
          <BookActions book={estelle} placement="home_estelle" />
          <Link className={styles.entryPathAction} href="/books/estelles-children">Explore Estelle&apos;s Children <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <FeaturedCollectionCard collection={ZOO_FEATURED_COLLECTION} placement="home" />

      <section className={styles.signup} aria-labelledby="home-signup-heading">
        <div className={styles.portrait}>
          <picture>
            <source
              type="image/webp"
              srcSet={`${moxieHero480.src} 480w, ${moxieHero960.src} 960w, ${moxieHero1536.src} 1536w`}
              sizes="(max-width: 800px) 100vw, 30rem"
            />
            <img
              src={moxieHero960.src}
              alt="Moxie, an orange fox with purple glasses and a magenta forelock, sits and glances to the side."
              width="1536"
              height="1024"
              loading="lazy"
              decoding="async"
            />
          </picture>
        </div>
        <div className={styles.signupCopy}>
          <h2 id="home-signup-heading">Get <em>Carl</em> free</h2>
          <p>An aging android who only knows how to keep working. PDF and EPUB, free with your signup.</p>
          <a className={styles.button} href="#carl-signup">Sign up above <span aria-hidden="true">↑</span></a>
        </div>
      </section>
    </main>
  );
}
