import Image from 'next/image';

import { TOY_CATALOG } from '@/data/toys/catalog';
import { buildToyMetadata } from '@/lib/toys/metadata';
import styles from '../message-in-a-bottle/module.module.css';
import shelfStyles from '../toys.module.css';

const toy = TOY_CATALOG.find(({ id }) => id === 'afterglow-run')!;
const PLAY_PATH = '/toys/afterglow-run/play.html';
const cover = {
  src: '/toys/afterglow-run/cover.jpg',
  alt: 'A red convertible slides through a rainy seaside bend while a rival car goes up in flames ahead',
  width: 1200,
  height: 675,
};

export const metadata = buildToyMetadata({
  title: toy.title,
  description: toy.description,
  path: toy.href,
  image: cover,
});

export default function AfterglowRunPage() {
  return (
    <main className={`${shelfStyles.page} ${styles.module}`}>
      <header className={shelfStyles.header}>
        <p className={styles.eyebrow}>Arcade racer · Plays in your browser</p>
        <h1>{toy.title}</h1>
        <p>{toy.description}</p>
      </header>

      <a href={PLAY_PATH} aria-label="Play Afterglow Run">
        <Image
          className={styles.hero}
          src={cover.src}
          alt={cover.alt}
          width={cover.width}
          height={cover.height}
          sizes="(max-width: 1012px) calc(100vw - 32px), 980px"
          priority
        />
      </a>

      <div className={`${styles.intro} ${styles.actions}`}>
        <a className={styles.primary} href={PLAY_PATH}>Start driving →</a>
      </div>

      <section aria-labelledby="how-it-drives" className={styles.details}>
        <h2 id="how-it-drives">How it drives</h2>
        <ul>
          <li>Five timed stages, on a road laid down as you go. Fast, clean driving raises the heat; crashing cools it off.</li>
          <li>There is always a rival to chase. Shove them into a wall, a barrier or traffic to take them out and refill your boost.</li>
          <li>Drive well enough and the police join in.</li>
          <li>When you crash, the world slows down but the clock does not.</li>
        </ul>
      </section>

      <section aria-labelledby="controls" className={styles.details}>
        <h2 id="controls">Controls</h2>
        <ul>
          <li>Arrow keys or WASD to drive, Space to drift, Shift to boost, P to pause.</li>
          <li>Gamepads work, and phones get on-screen buttons.</li>
          <li>It has music and engine sound. Press M to mute.</li>
        </ul>
      </section>
    </main>
  );
}
