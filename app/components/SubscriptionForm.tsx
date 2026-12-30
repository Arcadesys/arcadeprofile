'use client';

import { FormEvent, useEffect, useId, useRef, useState } from 'react';

import { applyPreferenceChange } from '@/lib/subscription-preferences';
import { useReaderEventTracker } from '@/lib/reader-analytics';
import { requestSignupToken } from '@/lib/signup-check';
import { submitSubscription } from '@/lib/subscription-client';
import type {
  Audience,
  Magnet,
  Source,
  SubscriptionUpdateMode,
} from '@/lib/subscribe-types';

import styles from './SubscriptionForm.module.css';
import { giftForMagnet, subscriberGiftFiles } from '@/lib/subscriber-gift';

type Download = { href: string; label: string };

type ReadingLink = Download;

export type SubscriptionFormProps = {
  source: Source;
  audiences: readonly Audience[];
  updateMode: SubscriptionUpdateMode;
  magnet?: Magnet;
  presentation?: 'default' | 'compact';
  showPreferences?: boolean;
  showGiftDetails?: boolean;
  submitLabel?: string;
  successMessage?: string;
  postSuccessDownload?: Download;
};

const AUDIENCE_LABELS: Record<Audience, string> = {
  all: 'All (fiction and essays)',
  fiction: 'Fiction (serialized stories)',
  essays: 'Essays (writing, tools, and oddities)',
  lab: "The Arcades' Lab and build notes",
  'queer-columns': 'Queer Columns (queer history and life)',
  'work-ai': 'Work / AI (AI build logs and essays)',
  th4f: 'TH4F (Hack with me)',
};

function audienceNames(audiences: readonly Audience[]): string {
  return audiences.map((audience) => AUDIENCE_LABELS[audience]).join(', ');
}

function readingLinkFor(audiences: ReadonlySet<Audience>): ReadingLink {
  if (audiences.has('queer-columns')) return { href: '/queercolumns', label: 'Read Queer Columns' };
  if (audiences.has('work-ai')) return { href: 'https://work.thearcades.me/blog', label: 'Read Work / AI' };
  if (audiences.has('th4f')) return { href: 'https://hack.thearcades.me/blog', label: 'Read TH4F' };
  if (audiences.has('lab')) return { href: 'https://work.thearcades.me/lab', label: 'Read case studies' };
  if (audiences.has('fiction')) return { href: '/stories', label: 'Read fiction' };
  if (audiences.has('essays')) return { href: '/essays', label: 'Read essays' };
  return { href: '/bookshelf', label: 'Browse the bookshelf' };
}

const EMAIL_SIGNUPS_ENABLED = true;

export default function SubscriptionForm(props: SubscriptionFormProps) {
  if (!EMAIL_SIGNUPS_ENABLED) return null;
  return <EnabledSubscriptionForm {...props} />;
}

