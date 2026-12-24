import type { Metadata } from 'next';
import { SITE_NAME } from '@/lib/site-brand';
import { DEFAULT_SOCIAL_IMAGE } from '@/lib/social-image';
import ContactForm from './ContactForm';
import styles from './contact.module.css';

const description = 'Send Austen Tucker a message at The Arcades.';

export const metadata: Metadata = {
  title: 'Contact us',
  description,
  alternates: { canonical: '/contact' },
  openGraph: {
    type: 'website',
    title: `Contact us | ${SITE_NAME}`,
    description,
    url: '/contact',
    images: [DEFAULT_SOCIAL_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: `Contact us | ${SITE_NAME}`,
    description,
    images: [DEFAULT_SOCIAL_IMAGE.url],
  },
};

export default function ContactPage() {
  return (
    <main className={styles.main}>
      <h1>Contact us</h1>
      <p>We’d love to talk! Your message goes straight to Austen.</p>
      <ContactForm />
      <p>Prefer email? <a href="mailto:austen@thearcades.me">austen@thearcades.me</a></p>
    </main>
  );
}
