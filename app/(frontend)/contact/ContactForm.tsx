'use client';

import Script from 'next/script';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import styles from './contact.module.css';

const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
type Turnstile = {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
  reset(id: string): void;
};

export default function ContactForm() {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: Turnstile; id: string } | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [token, setToken] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!sitekey || sent) return;
    if (!ready) {
      const timer = setTimeout(() => setFailed(true), 15000);
      return () => clearTimeout(timer);
    }
    const api = (window as Window & { turnstile?: Turnstile }).turnstile;
    if (!api || !container.current) return;
    const id = api.render(container.current, {
      sitekey, action: 'contact', size: 'compact', 'response-field': false,
      callback: (value: string) => { setToken(value); setFailed(false); },
      'expired-callback': () => setToken(''),
      'error-callback': () => { setToken(''); setFailed(true); },
    });
    widget.current = { api, id };
    return () => { api.remove(id); widget.current = null; };
  }, [ready, sent]);

  if (!sitekey) return <p>The form is unavailable. Please email Austen below.</p>;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || sent || !token) return;
    const body = JSON.stringify({ ...Object.fromEntries(new FormData(event.currentTarget)), token });
    setSending(true);
    setError('');
    try {
      const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      if (response.status === 204) {
        setSent(true);
        return;
      }
      if (response.status === 403) setError('Verification failed. Please try sending again after the next check.');
      else if (response.status === 429) setError('Please wait ten minutes before sending another message.');
      else if (response.status === 400) setError('Check your email address and enter a message.');
      else if (response.status === 502) setError('We couldn’t confirm delivery. Please check before resending.');
      else setError('The form is unavailable. You can email Austen directly below.');
    } catch {
      setError('We couldn’t confirm delivery. Your message is still here.');
    }
    setSending(false);
    setToken('');
    if (widget.current) widget.current.api.reset(widget.current.id);
  }
  return (
    <>
      {!sent && <form method="post" onSubmit={submit} className={styles.form}>
        <label>Your name (optional)<input name="name" autoComplete="name" maxLength={100} /></label>
        <label>Your email<input name="email" autoComplete="email" type="email" required maxLength={254} /></label>
        <label>Message<textarea name="message" rows={5} maxLength={4000} required /></label>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" hidden aria-hidden="true" />
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          onReady={() => setReady(true)} onError={() => setFailed(true)} />
        <div>
          <div role="status">{failed ? 'Verification unavailable. You can email Austen below.' :
            token ? 'Verification complete.' : 'Please complete the security check before sending.'}</div>
          <div ref={container} />
        </div>
        <button type="submit" disabled={sending || !token}>{sending ? 'Sending…' : 'Send message'}</button>
      </form>}
      <div role="alert">{error}</div>
      <div role="status">{sent && <p>Thanks! Your message was sent to Austen.</p>}</div>
    </>
  );
}
