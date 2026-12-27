import Image from 'next/image';
import Link from 'next/link';

import { bookPath, getBook } from '@/data/books';
import BookActions from './BookActions';
import styles from './EssayBookCard.module.css';

type Props = {
  placement?: 'estelle_essay_end' | 'estelle_start';
  showSample?: boolean;
};

/** Estelle's Children, shown after every essay and at the top of the Start page. */
export default function EssayBookCard({ placement = 'estelle_essay_end', showSample = false }: Props) {
  const book = getBook('estelles-children')!;
  return (
    <aside className={styles.card} aria-labelledby="essay-book-heading">
      {book.coverImage ? (
        <Image className={styles.cover} src={book.coverImage} alt={book.coverAlt ?? `Cover of ${book.title}.`} width={900} height={1440} sizes="160px" />
      ) : null}
      <div className={styles.body}>
        <p className={styles.eyebrow}>A novel by Austen Tucker</p>
        <h2 id="essay-book-heading"><Link href={bookPath(book)}>{book.title}</Link></h2>
        <p>{book.synopsis?.[0]}</p>
        <BookActions book={book} purchaseOnly placement={placement} />
        {showSample ? (
          <p className={styles.sample}><Link href="/novels/estelles-children#sample-heading">Read a free sample</Link></p>
        ) : null}
      </div>
    </aside>
  );
}
