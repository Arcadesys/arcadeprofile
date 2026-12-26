import type { Audience, Magnet, Source } from '@/lib/subscribe-types';
import type { EndOfPieceKind } from '@/lib/subscription-copy';
import { endOfPieceCopy } from '@/lib/subscription-copy';
import SubscriptionForm from './SubscriptionForm';
import styles from './EndOfPieceSubscribe.module.css';

type Props = {
  /** The reader's context; copy follows it, list membership does not. */
  audience: Audience;
  source: Source;
  kind: EndOfPieceKind;
  seriesTitle?: string;
  totalParts?: number;
  seriesActive?: boolean;
  /** The story offered for signing up. Change it where the reader has just finished Carl. */
  magnet?: Magnet;
};

// Broadcasts target All Writing (or Essays), so the end-of-piece capture joins
// All Writing — the same list the sitewide footer form already uses.
const END_OF_PIECE_AUDIENCES: readonly Audience[] = ['all'];

export default function EndOfPieceSubscribe(props: Props) {
  const { audience, source, kind, seriesTitle, totalParts, seriesActive, magnet = 'carl' } = props;
  if (audience === 'queer-columns' || audience === 'work-ai' || audience === 'th4f' || audience === 'all') return null;

  const heading = 'Get new writing by email';

  return (
    <section className={styles.capture} aria-labelledby="end-of-piece-subscribe-heading">
      <h2 id="end-of-piece-subscribe-heading">{heading}</h2>
      <p className={styles.copy}>{endOfPieceCopy({ kind, seriesTitle, totalParts, seriesActive })}</p>
      <SubscriptionForm
        source={source}
        audiences={END_OF_PIECE_AUDIENCES}
        updateMode="add"
        magnet={magnet}
        presentation="compact"
        submitLabel="Send me new writing"
        successMessage="Check your inbox to confirm your All Writing request."
      />
    </section>
  );
}
