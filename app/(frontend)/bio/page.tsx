import type { Metadata } from 'next';
import { SITE_NAME } from '@/lib/site-brand';
import { websiteAmazonHref } from '@/lib/amazon-attribution';
import EssayEntry from '@/app/components/EssayEntry';
import Link from 'next/link';
import SubscriptionForm from '@/app/components/SubscriptionForm';
import StartReadingShelf from '@/app/components/StartReadingShelf';
import { getStartReadingShelf } from '@/lib/reader-discovery';
import { bookPath, getBook } from '@/data/books';

const estelle = getBook('estelles-children')!;
const description = `Austen Tucker-Crowder is a Chicago novelist, artist, and AI enablement leader. Their fantasy novel ${estelle.title} follows a century of trans magic and chosen family.`;

export const metadata: Metadata = {
  title: 'Bio',
  description,
  alternates: { canonical: '/bio' },
  openGraph: {
    type: 'profile',
    title: `Bio | ${SITE_NAME}`,
    description,
    url: '/bio',
  },
  twitter: {
    card: 'summary_large_image',
    title: `Bio | ${SITE_NAME}`,
    description,
  },
};

const sectionHeadingStyle = {
  fontSize: '1.3rem',
  marginBottom: '1rem',
  color: 'var(--accent)',
  borderBottom: '1px solid var(--border)',
  paddingBottom: '0.5rem',
} as const;

const cardStyle = {
  padding: '1.25rem',
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: '12px',
  marginBottom: '1rem',
} as const;

const tagStyle = {
  display: 'inline-block',
  padding: '0.2rem 0.65rem',
  background: 'var(--btn-bg)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-pill)',
  fontSize: '1.125rem',
  color: 'var(--fg-muted)',
  marginRight: '0.4rem',
  marginBottom: '0.4rem',
} as const;

function Tag({ label }: { label: string }) {
  return <li style={tagStyle}>{label}</li>;
}

