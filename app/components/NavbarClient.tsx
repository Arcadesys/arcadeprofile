'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import { EMPTY_READING_PROJECT_SLUGS, isNavItemActive, type ReadingProjectSlugs } from '@/lib/nav-active';
import { buildNavigationModel, type NavItem } from '@/lib/nav-items';
import { SITE_NAME } from '@/lib/site-brand';
import type { SearchItem } from '@/lib/search';
import ReadingDock from './ReadingDock';
import SiteSearch from './SiteSearch';

export type { NavItem };

export default function NavbarClient({ items, searchItems, readProjectSlugs = EMPTY_READING_PROJECT_SLUGS }: { items: NavItem[]; searchItems: SearchItem[]; readProjectSlugs?: ReadingProjectSlugs }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { primary } = buildNavigationModel(items);

  useEffect(() => {
    if (!mobileOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileOpen]);

  const link = (item: NavItem) => {
    const isActive = isNavItemActive(item.href, pathname, readProjectSlugs);
    return (
      <Link
        href={item.href}
        className={item.isPrimary ? 'nav-subscribe' : isActive ? 'active' : undefined}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => setMobileOpen(false)}
      >
        {item.label}
      </Link>
    );
  };

  return (
    <nav className={`site-nav${mobileOpen ? ' mobile-open' : ''}`} aria-label="Main navigation">
      <Link href="/" className="nav-logo" aria-label={`${SITE_NAME} — home`} onClick={() => setMobileOpen(false)}>
        {SITE_NAME}
      </Link>
      <ul id="main-nav-links" role="list">
        {primary.map((item) => <li key={item.id}>{link(item)}</li>)}
        <li>
          <Link className="nav-cta" href="/contact" aria-current={pathname === '/contact' ? 'page' : undefined} onClick={() => setMobileOpen(false)}>
            Let’s chat
          </Link>
        </li>
      </ul>
      <div className="nav-tools">
        <SiteSearch items={searchItems} onNavigate={() => setMobileOpen(false)} />
        <ReadingDock closeOther={() => setMobileOpen(false)} closeSignal={mobileOpen} />
        <button className="nav-mobile-toggle" type="button" aria-expanded={mobileOpen} aria-controls="main-nav-links" onClick={() => setMobileOpen((open) => !open)}>
          Menu
        </button>
      </div>
    </nav>
  );
}
