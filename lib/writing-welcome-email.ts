import { createResendUnsubscribeToken, newProcessingToken, redisCommand, verificationSiteUrl } from './writing-signup';
import { MailRejectedError, readMailConfig, sendMail } from './mail-transport';
import type { Audience } from './subscribe-types';
import { tagEmailPublishingLink } from './email-campaign-links';
import { CARL_GIFT, subscriberGiftFiles } from './subscriber-gift';

type WelcomeLink = { label: string; url: string };
type WelcomeCopy = {
  subject: string;
  preview: string;
  paragraphs: Array<Array<string | WelcomeLink>>;
};

const priority: Audience[] = ['all', 'fiction', 'essays', 'lab', 'queer-columns'];

// Every signup box promises Carl, so every welcome hands it over.
const SITE = 'https://www.thearcades.me';
const [carlPdf, carlEpub] = subscriberGiftFiles(CARL_GIFT);
const carlParagraph: Array<string | WelcomeLink> = carlPdf && carlEpub
  ? ['Your free story is here. Carl is about an aging android who only knows how to keep working. ',
    { label: 'Download Carl as a PDF', url: `${SITE}${carlPdf.url}` }, ' or ',
    { label: 'as an EPUB ebook', url: `${SITE}${carlEpub.url}` }, '.']
  : [];
const copy: Partial<Record<Audience, WelcomeCopy>> = {
  all: {
    subject: "Welcome to The Arcades' writing",
    preview: 'Fiction, essays, and a place to start reading.',
    paragraphs: [
      ['Thanks for joining the writing list. This is where I share new fiction and essays from The Arcades when they are ready.'],
      ['You can ', { label: 'browse the bookshelf', url: 'https://thearcades.me/bookshelf' }, ', find ', { label: 'stories and serial work', url: 'https://thearcades.me/stories' }, ', or explore ', { label: 'essays on creativity, access, technology, and being human', url: 'https://thearcades.me/essays' }, '.'],
      ["My new novel, Estelle's Children, is out now in ebook and paperback. Magic is real, and it belongs to the dolls. ", { label: "Find out about Estelle's Children", url: 'https://www.thearcades.me/books/estelles-children' }, '.'],
      ['Read at your own pace. You can unsubscribe from any email.'],
      ['Austen'],
    ],
  },
  fiction: {
    subject: 'Welcome to the fiction shelf',
    preview: 'Stories, serial work, and downloadable editions.',
    paragraphs: [
      ['Thanks for choosing fiction updates. I will write when a new story, serial installment, or reading edition is ready.'],
      ['Start with ', { label: 'the fiction shelf', url: 'https://thearcades.me/stories' }, '. The site keeps reading and download links together, so you can choose the format that works for you.'],
      ["My new novel, Estelle's Children, is out now in ebook and paperback. Magic is real, and it belongs to the dolls. ", { label: "Find out about Estelle's Children", url: 'https://www.thearcades.me/books/estelles-children' }, '.'],
      ['You can unsubscribe from any email.'],
      ['Austen'],
    ],
  },
  essays: {
    subject: 'Welcome to the essays',
    preview: 'Notes on creativity, access, technology, and being human.',
    paragraphs: [
      ['Thanks for choosing essay updates. I write about creativity, accessibility, technology, queer life, and the craft of making things.'],
      ['The ', { label: 'essay shelf', url: 'https://thearcades.me/essays' }, ' has the pieces available now. I will send new essays when they are published.'],
      ['You can unsubscribe from any email.'],
      ['Austen'],
    ],
  },
  lab: {
    subject: 'Welcome to the Lab notes',
    preview: 'Updates from the workbench at The Arcades.',
    paragraphs: [
      ["Thanks for choosing Lab updates. This list is for the projects and experiments I share from The Arcades' workbench."],
      ['You can ', { label: 'visit the Lab', url: 'https://thearcades.me/lab' }, ' whenever you want to see what is there now. I will write when there is a new public build or update to share.'],
      ['You can unsubscribe from any email.'],
      ['Austen'],
    ],
  },
  'queer-columns': {
    subject: 'Welcome to Queer Columns',
    preview: 'New columns on queer history and life.',
    paragraphs: [
      ['Thanks for choosing Queer Columns updates. I will write when a new column is ready.'],
      ['You can ', { label: 'read Queer Columns', url: 'https://www.thearcades.me/queercolumns' }, ' at your own pace.'],
      ['You can unsubscribe from any email.'],
      ['Austen'],
    ],
  },
};

export function primaryWritingWelcomeAudience(audiences: Audience[]): Audience | null {
  return priority.find((audience) => audiences.includes(audience)) ?? null;
}

