import { ZOO_HERO } from '@/lib/zoo-collection-meta';

export type BookStage = 'available' | 'forthcoming' | 'development' | 'out-of-print';
export type BookSection = 'current' | 'next' | '2027' | 'development' | 'backlist';

type BookActionBase = {
  label: string;
  href: string;
  analyticsDestination?: 'amazon_kindle' | 'amazon_paperback';
};

export type BookAction = BookActionBase & (
  | { kind: 'purchase'; external: true; bookFormat: 'EBook' | 'Paperback'; price?: string; availability?: 'preorder' }
  | { kind?: 'read'; external?: boolean; bookFormat?: never; price?: never }
);

export interface BookInfo {
  slug: string;
  title: string;
  description: string;
  synopsis?: readonly string[];
  stage: BookStage;
  section: BookSection;
  author?: string;
  releaseYear?: number;
  releaseDate?: string;
  paperback?: { isbn: string; price: string; status: 'available' | 'coming-soon' };
  format?: string;
  publisher?: string;
  series?: string;
  seriesPosition?: number;
  coverImage?: string;
  coverAlt?: string;
  editionNote?: string;
  pageCounts?: { kindle: number; paperback: number };
  actions: readonly BookAction[];
  showAllActionsOnCard?: boolean;
  nextSlug?: string;
}

