import Image from 'next/image';
import Link from 'next/link';

import { bookPath, getBook } from '@/data/books';
import BookActions from './BookActions';
import styles from './EssayBookCard.module.css';

/** Estelle's Children, shown after every essay. */
export default function EssayBookCard() {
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
        <BookActions book={book} purchaseOnly placement="estelle_essay_end" />
      </div>
    </aside>
  );
}
