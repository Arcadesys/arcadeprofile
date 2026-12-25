import { buildPostDiscoveryUrl } from '@/lib/post-canonical';
import { buildGroupIntroUrl, loadMarkdownBlog } from '@/lib/blog';
import type { LoadMarkdownPostsOptions } from '@/lib/markdown-posts';
import { PORTFOLIO_WORKS, type PortfolioWork } from '@/lib/portfolio';
import { BOOKS, bookPath } from '@/data/books';

export type SearchItem = {
  title: string;
  href: string;
  kind: 'Page' | 'Series' | 'Essay' | 'Story' | 'Book';
  preview: string;
  searchText: string;
};

const PAGES: SearchItem[] = [
  { title: 'Bookshelf', href: '/bookshelf', kind: 'Page', preview: 'Published fiction, books, and short stories to read online.', searchText: 'bookshelf read published fiction stories collections books' },
  { title: 'Blog', href: '/latest', kind: 'Page', preview: 'Essays, queer columns, and nonfiction by Austen Tucker, newest first.', searchText: 'blog latest new writing essays stories series projects' },
  { title: 'About', href: '/bio', kind: 'Page', preview: 'About Austen, the Arcades, and the work made here.', searchText: 'about bio Austen Arcades' },
  { title: 'Contact us', href: '/contact', kind: 'Page', preview: 'Send Austen a message.', searchText: 'contact email message let’s let\'s lets talk chat hello get in touch write reach Austen' },
  { title: 'Books', href: '/books', kind: 'Page', preview: 'Current releases, forthcoming books, and the backlist.', searchText: 'books catalog Free Play Publishing novels collections buy' },
  { title: 'Case Studies', href: 'https://work.thearcades.me/lab', kind: 'Page', preview: 'AI engineering and product case studies from the lab.', searchText: 'case studies lab AI engineering product' },
  { title: 'Portfolio', href: '/portfolio', kind: 'Page', preview: 'Selected fiction and long-form creative work.', searchText: 'portfolio fiction stories creative writing' },
  { title: 'Toys', href: 'https://work.thearcades.me/toys', kind: 'Page', preview: 'Small interactive browser toys and playful experiments.', searchText: 'toys games interactive browser experiments' },
];

const BOOK_ITEMS: SearchItem[] = BOOKS.map((book) => ({
  title: book.title,
  href: bookPath(book),
  kind: 'Book',
  preview: book.description,
  searchText: [book.title, book.description, book.series, book.publisher, book.format].filter(Boolean).join(' '),
}));

function plainText(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function preview(excerpt: string, body: string): string {
  const text = plainText(excerpt || body);
  return text.length > 180 ? `${text.slice(0, 177).trimEnd()}…` : text;
}

function compactBodyTerms(markdown: string): string {
  const terms = plainText(markdown)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .match(/[a-z0-9]+(?:['’-][a-z0-9]+)*/g) ?? [];

  return [...new Set(terms.filter((term) => term.length >= 3))].slice(0, 48).join(' ');
}

type BuildSearchIndexOptions = LoadMarkdownPostsOptions & {
  now?: Date;
  portfolioWorks?: readonly PortfolioWork[];
};

export async function buildSearchIndex(options: BuildSearchIndexOptions = {}): Promise<SearchItem[]> {
  const { portfolioWorks = PORTFOLIO_WORKS, ...blogOptions } = options;
  const { posts, groups } = loadMarkdownBlog(blogOptions);
  const groupTitles = new Map(groups.map((group) => [group.slug, group.title]));

  const series: SearchItem[] = groups.map((group) => ({
    title: group.title,
    href: buildGroupIntroUrl(group.slug),
    kind: 'Series',
    preview: group.description || `A ${group.posts.length}-part series.`,
    searchText: [group.title, group.description, ...(group.tags ?? [])].filter(Boolean).join(' '),
  }));

  const essays: SearchItem[] = posts.map((post) => ({
    title: post.title,
    href: buildPostDiscoveryUrl(post.group, post.slug),
    kind: 'Essay',
    preview: preview(post.excerpt, post.markdownBody),
    searchText: [post.title, post.excerpt, groupTitles.get(post.group), ...post.tags, compactBodyTerms(post.markdownBody)].filter(Boolean).join(' '),
  }));

  const stories: SearchItem[] = portfolioWorks.map((work) => ({
    title: work.title,
    href: `/portfolio/${work.slug}`,
    kind: 'Story',
    preview: preview(work.excerpt, work.markdownBody),
    searchText: [work.title, work.excerpt, compactBodyTerms(work.markdownBody)].join(' '),
  }));

  return [...PAGES, ...BOOK_ITEMS, ...series, ...essays, ...stories];
}
