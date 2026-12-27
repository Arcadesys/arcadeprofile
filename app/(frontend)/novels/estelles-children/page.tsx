import fs from 'node:fs';
import path from 'node:path';

import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';

import BookActions from '@/app/components/BookActions';
import MarkdownPostBody from '@/app/components/MarkdownPostBody';
import { getBook } from '@/data/books';
import { SITE_NAME } from '@/lib/site-brand';
import SubscriptionForm from '@/app/components/SubscriptionForm';

import styles from './estelles-children.module.css';

const book = getBook('estelles-children')!;
const title = "Estelle's Children";
const description = book.description;
const pagePath = '/novels/estelles-children';
const sample = fs.readFileSync(
  path.join(process.cwd(), 'content/novels/estelles-children/interview-charlie.md'),
  'utf8',
);

export const metadata: Metadata = {
  title: `${title} — Preview`,
  description,
  alternates: { canonical: pagePath },
  openGraph: {
    type: 'website',
    title: `${title} — Preview | ${SITE_NAME}`,
    description,
    url: pagePath,
  },
  twitter: { card: 'summary', title: `${title} — Preview`, description },
};

export default function EstellesChildrenPreviewPage() {
  return (
    <main className={styles.main}>
      <article className={styles.preview}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/start">Start here</Link>
        </nav>

        <header className={styles.header}>
          {book.coverImage ? <Image className={styles.cover} src={book.coverImage} alt={book.coverAlt ?? `Cover of ${title}.`} width={900} height={1440} sizes="(max-width: 700px) 200px, 280px" priority /> : null}
          <p className={styles.eyebrow}>A novel · preview</p>
          <h1>{title}</h1>
          <p className={styles.lede}>{book.editionNote}</p>
          <BookActions book={book} placement="estelle_preview" />
          <p className={styles.lede}>{book.synopsis?.[0]}</p>
        </header>

        <section aria-labelledby="about-heading" className={styles.section}>
          <h2 id="about-heading">About this book</h2>
          {book.synopsis?.slice(1).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </section>

        <section aria-labelledby="sample-heading" className={styles.section}>
          <p className={styles.eyebrow}>Free sample</p>
          <h2 id="sample-heading">Interview: Charlie</h2>
          <p>One complete chapter from early in the book. Claire, the interviewer, speaks in italics.</p>
          <div className={styles.sample}>
            <MarkdownPostBody markdown={sample} />
          </div>
          <h3 className={styles.keepReading}>Keep reading {title}</h3>
          <BookActions book={book} purchaseOnly placement="estelle_preview" />
        </section>

        <section aria-labelledby="opening-heading" className={styles.section}>
          <h2 id="opening-heading">Read the opening story first</h2>
          <p className={styles.signupIntro}><em>Broomsticks</em> tells the story of the afternoon Charlie remembers. Get it free by email.</p>
          <SubscriptionForm
            source="novel-preview"
            audiences={['fiction']}
            updateMode="add"
            magnet="subscriber-exclusive"
            submitLabel="Send me Broomsticks"
          />
        </section>

        <p className={styles.backLink}><Link href="/start">Explore more writing and projects</Link></p>
      </article>
    </main>
  );
}
