import type { CSSProperties } from 'react';
import FooterSubscribe from './FooterSubscribe';
import { SITE_NAME } from '@/lib/site-brand';
import { BUILDER_SITE_NAV_ITEM } from '@/lib/nav-items';

const footerLinkStyle: CSSProperties = {
  color: 'var(--fg-muted)',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.25rem',
  minHeight: 44,
};

export default function Footer() {
  return (
    <footer
      style={{
        position: 'relative',
        zIndex: 1,
        marginTop: 'clamp(3rem, 8vw, 6rem)',
        padding: 'clamp(2rem, 5vw, 3rem) 1rem',
        borderTop: '1px solid var(--border)',
        background: 'var(--bg)',
      }}
    >
      <div
        style={{
          maxWidth: '680px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.75rem',
        }}
      >
        <FooterSubscribe />

        <nav
          aria-label="Footer"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.5rem 1.25rem',
            justifyContent: 'center',
            fontSize: '1.125rem',
          }}
        >
          <a href={BUILDER_SITE_NAV_ITEM.href} style={footerLinkStyle}>{BUILDER_SITE_NAV_ITEM.label} <span aria-hidden="true">↗</span></a>
          <a href="https://freeplaypublishing.com" target="_blank" rel="noreferrer" style={footerLinkStyle}>Free Play Publishing <span aria-hidden="true">↗</span></a>
          <a href="/feed.xml" style={footerLinkStyle}>RSS</a>
        </nav>

        <p
          style={{
            margin: 0,
            textAlign: 'center',
            fontSize: '1.125rem',
            color: 'var(--fg-muted)',
          }}
        >
          © {new Date().getFullYear()} Austen Tucker · {SITE_NAME}
        </p>
      </div>
    </footer>
  );
}