export default async function BioPage() {
  const shelf = await getStartReadingShelf();

  return (
    <main style={{ maxWidth: '740px', margin: '0 auto', padding: 'clamp(1rem, 4vw, 2rem) 1rem' }}>

      {/* Header */}
      <section style={{ marginBottom: '2.5rem', marginTop: '1.5rem', textAlign: 'center' }}>
        <h1 className="gaysparkles" style={{ fontSize: 'clamp(1.5rem, 5vw, 2rem)', marginBottom: '0.5rem' }}>
          Austen Tucker-Crowder
        </h1>
        <p style={{ color: 'var(--fg-muted)', fontSize: '1.125rem', margin: '0 0 0.5rem' }}>
          novelist &middot; builder &middot; AI enablement &middot; program manager &middot; agile coach
        </p>
        <p style={{ color: 'var(--fg-muted)', fontSize: '1.125rem', margin: '0 0 1rem' }}>
          Chicago, IL
        </p>
      </section>

      <section style={{ marginBottom: '2.5rem' }} aria-labelledby="writer-reading-heading">
        <h2 id="writer-reading-heading" style={sectionHeadingStyle}>Writer</h2>
        <p style={{ fontSize: '1.125rem', lineHeight: 1.7, margin: '0 0 1rem' }}>
          In my novel <Link href={bookPath(estelle)}><em>{estelle.title}</em></Link>, every trans kid
          who finds Lady Estelle’s door gets a hot meal and a spellbook. A century later, the family
          is still arguing about who gets to learn magic.
        </p>
        <p style={{ color: 'var(--fg-muted)', fontSize: '1.125rem', lineHeight: 1.7, margin: '0 0 1.25rem' }}>
          I write fiction and essays about work, access, technology, and the strange ways people make a life.
        </p>
        <EssayEntry />
        <div id="birdo" style={cardStyle}>
          <p style={{ lineHeight: 1.8, margin: '0 0 1rem' }}>
            Some weird trivia about me: I am, apparently, the preeminent scholar of Birdo’s gender identity.
          </p>
          <p style={{ lineHeight: 1.8, margin: '0 0 1rem' }}>
            In 2009, I wrote a three-part series following Birdo through the years, examining how Nintendo handled her gender identity across games and cultures.
          </p>
          <p style={{ lineHeight: 1.8, margin: '0 0 1rem' }}>
            All three installments are now preserved in the archives of the Strong National Museum of Play.
          </p>
          <p style={{ lineHeight: 1.8, margin: '0 0 1rem' }}>
            Of all the ways I could have secured my place in history, I’m delighted that it involves a pink dinosaur with a bow.
          </p>
          <p style={{ margin: 0 }}>
            <Link href="/bookshelf#archival-collections">See the museum’s archival record on my Bookshelf.</Link>
          </p>
        </div>
        <StartReadingShelf items={shelf} heading="Read something" headingId="bio-start-reading" compact />
      </section>

      {/* Artist */}
      <section style={{ marginBottom: '2.5rem' }} aria-labelledby="artist-heading">
        <h2 id="artist-heading" style={sectionHeadingStyle}>Artist</h2>
        <div style={cardStyle}>
          <p style={{ lineHeight: 1.8, margin: '0 0 1rem' }}>
            I make art with AI. I&apos;m a low-vision, aphantasic artist, so I&apos;m
            unmoored from the visual detail of reality. I get to build my own — one
            shaped by memory, feeling, and the 1990s cartoons that taught me how
            people move.
          </p>
          <p style={{ lineHeight: 1.8, margin: 0 }}>
            My imagination begins with emotional geometry: who belongs beside whom,
            what their shapes communicate, and how it feels when they share a world.
          </p>
        </div>
      </section>

      {/* Professional work */}
      <section style={{ marginBottom: '2.5rem' }} aria-labelledby="professional-work-heading">
        <h2 id="professional-work-heading" style={sectionHeadingStyle}>Professional work</h2>
        <div style={cardStyle}>
          <p style={{ lineHeight: 1.8, margin: '0 0 1rem' }}>
            I&apos;m Austen — a builder and accessibility-first facilitator who helps teams make AI
            transformation practical through working tools, clear goals, and room to learn by building.
            My most recent completed professional chapter was AI Enablement and Transformation at
            ActiveCampaign.
          </p>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: 1.8 }}>
            <li>Helped raise agentic-coding adoption from roughly 2% to 43% of merge requests; it was still climbing at departure.</li>
            <li>Led a March 2026 roadshow for product managers across three continents, introducing Cursor and agentic AI; attendees began producing prototypes afterward.</li>
            <li>Built Wavelength, an MCP-enabled operating artifact containing tasks, RAID-log items, and program state.</li>
          </ul>
        </div>
      </section>

      {/* What I do */}
      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={sectionHeadingStyle}>What I do</h2>
        <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: '1rem', listStyle: 'none', padding: 0, margin: 0 }}>
          {[
            {
              title: 'AI Enablement',
              body: 'Designing the systems, curricula, and cultural scaffolding that let organizations actually use AI — not just buy it.',
            },
            {
              title: 'Facilitation',
              body: 'Running workshops, Worksites, and decision-forcing sessions that actually produce artifacts, not just sticky notes.',
            },
            {
              title: 'Program Management',
              body: 'Cross-functional coordination across engineering, product, design, and exec leadership — keeping things moving and honest.',
            },
            {
              title: 'Building',
              body: 'Writing code, shipping tools, and making software that I or other people actually want to use.',
            },
          ].map(({ title, body }) => (
            <li key={title} style={cardStyle}>
              <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.125rem', color: 'var(--accent)' }}>{title}</h3>
              <p style={{ margin: 0, fontSize: '1.125rem', lineHeight: 1.7, color: 'var(--fg-muted)' }}>{body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Interests */}
      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={sectionHeadingStyle}>Interests &amp; obsessions</h2>
        <div style={cardStyle}>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {[
              'AI agents & tooling', 'board game design', 'fiction writing', 'facilitation theory',
              'MCP servers', 'constructivism', 'accessibility', 'Next.js', 'Markdown publishing',
              'systems thinking', 'Agile coaching', 'Cursor IDE', 'weird personal projects',
              'Chicago', 'tabletop RPGs',
            ].map((t) => <Tag key={t} label={t} />)}
          </ul>
        </div>
      </section>

      {/* This site */}
      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={sectionHeadingStyle}>About this site</h2>
        <div style={cardStyle}>
          <p style={{ lineHeight: 1.8, margin: '0 0 1rem' }}>
            {SITE_NAME} is my personal corner of the internet. It&apos;s built with Next.js 16,
            repository-owned Markdown, and Vercel — and it doubles as a sandbox where I try things out.
          </p>
          <p style={{ lineHeight: 1.8, margin: 0 }}>
            The name is about arcades in the older, weirder sense — wonder, novelty, and the
            cabinets crammed into the back of the room. Mine are the strange imports the owner
            brought in for himself: the side projects, the experiments, the games nobody asked for.
          </p>
        </div>
      </section>

      {/* Bibliography */}
      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={sectionHeadingStyle}>Bibliography</h2>
        <div style={cardStyle}>
          <p style={{ lineHeight: 1.8, margin: '0 0 1rem' }}>
            A few highlights from twenty years of writing under several names:
          </p>
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1rem' }}>
            <li style={{ marginBottom: '0.6rem', lineHeight: 1.6 }}>
              <strong><Link href={bookPath(estelle)}>{estelle.title}</Link></strong>{' '}
              <span style={{ color: 'var(--fg-muted)' }}>({estelle.releaseYear}, {estelle.publisher}) — novel</span>
            </li>
            <li style={{ marginBottom: '0.6rem', lineHeight: 1.6 }}>
              <strong>
                <a href="https://furplanet.com/shop/item.aspx?itemid=778" target="_blank" rel="noopener noreferrer">
                  The Painted Cat
                </a>
              </strong>{' '}
              <span style={{ color: 'var(--fg-muted)' }}>(2015, Argyll Productions / FurPlanet) — novel</span>
            </li>
            <li style={{ marginBottom: '0.6rem', lineHeight: 1.6 }}>
              <strong>
                <a href={websiteAmazonHref('https://www.amazon.com/dp/B00H7K7EYQ')} target="_blank" rel="noopener noreferrer">
                  A Fuzzy Place
                </a>
              </strong>{' '}
              <span style={{ color: 'var(--fg-muted)' }}>(2013) — short story collection</span>
            </li>
            <li style={{ marginBottom: '0.6rem', lineHeight: 1.6 }}>
              <strong>
                <a href="https://www.amazon.com/Bait-Switch-Austen-Crowder/dp/145631890X" target="_blank" rel="noopener noreferrer">
                  Bait and Switch
                </a>
              </strong>{' '}
              <span style={{ color: 'var(--fg-muted)' }}>(2010, Anthropomorphic Dreams) — novel</span>
            </li>
            <li style={{ marginBottom: '0.6rem', lineHeight: 1.6 }}>
              <a href="http://bilerico.lgbtqnation.com/contributors/austen_crowder/" target="_blank" rel="noopener noreferrer">
                106 essays at The Bilerico Project
              </a>{' '}
              <span style={{ color: 'var(--fg-muted)' }}>(2009–2012) — LGBTQ politics, trans issues, gaming, identity</span>
            </li>
            <li style={{ marginBottom: '0.6rem', lineHeight: 1.6 }}>
              <a href="http://anthrozine.com/site/anthrology-3.html" target="_blank" rel="noopener noreferrer">
                Short fiction and poetry in <em>Anthro</em> magazine
              </a>{' '}
              <span style={{ color: 'var(--fg-muted)' }}>(2006–2007) — as Slyford T. Rabbit</span>
            </li>
          </ul>
          <p style={{ margin: 0, fontSize: '1.125rem' }}>
            <Link
              href="/bookshelf"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '1.125rem',
                letterSpacing: '0.04em',
                color: 'var(--accent)',
                textDecoration: 'none',
              }}
            >
              See the full bookshelf →
            </Link>
          </p>
        </div>
      </section>

      {/* Hear from me */}
      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={sectionHeadingStyle}>Hear from me directly</h2>
        <SubscriptionForm
          source="bio"
          audiences={['all']}
          updateMode="add"
          magnet="carl"
          presentation="compact"
          submitLabel="Send me new work"
        />
      </section>

      {/* Links */}
      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={sectionHeadingStyle}>Find me</h2>
        <div style={cardStyle}>
          <p style={{ margin: '0 0 0.5rem', fontSize: '1.125rem' }}>
            <strong>Email:</strong>{' '}
            <a href="mailto:austen.crowder@gmail.com">austen.crowder@gmail.com</a>
          </p>
          <p style={{ margin: '0 0 0.5rem', fontSize: '1.125rem' }}>
            <strong>GitHub:</strong>{' '}
            <a href="https://github.com/Arcadesys" target="_blank" rel="noopener noreferrer">
              github.com/Arcadesys
            </a>
          </p>
          <p style={{ margin: 0, fontSize: '1.125rem' }}>
            <strong>Site:</strong>{' '}
            <Link href="/">thearcades.me</Link>
          </p>
        </div>
      </section>

    </main>
  );
}
