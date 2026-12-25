import { BOOKS } from '@/data/books';

type CatalogDestination = 'amazon_kindle' | 'amazon_paperback' | 'goodreads' | 'storygraph';
type CatalogLink = { book: string; destination: CatalogDestination; host: string; origin: string; pathname: string };

const links: CatalogLink[] = BOOKS.flatMap((book) => book.actions.flatMap((action): CatalogLink[] => {
  if (!action.external) return [];
  let url: URL;
  try { url = new URL(action.href); } catch { return []; }
  if (url.protocol !== 'https:' || url.port || url.username || url.password) return [];
  const destination: CatalogDestination | null = action.kind === 'purchase' && url.hostname === 'www.amazon.com' && /^\/dp\/[A-Z0-9]{10}$/.test(url.pathname)
    ? action.bookFormat === 'EBook' ? 'amazon_kindle' : 'amazon_paperback'
    : url.hostname === 'www.goodreads.com' && action.kind !== 'purchase' ? 'goodreads'
    : url.hostname === 'app.thestorygraph.com' && action.kind !== 'purchase' ? 'storygraph' : null;
  return destination ? [{ book: book.slug, destination, host: url.hostname, origin: url.origin, pathname: url.pathname }] : [];
}));

export function catalogOutbound(url: URL): CatalogLink | undefined {
  if (url.username || url.password || url.port) return undefined;
  return links.find((link) => url.origin === link.origin && url.pathname === link.pathname);
}

function labels(link: CatalogLink) {
  return {
    catalog_book: link.book,
    catalog_destination: link.destination,
    catalog_action: link.destination.startsWith('amazon_') ? 'purchase_intent' : 'reading_list_intent',
    catalog_version: 'book_catalog_v1',
  };
}

/** Validate the exact catalog link before transport and the fixed tuple again at receipt. */
export function sanitizeCatalogOutbound(input: Record<string, unknown>, url: URL | null, host: unknown, linkKind: unknown) {
  if (linkKind !== 'external') return {};
  if (url) {
    const link = catalogOutbound(url);
    return link && host === link.host ? labels(link) : {};
  }
  if (input.href !== undefined || input.catalog_version !== 'book_catalog_v1') return {};
  const link = links.find((candidate) => candidate.book === input.catalog_book && candidate.destination === input.catalog_destination && candidate.host === host);
  return link && input.catalog_action === labels(link).catalog_action ? labels(link) : {};
}
