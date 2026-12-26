import type { Metadata } from 'next';
import { SITE_NAME } from '@/lib/site-brand';
import Image from 'next/image';
import Link from 'next/link';
import FreePlayColophon from '@/app/components/FreePlayColophon';
import BookActions from '@/app/components/BookActions';
import ContinueReadingBanner from '@/app/components/ContinueReadingBanner';
import StartReadingShelf from '@/app/components/StartReadingShelf';
import { getReadingCatalog } from '@/lib/reading-catalog';
import { getStartReadingShelf } from '@/lib/reader-discovery';
import { DEFAULT_SOCIAL_IMAGE } from '@/lib/social-image';
import { BOOKS, bookPath, bookStatusLabel } from '@/data/books';

import styles from './bookshelf.module.css';

const description = 'Published fiction by Austen Tucker: books, short stories to read online, and a publication history dating back to 2005.';

export const metadata: Metadata = {
  title: 'Bookshelf',
  description,
  alternates: { canonical: '/bookshelf' },
  openGraph: {
    type: 'website',
    title: `Bookshelf | ${SITE_NAME}`,
    description,
    url: '/bookshelf',
    images: [DEFAULT_SOCIAL_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Bookshelf | ${SITE_NAME}`,
    description,
    images: [DEFAULT_SOCIAL_IMAGE.url],
  },
};

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export default async function BookshelfPage() {
  const [shelf, catalog] = await Promise.all([getStartReadingShelf(), getReadingCatalog()]);
  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1>Bookshelf</h1>
        <p>Published books and stories, from my first pieces in print to fiction you can read right here.</p>
        <Link className={styles.catalogLink} href="/books">Full book catalog and forthcoming releases <span aria-hidden="true">→</span></Link>
        <FreePlayColophon variant="lockup" size={200} />
      </header>

      <ContinueReadingBanner availablePaths={catalog.filter((piece) => piece.contentType !== 'essay').map((piece) => piece.canonicalPath)} />
      <StartReadingShelf items={shelf.filter((piece) => piece.kind === 'fiction')} heading="Read a story" description="Two places to start." />
      <p className={styles.browse}><Link href="/stories">Browse all stories and serial fiction <span aria-hidden="true">→</span></Link></p>

      <section className={styles.shelf} aria-labelledby="bookshelf-books-heading">
        <h2 id="bookshelf-books-heading">Books</h2>
        <ul>
          {BOOKS.filter((book) => book.stage === 'available' || book.stage === 'out-of-print').map((book) => (
            <li key={book.slug}>
              {book.coverImage
                ? <Image className={styles.cover} src={book.coverImage} alt={book.coverAlt ?? `Cover of ${book.title}.`} width={600} height={900} sizes="(max-width: 720px) 60vw, 240px" />
                : <div className={styles.coverPlaceholder} aria-hidden="true"><span>{book.title}</span></div>}
              <div className={styles.bookCopy}>
                <p className={styles.bookMeta}>{book.format ?? 'Book'} · {bookStatusLabel(book)}</p>
                <h3><Link href={bookPath(book)}>{book.title}</Link></h3>
                {book.publisher ? <p className={styles.bookPublisher}>{book.publisher}</p> : null}
                <p className={styles.bookPublisher}>{book.description}</p>
                <BookActions book={book} purchaseOnly />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <h2 className={styles.historyHeading}>Publication history</h2>
      <p className={styles.groupIntro}>Earlier fiction, poetry, live performances, and archival holdings. For nonfiction publications, visit the <Link href="/latest#external-essays">Blog</Link>.</p>
      <section className={styles.group}>
        <h2>As Austen Crowder</h2>
        <div>
          <h3 id="archival-collections">Archival collections</h3>
          <ul>
            <li>
              <strong>&ldquo;Videogame Censorship, LGBT, and Birdo&rdquo; (Parts I–III)</strong>{' '}
              — First published in <em>The Bilerico Project</em>, December 19–21, 2009.
              <p>
                <Link href="/projects/birdo/part-i">Read Part I</Link>
                {' · '}
                <Link href="/projects/birdo/part-ii">Read Part II</Link>
                {' · '}
                <Link href="/projects/birdo/part-iii">Read Part III</Link>
              </p>
              All three installments are preserved in the
              LGBTQ Game Archive collection at the Brian Sutton-Smith Library and Archives of Play,
              The Strong National Museum of Play (collection 120.4257, Series II;
              Parts I–III: A205.pdf, A126.pdf, A204.pdf).
              <br />
              <span className={styles.note}>
                <Ext href="https://www.museumofplay.org/app/uploads/2021/09/Finding-Aid-to-the-LGBTQ-Game-Archive-collection_020321.pdf#page=13">Museum finding aid — Parts I and III (p. 13)</Ext>
                {' · '}
                <Ext href="https://www.museumofplay.org/app/uploads/2021/09/Finding-Aid-to-the-LGBTQ-Game-Archive-collection_020321.pdf#page=10">Museum finding aid — Part II (p. 10)</Ext>
                {' · '}
                <Ext href="https://lgbtqgamearchive.com/2015/09/11/birdo/">LGBTQ Video Game Archive — Birdo entry and citations</Ext>
                {' · '}
                <Ext href="https://www.museumofplay.org/collections/research-access/">Museum research access</Ext>.
              </span>
            </li>
          </ul>

          <h3>Anthology contributions</h3>
          <ul>
            <li>
              <strong>&ldquo;Parts of the Whole&rdquo;</strong> in{' '}
              <em>Different Worlds, Different Skins, Vol. 2</em> (Will A. Sanborn, ed., Anthropomorphic
              Dreams Publishing, 2010).{' '}
              <Ext href="https://www.amazon.com/Different-Worlds-Different-Skins-Humanitys/dp/1456318977">Amazon</Ext>
              {' · '}
              <Ext href="https://www.goodreads.com/en/book/show/11078410">Goodreads</Ext>
              <br />
              <span className={styles.note}>
                The anthology was a 2010{' '}
                <Ext href="https://ursamajorawards.org/UMA_2010.htm">Ursa Major Award finalist</Ext>{' '}
                for Best Anthropomorphic Other Literary Work. Reprinted in <em>A Fuzzy Place</em>.
              </span>
            </li>
            <li>
              <strong>&ldquo;Carl&rdquo;</strong> in{' '}
              <em>Alone in the Dark: Anthropomorphic Tales of the Things That Go Bump in the Night</em>{' '}
              (Will A. Sanborn, ed., Anthropomorphic Dreams Publishing, 2008).{' '}
              <Ext href="https://www.amazon.com/Alone-Dark-Anthropomorphic-Tales-Things/dp/144043865X">Amazon</Ext>
              {' · '}
              <Ext href="http://www.anthrodreams.com/wordpress/2009/07/18/alone-in-the-dark/">publisher page</Ext>
            </li>
          </ul>

          <h3>Find me on</h3>
          <ul>
            <li>
              <Ext href="https://www.amazon.com/Austen-Crowder/e/B00IUJF5PI">Amazon author page</Ext>
            </li>
            <li>
              <Ext href="https://www.goodreads.com/author/show/4509394.Austen_Crowder">Goodreads author page</Ext>
            </li>
            <li>
              <Ext href="https://baddogbooks.com/product-cat/authors/austen-crowder/">Bad Dog Books author page</Ext>
            </li>
            <li>
              <Ext href="https://en.wikifur.com/wiki/Austen_Crowder">WikiFur — Austen Crowder</Ext>
            </li>
            <li>
              <Ext href="https://furrywritersguild.com/2015/02/15/member-spotlight-austen-crowder/">
                Furry Writers&apos; Guild — Member Spotlight (2015)
              </Ext>
            </li>
            <li>
              <Ext href="https://about.me/austencrowder">about.me/austencrowder</Ext>
            </li>
          </ul>
        </div>
      </section>

      {/* As Slyford T. Rabbit */}
      <section className={styles.group}>
        <h2>As Slyford T. Rabbit</h2>
        <div>
          <p className={styles.groupIntro}>
            Short fiction and poetry in <em>Anthro</em> magazine, 2006–2007.
          </p>

          <h3>Short fiction</h3>
          <ul>
            <li>
              <Ext href="http://anthrozine.com/stry/foxtails.html">&ldquo;Foxtails&rdquo;</Ext>{' '}
              — <em>Anthro</em> #13 (Sep/Oct 2007).
            </li>
          </ul>

          <h3>Poetry</h3>
          <ul>
            <li>
              &ldquo;Terry Never Came Back&rdquo; — <em>Anthro</em> #13 (Sep/Oct 2007).{' '}
              <Ext href="http://anthrozine.com/site/anthrology-3.html">ANTHROlogy THREE</Ext>
            </li>
            <li>
              &ldquo;Tryst Tail&rdquo; — <em>Anthro</em> #11 (May/Jun 2007).{' '}
              <Ext href="http://anthrozine.com/site/anthrology-2.html">ANTHROlogy TWO</Ext>
            </li>
            <li>
              &ldquo;Childhood Memories&rdquo; — <em>Anthro</em> #10 (Mar/Apr 2007).{' '}
              <Ext href="http://anthrozine.com/site/anthrology-2.html">ANTHROlogy TWO</Ext>
            </li>
            <li>
              &ldquo;Cat and Rabbit&rdquo; — <em>Anthro</em> #9 (Jan/Feb 2007).{' '}
              <Ext href="http://anthrozine.com/site/anthrology-2.html">ANTHROlogy TWO</Ext>
            </li>
            <li>
              &ldquo;For Those Who Stand Apart&rdquo; — <em>Anthro</em> #8 (Nov/Dec 2006).{' '}
              <Ext href="http://anthrozine.com/site/anthrology-2.html">ANTHROlogy TWO</Ext>
            </li>
          </ul>

          <h3>Live appearances</h3>
          <ul>
            <li>
              Writing Track participant, <strong>Mephit Fur Meet 2007</strong>.
            </li>
          </ul>

          <h3>Find me on</h3>
          <ul>
            <li>
              <Ext href="https://www.furaffinity.net/user/slyford">FurAffinity gallery (slyford)</Ext>
            </li>
            <li>
              <Ext href="http://en.wikifur.com/wiki/Slyford_T._Rabbit">WikiFur — Slyford T. Rabbit</Ext>
            </li>
          </ul>
        </div>
      </section>

      {/* As Sly Rabbit */}
      <section className={styles.group}>
        <h2>As Sly Rabbit</h2>
        <div>
          <ul>
            <li>
              <strong>&ldquo;Velveteen&rdquo;</strong> — live performance at the{' '}
              <strong>Midwest FurFest 2005 Variety Show</strong>. A sad tale of a plush bunny
              named Buster and his owner Max. No surviving recording is known.
            </li>
          </ul>

          <h3>Find me on</h3>
          <ul>
            <li>
              <Ext href="https://en.wikifur.com/wiki/Sly_Rabbit">WikiFur — Sly Rabbit</Ext>
            </li>
          </ul>
        </div>
      </section>

      <p className={styles.footnote}>
        Spotted a missing entry, a broken link, or a published piece I&apos;ve forgotten?{' '}
        <a href="mailto:austen.crowder@gmail.com">Email me</a>.
      </p>
    </main>
  );
}