export const BOOKS: readonly BookInfo[] = [
  {
    slug: 'this-is-what-i-do-for-fun',
    title: 'This is what I do for fun',
    description:
      'Eight stories by Austen Tucker: androids, kitsune, hypersleep pods, and the smallest casino in Paris. Read seven free; Foxtails is only in the book.',
    stage: 'available',
    section: 'current',
    releaseYear: 2026,
    format: 'Short-fiction collection',
    publisher: 'Free Play Publishing',
    coverImage: '/images/books/this-is-what-i-do-for-fun.jpg',
    coverAlt: 'Cover of This is what I do for fun by Austen Tucker.',
    paperback: { isbn: '9798160804194', price: '12.99', status: 'available' },
    actions: [
      { label: 'Buy on Kindle · $4.99', href: 'https://www.amazon.com/dp/B0HM8J2Z87', external: true, kind: 'purchase', bookFormat: 'EBook', price: '4.99', analyticsDestination: 'amazon_kindle' },
      { label: 'Buy the paperback · $12.99', href: 'https://www.amazon.com/dp/B0HMFDFVNH', external: true, kind: 'purchase', bookFormat: 'Paperback', price: '12.99', analyticsDestination: 'amazon_paperback' },
      { label: 'Read seven stories free', href: '/this-is-what-i-do-for-fun', kind: 'read' },
    ],
    nextSlug: 'estelles-children',
  },
  {
    slug: 'estelles-children',
    title: "Estelle's Children",
    description: "Told through intertwined stories and forbidden records, Estelle's Children is a novel about trans inheritance, chosen family, and what happens when the people who opened the door become the ones holding the keys.",
    synopsis: [
      "Magic is real, and it belongs to the dolls.",
      "For every trans kid who finds Lady Estelle Extravaganza's door, there is a hot meal, a spellbook, and a chance to build a life. She asks only one thing: pass it on.",
      "Over a century, her children build a school, a Sisterhood, and a place in a world that never wanted them.",
      "Then Glitter decides magic should belong to everyone.",
      "Told through intertwined stories and forbidden records, Estelle's Children is a novel about trans inheritance, chosen family, and what happens when the people who opened the door become the ones holding the keys.",
    ],
    stage: 'available',
    section: 'current',
    releaseYear: 2026,
    releaseDate: '2026-11-30',
    editionNote: 'Out now in ebook and paperback.',
    pageCounts: { kindle: 263, paperback: 316 },
    showAllActionsOnCard: true,
    coverImage: 'https://puhixbchomgvn0ti.public.blob.vercel-storage.com/images/b15b8caee1e94d28ee2cac9ea662f9a2fb0740ea1c3432ad8dea599cc579fddd/estelles-children-approved-cover.webp',
    coverAlt: 'Cover of Estelle’s Children by Austen Tucker: gold lettering above a brown journal with photographs, keys, a purple Emergency Hat charm, and a trans pride ribbon, surrounded by purple fabric, flowers, and a sleeping cat.',
    format: 'Adult fantasy',
    publisher: 'Free Play Publishing',
    paperback: { isbn: '9798167387140', price: '14.99', status: 'available' },
    actions: [
      { label: 'Buy on Kindle · $4.99', href: 'https://www.amazon.com/dp/B0HQ8NL2SX', external: true, kind: 'purchase', bookFormat: 'EBook', price: '4.99', analyticsDestination: 'amazon_kindle' },
      { label: 'Buy the paperback · $14.99', href: 'https://www.amazon.com/dp/B0HQ8SNBPK', external: true, kind: 'purchase', bookFormat: 'Paperback', price: '14.99', analyticsDestination: 'amazon_paperback' },
      { label: 'Read a free sample', href: '/novels/estelles-children#sample-heading', kind: 'read' },
      { label: 'Save on Goodreads', href: 'https://www.goodreads.com/book/show/263161931-estelle-s-children', external: true },
      { label: 'View editions on StoryGraph', href: 'https://app.thestorygraph.com/books/91529299-4565-4a1c-a76f-693db3f4075b/editions', external: true },
      { label: 'Get Broomsticks free by email', href: '/novels/estelles-children#opening-heading' },
    ],
    nextSlug: 'bait-and-switch',
  },
  {
    slug: 'bait-and-switch',
    title: 'Bait and Switch',
    description:
      'Fenton’s father is building a movement to ban toons from the real world just as Fenton starts becoming one.',
    stage: 'available',
    section: 'backlist',
    author: 'Austen Crowder',
    releaseYear: 2010,
    format: 'Novel',
    publisher: 'Anthropomorphic Dreams Publishing',
    series: 'Ink and Paint Trilogy',
    seriesPosition: 1,
    coverImage: '/images/books/baitandswitch.jpg',
    coverAlt: 'Cover of Bait and Switch.',
    editionNote: 'The original 2010 edition, published as Austen Crowder, is still on sale. A new Free Play Publishing edition is coming in 2027.',
    actions: [
      { label: 'Buy paperback', href: 'https://www.amazon.com/dp/145631890X', external: true, kind: 'purchase', bookFormat: 'Paperback' },
      { label: 'Buy on Kindle', href: 'https://www.amazon.com/dp/B004XD9WZO', external: true, kind: 'purchase', bookFormat: 'EBook' },
    ],
    nextSlug: 'the-painted-cat',
  },
  {
    slug: 'the-painted-cat',
    title: 'The Painted Cat',
    description:
      'Janet keeps two lives: small-town teacher Miss Perch and Bunny Cat, the cartoon self she paints into being. The wall between them is starting to crack.',
    stage: 'out-of-print',
    section: 'backlist',
    author: 'Austen Crowder',
    releaseYear: 2015,
    format: 'Novel',
    series: 'Ink and Paint Trilogy',
    seriesPosition: 2,
    coverImage: '/images/books/thepaintedcat.jpg',
    coverAlt: 'Cover of The Painted Cat.',
    editionNote: 'The 2015 edition, published as Austen Crowder, is out of circulation at the author’s request. A new Free Play Publishing edition is planned for 2027.',
    actions: [],
    nextSlug: 'the-two-flat-cats',
  },
  {
    slug: 'the-two-flat-cats',
    title: 'The Two-Flat Cats',
    description:
      'The concluding novel in the Ink and Paint Trilogy, returning as part of the new Free Play Publishing editions.',
    stage: 'forthcoming',
    section: '2027',
    releaseYear: 2027,
    format: 'Novel',
    publisher: 'Free Play Publishing',
    series: 'Ink and Paint Trilogy',
    seriesPosition: 3,
    editionNote: 'The trilogy finale is planned for publication with the first two books in 2027.',
    actions: [],
    nextSlug: 'it-takes-a-zoo',
  },
  {
    slug: 'it-takes-a-zoo',
    title: 'It Takes a Zoo',
    description:
      'Jamie discovers the Zoo, a private virtual world where people choose their bodies and make room for each other.',
    stage: 'forthcoming',
    section: '2027',
    releaseYear: 2027,
    format: 'Novel-in-stories',
    publisher: 'Free Play Publishing',
    coverImage: ZOO_HERO.url,
    coverAlt: ZOO_HERO.alt,
    actions: [
      { label: 'Read the free first draft', href: '/novels/it-takes-a-zoo' },
    ],
    nextSlug: 'butterfly-exe',
  },
  {
    slug: 'butterfly-exe',
    title: 'butterfly.exe',
    description: 'A novel in development.',
    stage: 'development',
    section: 'development',
    releaseYear: 2028,
    format: 'Novel',
    publisher: 'Free Play Publishing',
    actions: [],
    nextSlug: 'the-witch-who-sold-the-world',
  },
  {
    slug: 'the-witch-who-sold-the-world',
    title: 'The Witch Who Sold the World',
    description: 'A novel in development.',
    stage: 'development',
    section: 'development',
    releaseYear: 2028,
    format: 'Novel',
    publisher: 'Free Play Publishing',
    actions: [],
  },
  {
    slug: 'a-fuzzy-place',
    author: 'Austen Crowder',
    title: 'A Fuzzy Place',
    description:
      'Stories and memoir from a decade in furry, tracing identity, community, and the places that helped shape a life.',
    stage: 'available',
    section: 'backlist',
    format: 'Collection',
    coverImage: '/images/books/afuzzyplace.jpg',
    coverAlt: 'Cover of A Fuzzy Place.',
    actions: [
      { label: 'Buy on Kindle · $0.99', href: 'https://www.amazon.com/dp/B00H7K7EYQ', external: true, kind: 'purchase', bookFormat: 'EBook', price: '0.99' },
    ],
    nextSlug: 'closet-cats',
  },
  {
    slug: 'closet-cats',
    title: 'Closet Cats',
    description:
      'Three romantic short stories about lesbians, trans people, catgirls, dragons, magic, and becoming more yourself.',
    stage: 'available',
    section: 'backlist',
    format: 'Short-story collection',
    coverImage: '/images/books/closetcats.jpg',
    coverAlt: 'Cover of Closet Cats.',
    actions: [
      { label: 'Buy on Kindle · $0.99', href: 'https://www.amazon.com/dp/B0B311T8P1', external: true, kind: 'purchase', bookFormat: 'EBook', price: '0.99' },
    ],
    nextSlug: 'this-is-what-i-do-for-fun',
  },
];

