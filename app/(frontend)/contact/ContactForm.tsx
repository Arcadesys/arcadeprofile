'use client';

import { type FormEvent, useState } from 'react';
import styles from './contact.module.css';

export default function ContactForm() {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || sent) return;
    const body = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)));
    setSending(true);
    setError('');
    try {
      const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      if (response.status === 204) setSent(true);
      else if (response.status === 429) setError('Please wait ten minutes before sending another message.');
      else if (response.status === 400) setError('Check your email address and enter a message.');
      else if (response.status === 502) setError('We couldn’t confirm delivery. Please check before resending.');
      else setError('The form is unavailable. You can email Austen directly below.');
    } catch {
      setError('We couldn’t confirm delivery. Your message is still here.');
    } finally {
      setSending(false);
    }
  }
  return (
    <>
      {!sent && <form method="post" onSubmit={submit} className={styles.form}>
        <label>Your name (optional)<input name="name" autoComplete="name" maxLength={100} /></label>
        <label>Your email<input name="email" autoComplete="email" type="email" required maxLength={254} /></label>
        <label>Message<textarea name="message" rows={5} maxLength={4000} required /></label>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" hidden aria-hidden="true" />
        <button type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send message'}</button>
      </form>}
      <div role="alert">{error}</div>
      <div role="status">{sent && <p>Thanks! Your message was sent to Austen.</p>}</div>
    </>
  );
}
