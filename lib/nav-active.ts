/** Fiction belongs to Bookshelf; essays and columns belong to Blog. */
const BOOKSHELF_ROUTES = ['/bookshelf', '/books', '/writing', '/stories', '/novels', '/this-is-what-i-do-for-fun'] as const;
const BLOG_ROUTES = ['/latest', '/essays', '/queercolumns'] as const;
export type ReadingProjectSlugs = { fiction: readonly string[]; essays: readonly string[] };
export const EMPTY_READING_PROJECT_SLUGS: ReadingProjectSlugs = { fiction: [], essays: [] };

const underPath = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

export function readProjectSlugs(projects: readonly { slug: string; category?: string | null }[]): ReadingProjectSlugs {
  return {
    fiction: projects.filter((project) => project.category === 'fiction').map((project) => project.slug),
    essays: projects.filter((project) => project.category === 'writing').map((project) => project.slug),
  };
}

function belongsTo(pathname: string, routes: readonly string[], slugs: readonly string[]): boolean {
  return routes.some((route) => underPath(pathname, route))
    || slugs.some((slug) => underPath(pathname, `/projects/${slug}`));
}

export function isNavItemActive(href: string, pathname: string, slugs: ReadingProjectSlugs): boolean {
  if (href === '/') return pathname === '/';
  if (href === '/bookshelf') return belongsTo(pathname, BOOKSHELF_ROUTES, slugs.fiction);
  if (href === '/latest') return belongsTo(pathname, BLOG_ROUTES, slugs.essays);
  if (belongsTo(pathname, BOOKSHELF_ROUTES, slugs.fiction) || belongsTo(pathname, BLOG_ROUTES, slugs.essays)) return false;
  return underPath(pathname, href);
}
