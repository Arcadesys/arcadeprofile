import Link from 'next/link';
import styles from './EssayEntry.module.css';

export default function EssayEntry() {
  return (
    <Link className={styles.entry} href="/projects/arcade-blog/communities-are-magic-spells-and-spells-can-be-broken" data-analytics-placement="featured_essay">
      <span>Read the essay</span>
      Communities Are Magic Spells, and Spells Can Be Broken
    </Link>
  );
}