export const HOME_BOOK_SLUGS = [
  'this-is-what-i-do-for-fun',
  'estelles-children',
  'bait-and-switch',
] as const;

const releaseDateKey = (book: BookInfo) => book.releaseDate ?? (book.releaseYear ? `${book.releaseYear}-00-00` : '');

/** Most recent stated release dates first; books without dates follow. */
export function booksByReleaseDate(books: readonly BookInfo[]): BookInfo[] {
  return [...books].sort((a, b) => releaseDateKey(b).localeCompare(releaseDateKey(a)));
}

export function booksByAvailability(books: readonly BookInfo[]) {
  const released = books.filter((book) => book.stage === 'available' || book.stage === 'out-of-print');
  const upcoming = books.filter((book) => book.stage === 'forthcoming' || book.stage === 'development');
  const datedUpcoming = upcoming.filter((book) => releaseDateKey(book))
    .sort((a, b) => releaseDateKey(a).localeCompare(releaseDateKey(b)));

  return {
    released: booksByReleaseDate(released),
    upcoming: [...datedUpcoming, ...upcoming.filter((book) => !book.releaseDate && !book.releaseYear)],
  };
}

const BOOK_BY_SLUG = new Map(BOOKS.map((book) => [book.slug, book]));

export function getBook(slug: string): BookInfo | undefined {
  return BOOK_BY_SLUG.get(slug);
}

export function bookPath(book: BookInfo): string {
  return `/books/${book.slug}`;
}

export function bookStatusLabel(book: BookInfo): string {
  if (book.stage === 'out-of-print') return 'Out of circulation';
  if (book.stage === 'available') {
    return book.section === 'backlist'
      ? 'Backlist · available now'
      : book.releaseYear
        ? `${book.releaseYear} · available now`
        : 'Available now';
  }
  if (book.stage === 'forthcoming') {
    if (book.releaseDate) {
      const date = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${book.releaseDate}T00:00:00Z`));
      return `Releases ${date}`;
    }
    return book.releaseYear ? `Coming ${book.releaseYear}` : 'Coming soon';
  }
  return book.releaseYear ? `In development · ${book.releaseYear}` : 'In development';
}

export const HOME_BOOKS = HOME_BOOK_SLUGS.map((slug) => {
  const book = getBook(slug);
  if (!book) throw new Error(`Unknown home-book slug: ${slug}`);
  return book;
});
