import channelTags from '../data/amazon-attribution-channels.json';

/** Amazon-issued US Attribution links for thearcades.me website traffic only.
 * Created 2026-12-24 Chicago; Amazon classifies the owned website as Display.
 * Canonical catalog data and JSON-LD remain clean; don't use these in emails/social.
 * Bait and Switch's two legacy ASINs were rejected by the account's product selector.
 * Never manufacture a tag or apply one to a different ASIN.
 */
const websiteTags = new Map<string, string>([
  ['https://www.amazon.com/dp/B0HQ8SNBPK', 'https://www.amazon.com/dp/B0HQ8SNBPK?maas=maas_adg_A9BF36225F19285CA4E105DFE2C51689_afap_abs&ref_=aa_maas&tag=maas'],
  ['https://www.amazon.com/dp/B0HQ8NL2SX', 'https://www.amazon.com/dp/B0HQ8NL2SX?maas=maas_adg_89A7F39020B1C2CABBD59DABDFF34543_afap_abs&ref_=aa_maas&tag=maas'],
  ['https://www.amazon.com/dp/B0HM8J2Z87', 'https://www.amazon.com/dp/B0HM8J2Z87?maas=maas_adg_B4660C76199ECC4185F37EB1CF3B49A7_afap_abs&ref_=aa_maas&tag=maas'],
  ['https://www.amazon.com/dp/B0HMFDFVNH', 'https://www.amazon.com/dp/B0HMFDFVNH?maas=maas_adg_E219932057BF986F3953867925F47777_afap_abs&ref_=aa_maas&tag=maas'],
  ['https://www.amazon.com/dp/B00H7K7EYQ', 'https://www.amazon.com/dp/B00H7K7EYQ?maas=maas_adg_B32F89926E2753531FD976B237998A05_afap_abs&ref_=aa_maas&tag=maas'],
  ['https://www.amazon.com/dp/B0B311T8P1', 'https://www.amazon.com/dp/B0B311T8P1?maas=maas_adg_CC970A29BE7FE1B660A66D2ECA4C74AB_afap_abs&ref_=aa_maas&tag=maas'],
]);

export function websiteAmazonHref(href: string): string {
  return websiteTags.get(href) ?? href;
}

export type AmazonPromotionChannel = 'email' | 'threads' | 'instagram' | 'linkedin';
const promotionTags: Readonly<Record<string, Readonly<Record<AmazonPromotionChannel, string>>>> = channelTags;

/** Replace only exact canonical or already-issued known URLs; no guessed tags or unknown query rewrites. */
export function channelAmazonHref(href: string, channel: AmazonPromotionChannel): string {
  for (const [canonical, tags] of Object.entries(promotionTags)) {
    if (href === canonical || href === websiteTags.get(canonical) || Object.values(tags).includes(href)) return tags[channel] ?? href;
  }
  return href;
}

/** Preview a known attribution link without recording production clicks. */
export function previewAmazonHref(href: string): string {
  for (const [canonical, tags] of Object.entries(promotionTags)) {
    if (href === websiteTags.get(canonical) || Object.values(tags).includes(href)) return canonical;
  }
  return href;
}

/** Exact registry membership (canonical or issued link) for rendering and QA. */
export function isKnownAmazonPromotionHref(href: string): boolean {
  return Object.entries(promotionTags).some(([canonical, tags]) => href === canonical || href === websiteTags.get(canonical) || Object.values(tags).includes(href));
}
