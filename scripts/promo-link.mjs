import { pathToFileURL } from 'node:url';

const ORIGIN = 'https://www.thearcades.me';
const DESTINATIONS = Object.freeze({
  'estelles-children': ['/books/estelles-children', 'estelles-children'],
  'estelles-preview': ['/novels/estelles-children', 'estelles-children'],
  'this-is-what-i-do-for-fun': ['/books/this-is-what-i-do-for-fun', 'this-is-what-i-do-for-fun'],
  'it-takes-a-zoo': ['/novels/it-takes-a-zoo', 'it-takes-a-zoo'],
  'free-story': ['/subscribe', 'free-story'],
});
const SOURCES = Object.freeze({
  threads: 'organic_social',
  instagram: 'social',
  linkedin: 'social',
  resend: 'email',
  partner: 'referral',
});
const LABEL = /^[a-z0-9_-]{1,64}$/;

export function promoLink(destination, source, content) {
  if (!Object.hasOwn(DESTINATIONS, destination)) throw new Error('Unknown public destination');
  if (!Object.hasOwn(SOURCES, source)) throw new Error('Unknown campaign source');
  if (typeof content !== 'string' || !LABEL.test(content)) {
    throw new Error('Use a lowercase public creative slug (1–64 letters, digits, underscores or hyphens), never recipient data');
  }
  const [path, campaign] = DESTINATIONS[destination];
  const url = new URL(path, ORIGIN);
  url.searchParams.set('utm_source', source);
  url.searchParams.set('utm_medium', SOURCES[source]);
  // Preserve the established Threads automation labels; weekly reporting aliases these.
  url.searchParams.set('utm_campaign', campaign === 'estelles-children' && source === 'threads' ? 'estelles_children' : campaign);
  url.searchParams.set('utm_content', content);
  return url.href;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    if (args.length !== 3) throw new Error('Usage: node scripts/promo-link.mjs <destination> <source> <public-creative-slug>');
    console.log(promoLink(...args));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
