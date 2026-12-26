import type { Metadata } from 'next';

import SubscriptionForm from '@/app/components/SubscriptionForm';
import { SITE_NAME } from '@/lib/site-brand';

export const metadata: Metadata = {
  title: 'Subscribe',
  description: 'Get Carl, a free story about an aging android, when you sign up for new writing by email.',
  alternates: { canonical: '/subscribe' },
};

export default function SubscribePage() {
  return (
    <main style={{ width: 'min(100% - 2rem, 760px)', margin: '0 auto', padding: 'clamp(3rem, 8vw, 6rem) 0' }}>
      <p style={{ margin: '0 0 0.75rem', color: 'var(--neon-pink)', fontSize: '1.125rem', fontWeight: 700 }}>
        {SITE_NAME}
      </p>
      <h1 style={{ margin: '0 0 1rem', fontSize: 'clamp(2.4rem, 8vw, 4.5rem)', lineHeight: 1.1 }}>
        Read <em>Carl</em> free
      </h1>
      <p style={{ maxWidth: '62ch', margin: '0 0 2rem', color: 'var(--fg)', fontSize: '1.25rem', lineHeight: 1.7 }}>
        An aging android only knows how to keep working. Sign up for new fiction and essays by email, and download the story in PDF and EPUB. We&rsquo;ll send one confirmation email for your request.
      </p>
      <SubscriptionForm
        source="subscribe-page"
        magnet="carl"
        audiences={['all']}
        updateMode="add"
        showPreferences
        showGiftDetails={false}
        submitLabel="Get Carl free"
        successMessage="Your copy of Carl is ready to download."
      />
    </main>
  );
}