export function buildWritingWelcomeEmail(audiences: Audience[], unsubscribeUrl?: string) {
  const audience = primaryWritingWelcomeAudience(audiences);
  if (!audience) throw new Error('A writing welcome email needs a selected audience');
  const base = copy[audience];
  if (!base) throw new Error('Writing welcome copy is unavailable');
  // Carl goes right after the opening thank-you line.
  const message = carlParagraph.length
    ? { ...base, paragraphs: [base.paragraphs[0], carlParagraph, ...base.paragraphs.slice(1)] }
    : base;
  // A fixed label for the welcome, not the reader's chosen topic or identity.
  const paragraphs = message.paragraphs.map((paragraph) => paragraph.map((part) =>
    typeof part === 'string' ? part : { ...part, url: tagEmailPublishingLink(part.url, 'writing-welcome', 'welcome') }));
  const unsubscribeAnchor = unsubscribeUrl ? `<a href="${unsubscribeUrl}">unsubscribe from any email</a>` : 'unsubscribe from any email';
  const renderText = (value: string) => unsubscribeUrl ? value.replace('unsubscribe from any email', `unsubscribe from any email (${unsubscribeUrl})`) : value;
  const renderHtml = (value: string) => value.replace('unsubscribe from any email', unsubscribeAnchor);
  const html = `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${message.preview}</div>`
    + paragraphs.map((paragraph) => `<p>${paragraph.map((part) => typeof part === 'string' ? renderHtml(part) : `<a href="${part.url.replace(/&/g, '&amp;')}">${part.label}</a>`).join('')}</p>`).join('');
  const text = `${message.preview}\n\n${paragraphs.map((paragraph) => paragraph.map((part) => typeof part === 'string' ? renderText(part) : `${part.label} (${part.url})`).join('')).join('\n\n')}`;
  return { audience, subject: message.subject, preview: message.preview, html, text };
}

export function writingWelcomeSenderConfig() {
  return readMailConfig();
}

export async function sendWelcomeContent(input: {
  email: string;
  subscriberId: string;
  emailDigest: string;
  idempotencyKey: string;
  buildContent: (unsubscribeUrl: string) => { subject: string; html: string; text: string };
  fetcher: typeof fetch;
}) {
  const { email, subscriberId, emailDigest, fetcher } = input;
  const config = writingWelcomeSenderConfig();
  const baseUrl = verificationSiteUrl();
  const unsubscribeToken = createResendUnsubscribeToken(subscriberId, emailDigest);
  const unsubscribeUrl = `${baseUrl}/subscribe/unsubscribe#${unsubscribeToken}`;
  const oneClickUnsubscribeUrl = `${baseUrl}/api/subscribe/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
  const content = input.buildContent(unsubscribeUrl);
  return sendMail({
    to: email, subject: content.subject, html: content.html, text: content.text,
    category: 'writing-welcome', disableTracking: true,
    idempotencyKey: input.idempotencyKey,
    headers: {
      'List-Unsubscribe': `<${oneClickUnsubscribeUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  }, { fetcher, config });
}

export type WelcomeDeliveryResult = 'sent' | 'already-claimed' | 'uncertain' | 'rejected' | 'disabled';

/** Claim once per HMAC email digest; a claim is durable across signup challenges. */
export async function sendWritingWelcomeOnce(input: {
  email: string;
  subscriberId: string;
  emailDigest: string;
  audiences: Audience[];
  fetcher?: typeof fetch;
}): Promise<WelcomeDeliveryResult> {
  if (process.env.WRITING_WELCOME_ENABLED?.trim().toLowerCase() !== 'true') return 'disabled';
  writingWelcomeSenderConfig();
  if (!/^[a-f0-9]{64}$/.test(input.emailDigest)) throw new Error('Writing welcome email digest is invalid');
  const fetcher = input.fetcher ?? fetch;
  const primary = primaryWritingWelcomeAudience(input.audiences);
  if (!primary) throw new Error('A writing welcome email needs a selected audience');
  const key = `writing:welcome:${input.emailDigest}`;
  const claim = newProcessingToken();
  const claimed = await redisCommand<string | null>(['SET', key, `sending:${claim}`, 'NX'], fetcher);
  if (claimed !== 'OK') return 'already-claimed';
  let messageId: string;
  try {
    messageId = await sendWelcomeContent({ ...input, fetcher,
      idempotencyKey: `writing-welcome/${input.emailDigest}`,
      buildContent: (url) => buildWritingWelcomeEmail(input.audiences, url) });
  } catch (error) {
    if (error instanceof MailRejectedError) {
      const script = `if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) else return 0 end`;
      await redisCommand(['EVAL', script, 1, key, `sending:${claim}`], fetcher);
      return 'rejected';
    }
    // A timeout/5xx may follow provider acceptance; keep the durable claim.
    return 'uncertain';
  }
  const script = `if redis.call('GET',KEYS[1])==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2]); return 1 else return 0 end`;
  const committed = await redisCommand<number>(['EVAL', script, 1, key, `sending:${claim}`, JSON.stringify({ state: 'sent', audience: primary, messageId })], fetcher);
  return committed === 1 ? 'sent' : 'uncertain';
}
