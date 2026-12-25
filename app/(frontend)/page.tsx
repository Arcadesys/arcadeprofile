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
import { bookPath, getBook } from '@/data/books';
import { getReadingCatalog } from '@/lib/reading-catalog';
import moxieHero480 from '@/public/images/moxie/moxie-sitting-text-gaze-480.webp';
import moxieHero960 from '@/public/images/moxie/moxie-sitting-text-gaze-960.webp';
import moxieHero1536 from '@/public/images/moxie/moxie-sitting-text-gaze.webp';

import styles from './home.module.css';

const RECENT_POSTS_MAX = 4;
const estelle = getBook('estelles-children')!;
const prices = estelle.actions.flatMap((action) => action.kind === 'purchase' && action.price ? [Number(action.price)] : []);
const readingLists = estelle.actions.filter((action) => action.external && action.kind !== 'purchase');
const homeTitle = `Austen Tucker — ${SITE_PROMISE_HEADLINE.replace(/\.$/, '')}`;
const homepageDescription = "Discover Estelle’s Children, a queer fantasy by Austen Tucker. Get the book on Kindle or in paperback, or sign up to read the opening story, Broomsticks, free.";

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
      <header className={styles.hero} aria-labelledby="estelle-release-heading">
        <div className={styles.intro}>
          <p className={styles.byline}>A fantasy novel by Austen Tucker</p>
          <h1 id="estelle-release-heading" className={styles.title}>{estelle.title}</h1>
        </div>
        {estelle.coverImage ? (
          <div className={styles.cover}>
            <Image
              src={estelle.coverImage}
              alt={estelle.coverAlt ?? `Cover of ${estelle.title}.`}
              width={900}
              height={1440}
              sizes="(max-width: 700px) 32vw, (max-width: 1100px) 29vw, 320px"
              preload
            />
          </div>
        ) : null}
        <div className={styles.heroCopy}>
          <p className={styles.hook}>{estelle.synopsis?.[0]}</p>
          <p className={styles.synopsis}>{estelle.synopsis?.[1]}</p>
          <div className={styles.heroActions}>
            <details className={styles.editions}>
              <summary className={styles.button}>
                Get the book{prices.length ? ` · from $${Math.min(...prices).toFixed(2)}` : ''}
              </summary>
              <BookActions book={estelle} purchaseOnly placement="home_estelle" />
            </details>
            <a className={styles.sample} href="#home-signup-heading" data-analytics-placement="home_sample">
              Read the opening story free <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className={styles.bookLinks}>
            <Link href={bookPath(estelle)}>Book details</Link>
            {readingLists.map((action) => (
              <a key={action.href} href={action.href} target="_blank" rel="noreferrer">{action.label}</a>
            ))}
          </div>
        </div>
      </header>

      <section className={styles.signup} aria-labelledby="home-signup-heading">
        <div>
          <h2 id="home-signup-heading" tabIndex={-1}>Read <em>Broomsticks</em> free</h2>
          <p className={styles.signupCopy}>
            Sign up for fiction updates and download the opening story of <em>{estelle.title}</em> in PDF and EPUB.
            Confirm your subscription by email.
          </p>
        </div>
        <SubscriptionForm
          source="home-hero"
          audiences={['fiction']}
          updateMode="add"
          magnet="subscriber-exclusive"
          presentation="compact"
          showGiftDetails={false}
          submitLabel="Get Broomsticks free"
          successMessage="Your copy of Broomsticks is ready to download."
        />
      </section>

      <section className={styles.author} aria-labelledby="home-author-heading">
        <div>
          <h2 id="home-author-heading">Meet Austen Tucker</h2>
          <p className={styles.promise}>{SITE_PROMISE_LINE}</p>
          <p>I’m a Chicago writer of speculative fiction and essays. {SITE_PROMISE_HEADLINE}</p>
          <div className={styles.authorLinks}>
            <Link className={styles.latestLink} href="/bio">About me <span aria-hidden="true">→</span></Link>
            <Link className={styles.latestLink} href="/start">Start Here <span aria-hidden="true">→</span></Link>
            <Link className={styles.latestLink} href="/latest">Blog <span aria-hidden="true">→</span></Link>
          </div>
        </div>
        <div className={styles.portrait}>
          <picture>
            <source
              type="image/webp"
              srcSet={`${moxieHero480.src} 480w, ${moxieHero960.src} 960w, ${moxieHero1536.src} 1536w`}
              sizes="(max-width: 700px) 65vw, 270px"
            />
            <img
              src={moxieHero960.src}
              alt="Moxie, an orange fox with purple glasses and a magenta forelock, sits and glances to the side."
              width="1536"
              height="1024"
              decoding="async"
              loading="lazy"
            />
          </picture>
        </div>
      </section>

      <section className={styles.entryPaths} aria-labelledby="home-entry-paths-heading">
        <h2 id="home-entry-paths-heading">Choose what brought you here</h2>
        <ul>
          <li>
            <h3>Read fiction</h3>
            <p>Start <em>It Takes a Zoo</em> with “Cold Boot.”</p>
            <Link className={styles.entryPathAction} href="/novels/it-takes-a-zoo/cold-boot">Read Cold Boot <span aria-hidden="true">→</span></Link>
            <p className={styles.entryPathMore}><Link href="/bookshelf">Bookshelf</Link><Link href="/stories">All fiction</Link></p>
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

      <FeaturedCollectionCard collection={ZOO_FEATURED_COLLECTION} placement="home" />
    </main>
  );
}
