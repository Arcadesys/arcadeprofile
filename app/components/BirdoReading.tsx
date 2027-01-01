import Link from 'next/link';

export default function BirdoReading() {
  return (
    <aside aria-labelledby="beyond-birdo" style={{ marginBlock: '2rem', lineHeight: 1.6 }}>
      <h2 id="beyond-birdo">Beyond Birdo</h2>
      <p>
        I spent three columns tracking what Nintendo called Birdo. In{' '}
        <Link href="/projects/pride-essays/wicked-little-town">Wicked Little Town</Link>,
        I tell the story of the first time I heard someone use the word “trans”
        in an ordinary conversation. It happened on furry IRC.
      </p>
      <p>
        Who gets to decide who belongs? I followed that question into fiction with{' '}
        <Link href="/books/estelles-children">Estelle’s Children</Link>, a novel
        about a family of trans witches and the fight over who gets to learn magic.
      </p>
    </aside>
  );
}
