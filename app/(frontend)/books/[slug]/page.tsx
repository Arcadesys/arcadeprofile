import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { BOOKS, bookPath, bookStatusLabel, getBook, type BookInfo } from '@/data/books';
import { JsonLd } from '@/lib/structured-data';
import { SITE_NAME } from '@/lib/site-brand';
import { bookJsonLd } from '@/lib/book-schema';
import { BookShare } from '@/app/components/PieceActions';
import { absoluteSiteUrl } from '@/lib/site-url';
import BookActions from '@/app/components/BookActions';

import styles from '../books.module.css';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return BOOKS.map((book) => ({ slug: book.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const book = getBook(slug);
  if (!book) return {};

  const path = bookPath(book);
  const title = `${book.title} · ${book.author ?? 'Austen Tucker'}`;
  const description = book.slug === 'estelles-children'
    ? "Lady Estelle gives trans kids a hot meal and a spellbook. A century later, who gets to learn magic? Read about Estelle's Children, a fantasy by Austen Tucker."
    : book.slug === 'a-fuzzy-place'
      ? 'Find A Fuzzy Place by Austen Crowder on Kindle. This collection of stories and memoir explores identity and community over a decade in furry fandom.'
      : book.description;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'book',
      title: `${book.title} | ${SITE_NAME}`,
      description,
      url: path,
      images: book.coverImage
        ? [{ url: book.coverImage, alt: book.coverAlt ?? `Cover of ${book.title}.` }]
        : undefined,
    },
    twitter: {
      card: book.coverImage ? 'summary_large_image' : 'summary',
      title,
      description,
      images: book.coverImage ? [book.coverImage] : undefined,
    },
  };
}

function Cover({ book }: { book: BookInfo }) {
  return (
    <div className={styles.coverFrame}>
      {book.coverImage ? (
        <Image
          src={book.coverImage}
          alt={book.coverAlt ?? `Cover of ${book.title}.`}
          width={600}
          height={900}
          sizes="(max-width: 760px) 78vw, 340px"
          priority
        />
      ) : (
        <div className={styles.fallbackCover} aria-hidden="true">
          <span>{book.publisher ?? 'The Arcades'}</span>
          <strong>{book.title}</strong>
          <small>Austen Tucker</small>
        </div>
      )}
    </div>
  );
}

export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  const book = getBook(slug);
  if (!book) notFound();

  const nextBook = book.nextSlug ? getBook(book.nextSlug) : undefined;
  const jsonLd = bookJsonLd(book);

  const permanentHomeCopy =
    book.stage === 'development'
      ? 'This book is in development. Cover art, release details, and formats will collect here as they become real.'
      : book.stage === 'forthcoming' && !book.releaseDate
        ? 'This is the permanent home for this edition. Release links and formats will appear here as publication gets closer.'
        : null;

  return (
    <main className={styles.main}>
      <JsonLd data={jsonLd} />
      <div className={styles.shell}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/books">← All books</Link>
        </nav>

        <article className={styles.detailHero}>
          <div className={styles.detailCover}>
            <Cover book={book} />
          </div>
          <div className={styles.detailBody}>
            <p className={styles.status}>{bookStatusLabel(book)}</p>
            <h1>{book.title}</h1>
            {(book.synopsis ?? [book.description]).map((paragraph) => (
              <p className={styles.detailDescription} key={paragraph}>{paragraph}</p>
            ))}

            <ul className={styles.metadata} aria-label="Book details">
              <li>By {book.author ?? 'Austen Tucker'}</li>
              {book.format ? <li>{book.format}</li> : null}
              {book.publisher ? <li>{book.publisher}</li> : null}
              {book.releaseDate && book.stage === 'available' ? (
                <li>
                  Published <time dateTime={book.releaseDate}>
                    {new Date(book.releaseDate).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })}
                  </time>
                </li>
              ) : null}
              {book.pageCounts ? (
                <>
                  <li>{`Kindle · ${book.pageCounts.kindle} pages`}</li>
                  <li>{`Paperback · ${book.pageCounts.paperback} pages`}</li>
                  {book.paperback ? <li>{`Paperback ISBN ${book.paperback.isbn}`}</li> : null}
                </>
              ) : null}
              {book.series ? (
                <li>
                  {book.series}{book.seriesPosition ? ` · Book ${book.seriesPosition}` : ''}
                </li>
              ) : null}
            </ul>

            {book.editionNote ? <p className={styles.editionNote}>{book.editionNote}</p> : null}
            {permanentHomeCopy ? <p className={styles.permanentHome}>{permanentHomeCopy}</p> : null}

            <BookActions book={book} placement={book.slug === 'estelles-children' ? 'estelle_detail' : undefined} />
            <BookShare title={book.title} url={absoluteSiteUrl(bookPath(book))} />
          </div>
        </article>

        {nextBook ? (
          <aside className={styles.nextShelf} aria-labelledby="next-book-heading">
            <p className={styles.kicker}>Next on the shelf</p>
            <h2 id="next-book-heading">{nextBook.title}</h2>
            <p>{nextBook.description}</p>
            <Link href={bookPath(nextBook)}>Explore {nextBook.title} <span aria-hidden="true">→</span></Link>
          </aside>
        ) : null}
      </div>
    </main>
  );
}