function EnabledSubscriptionForm({
  source,
  audiences,
  updateMode,
  magnet,
  presentation = 'default',
  showPreferences = false,
  showGiftDetails = true,
  submitLabel = 'Subscribe',
  successMessage = 'Check your inbox to confirm your subscription.',
  postSuccessDownload,
}: SubscriptionFormProps) {
  const gift = giftForMagnet(magnet);
  const emailId = useId();
  const statusRef = useRef<HTMLDivElement>(null);
  const topicsRef = useRef<HTMLDetailsElement>(null);
  const firstChoiceRef = useRef<HTMLInputElement>(null);
  const checkRef = useRef<HTMLDivElement>(null);
  const askRef = useRef<HTMLParagraphElement>(null);
  const [asking, setAsking] = useState(false);
  const [email, setEmail] = useState('');
  const [selected, setSelected] = useState<Set<Audience>>(() => new Set(audiences));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);
  const [completionMessage, setCompletionMessage] = useState(successMessage);
  const [downloads, setDownloads] = useState<Download[]>([]);
  const trackReaderEvent = useReaderEventTracker();

  useEffect(() => {
    if (complete) statusRef.current?.focus();
  }, [complete]);

  useEffect(() => {
    if (!asking) return;
    askRef.current?.focus({ preventScroll: true });
    askRef.current?.scrollIntoView({ block: 'start' });
  }, [asking]);

  useEffect(() => {
    if (!error) return;
    if (error === 'Choose at least one email list.') {
      // A checkbox inside a closed <details> cannot take focus.
      if (topicsRef.current) topicsRef.current.open = true;
      firstChoiceRef.current?.focus();
    } else statusRef.current?.focus();
  }, [error]);

  function changeAudience(audience: Audience, checked: boolean) {
    setSelected((current) => applyPreferenceChange(current, audience, checked) as Set<Audience>);
    setError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || complete || !checkRef.current) return;
    if (selected.size === 0) {
      setError('Choose at least one email list.');
      return;
    }

    setPending(true);
    setError('');
    const requestContext = { canonicalId: window.location.pathname, contentType: 'subscription', placement: source, destination: 'none' };
    try {
      const token = await requestSignupToken(checkRef.current, () => setAsking(true));
      setAsking(false);
      trackReaderEvent('signup-request', requestContext);
      const readingLink = readingLinkFor(selected);
      const payload = await submitSubscription(
        {
          email,
          audiences: [...selected],
          source,
          magnet,
          updateMode,
          token,
        },
        () => {
          trackReaderEvent('signup-success', {
            canonicalId: window.location.pathname,
            contentType: 'subscription',
            placement: source,
            destination: readingLink.href,
          });
        },
      );
      setCompletionMessage(payload.deliveryPending
        ? 'Your request is recorded. Check your inbox; if no confirmation arrives, try again in 10 minutes.'
        : successMessage);
      if (payload.partial && payload.submitted && payload.failed?.length) {
        trackReaderEvent('signup-failed', requestContext);
        setSelected(new Set(payload.failed));
        setError(
          `${payload.submitted.length ? `Confirmation requests were sent for ${audienceNames(payload.submitted)}. ` : `${payload.error ?? 'No email lists were selected.'} `}`
          + `We could not submit ${audienceNames(payload.failed)}. `
          + 'Those choices remain selected so you can retry them.',
        );
        return;
      }
      const magnetDownloads = payload.magnet?.files?.map((file) => ({ href: file.url, label: `Download ${file.label}` })) ?? [];
      setDownloads(postSuccessDownload ? [postSuccessDownload, ...magnetDownloads] : magnetDownloads);
      setComplete(true);
    } catch (cause) {
      trackReaderEvent('signup-failed', requestContext);
      setError(cause instanceof Error ? cause.message : 'Could not subscribe right now. Please try again.');
    } finally {
      setAsking(false);
      setPending(false);
    }
  }

  if (complete) {
    const readingLink = readingLinkFor(selected);
    return (
      <div ref={statusRef} className={styles.status} role="status" aria-live="polite" tabIndex={-1}>
        <strong>{completionMessage}</strong>
        {gift ? <p><strong>One step left:</strong> open the email we just sent and choose Confirm. You are not on the list until you do.</p> : null}
        <p>We will send one confirmation email. Your selected topics begin after you confirm.</p>
        {downloads.length > 0 ? (
          <div className={styles.downloads}>
            {downloads.map((download) => <a key={download.href} href={download.href}>{download.label}</a>)}
          </div>
        ) : null}
        <a className={styles.successReadingLink} href={readingLink.href}>{readingLink.label}</a>
      </div>
    );
  }

  return (
    <form className={`${styles.form} ${presentation === 'compact' ? styles.compact : ''}`} onSubmit={submit} noValidate={false}>
      {showGiftDetails && gift ? (
        <div className={styles.gift}>
          <p><strong>{gift.offerLabel}: {gift.title}</strong></p>
          <p>{gift.description}</p>
          <p>{subscriberGiftFiles(gift).length ? 'Get the PDF and EPUB with your signup.' : 'Draft offer — the piece is not available yet.'}</p>
        </div>
      ) : null}
      <div className={styles.field}>
        <label htmlFor={emailId}>Email address</label>
        <input
          id={emailId}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>

      {showPreferences ? (
        <details ref={topicsRef} className={styles.topics}>
          <summary>Choose topics (optional)</summary>
          <fieldset className={styles.preferences}>
            <legend>What would you like by email?</legend>
            <div className={styles.choices}>
              {(Object.keys(AUDIENCE_LABELS) as Audience[]).map((audience, index) => (
                <label className={styles.choice} key={audience}>
                  <input
                    ref={index === 0 ? firstChoiceRef : undefined}
                    type="checkbox"
                    checked={selected.has(audience)}
                    onChange={(event) => changeAudience(audience, event.target.checked)}
                  />
                  <span>{AUDIENCE_LABELS[audience]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </details>
      ) : null}

      <p className={styles.terms}>Updates when they&rsquo;re ready. Free. Unsubscribe whenever.</p>
      {asking ? (
        <p ref={askRef} className={`${styles.status} ${styles.ask}`} role="status" tabIndex={-1}>
          <strong>Tick the box below to finish signing up.</strong>
        </p>
      ) : null}
      <div className={`${styles.check} ${asking ? styles.checkAsking : ''}`}><div ref={checkRef} /></div>
      <button className={styles.submit} type="submit" disabled={pending}>{asking ? 'Waiting for the check…' : pending ? 'Subscribing…' : submitLabel}</button>
      {error ? <div ref={statusRef} className={`${styles.status} ${styles.error}`} role="alert" aria-live="assertive" tabIndex={-1}>{error}</div> : null}
    </form>
  );
}
