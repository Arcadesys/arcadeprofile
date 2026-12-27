'use client';

import { useState } from 'react';

import styles from './PieceActions.module.css';

type PieceActionsProps = {
  title: string;
  readHref: string;
  pdfHref: string;
  shareUrl?: string;
  showRead?: boolean;
};

/** Accessible, reusable actions for the canonical web edition and its PDF. */
export function PieceActions({ title, readHref, pdfHref, shareUrl, showRead = true }: PieceActionsProps) {
  return (
    <div className={styles.actions} role="group" aria-label={showRead ? 'Read, download, or share this piece' : 'Download or share this piece'}>
      {showRead ? <a className={styles.action} href={readHref}>Read online</a> : null}
      <a className={styles.action} href={pdfHref}>{showRead ? 'Download PDF' : 'PDF'}</a>
      <ShareOptions title={title} url={shareUrl ?? readHref} />
    </div>
  );
}

export function BookShare({ title, url }: { title: string; url: string }) {
  return (
    <div className={styles.actions} role="group" aria-label="Share this book">
      <ShareOptions title={title} url={url} book />
    </div>
  );
}

function ShareOptions({ title, url, book = false }: { title: string; url: string; book?: boolean }) {
  const [showFallbacks, setShowFallbacks] = useState(false);
  const [status, setStatus] = useState('');
  const sharedUrl = book ? url + '?utm_source=reader&utm_medium=share&utm_campaign=book_recommendation' : url;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(sharedUrl);
      setStatus('Link copied to your clipboard.');
    } catch {
      setStatus(`Copy this link: ${sharedUrl}`);
    }
  }

  async function share() {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url: sharedUrl });
        setStatus('Share menu opened.');
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    setShowFallbacks(true);
    setStatus('Choose a sharing option or copy the link.');
  }

  const encodedUrl = encodeURIComponent(sharedUrl);
  const encodedText = encodeURIComponent(title);

  return (
    <>
      <button className={styles.shareButton} type="button" onClick={share}>{book ? 'Share this book' : 'Share'}</button>
      {showFallbacks ? (
        <div className={styles.fallbacks} role="group" aria-label="Sharing options">
          <button className={styles.shareButton} type="button" onClick={copyLink}>Copy link</button>
          <a className={styles.action} href={`https://bsky.app/intent/compose?text=${encodedText}%20${encodedUrl}`} target="_blank" rel="noreferrer">Share on Bluesky</a>
          <a className={styles.action} href={`https://x.com/intent/post?text=${encodedText}%20${encodedUrl}`} target="_blank" rel="noreferrer">Share on X</a>
        </div>
      ) : null}
      <p className={styles.status} aria-live="polite">{status}</p>
    </>
  );
}
