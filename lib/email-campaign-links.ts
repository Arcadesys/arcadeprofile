import { channelAmazonHref, previewAmazonHref } from './amazon-attribution';
import publicPaths from '../data/analytics-public-paths.json';
import { SITE_URL } from './site-url';

const eligible = new Set<string>(publicPaths);
const LABEL = /^[a-z0-9_-]{1,64}$/;

export type EmailCampaign = 'editorial-newsletter' | 'writing-welcome' | 'welcome-series' | 'analytics-verification';

function tagLink(href: string, campaign: EmailCampaign, creative: string, eligiblePath: (path: string) => boolean): string {
  if (!LABEL.test(creative)) return href;
  // Do not rewrite existing queries, fragments, tokens, external URLs, or
  // protocol-relative URLs. Only root-relative and exact first-party HTTPS URLs.
  if (!href.startsWith('https://') && !(href.startsWith('/') && !href.startsWith('//'))) return href;
  let url: URL;
  try { url = new URL(href, SITE_URL); } catch { return href; }
  if (url.protocol !== 'https:' || url.port || url.username || url.password ||
      !['www.thearcades.me', 'thearcades.me'].includes(url.hostname) ||
      url.search || url.hash || !eligiblePath(url.pathname)) return href;
  url.hostname = 'www.thearcades.me';
  url.searchParams.set('utm_source', 'resend');
  url.searchParams.set('utm_medium', 'email');
  url.searchParams.set('utm_campaign', campaign);
  url.searchParams.set('utm_content', creative);
  return url.href;
}

/** Tag only known public analytics paths, never private or transactional URLs. */
export function tagPublicEmailLink(href: string, campaign: EmailCampaign, creative: string): string {
  return tagLink(href, campaign, creative, (path) => eligible.has(path));
}

/** The newsletter publisher already selects a public essay and verifies it before sending. */
export function tagPublishedEssayLink(href: string, group: string, slug: string, preview = false): string {
  if (!LABEL.test(group) || !LABEL.test(slug)) return href;
  const expected = `/projects/${group}/${slug}`;
  return tagLink(href, preview ? 'analytics-verification' : 'editorial-newsletter', slug, (path) => path === expected);
}

/** Publishing CTA wrapper: keep first-party UTM logic distinct from Amazon-issued links. */
export function tagEmailPublishingLink(href: string, campaign: EmailCampaign, creative: string): string {
  const firstParty = tagPublicEmailLink(href, campaign, creative);
  return firstParty === href ? (campaign === 'analytics-verification' ? previewAmazonHref(href) : channelAmazonHref(href, 'email')) : firstParty;
}
