import type { Metadata } from 'next';
import ContactForm from './ContactForm';
import styles from './contact.module.css';

export const metadata: Metadata = {
  title: 'Contact us',
  description: 'Send Austen Tucker a message at The Arcades.',
  alternates: { canonical: '/contact' },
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
