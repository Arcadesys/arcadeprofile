import { MailRejectedError, readMailConfig } from '@/lib/mail-transport';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { audienceList, challengeTtlMilliseconds, createVerificationToken, encryptSignupEmail, newChallengeId, putChallenge, redisCommand, sendVerificationEmail, signupCooldownKey, signupEmailDigest, type SignupChallenge } from '@/lib/writing-signup';
import { findResendContact, isResendSuppressed } from '@/lib/resend-contacts';
import { VALID_AUDIENCES, VALID_MAGNETS, VALID_SOURCES, VALID_UPDATE_MODES, type Magnet } from '@/lib/subscribe-types';
import { verifyTurnstile } from '@/lib/turnstile';
import { parseBody } from '@/lib/validation';
import { BROOMSTICKS_GIFT, CARL_GIFT, subscriberGiftFiles } from '@/lib/subscriber-gift';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAGNETS: Record<Magnet, { files: Array<{ url: string; filename: string; label: string }> }> = {
  'subscriber-exclusive': { files: subscriberGiftFiles(BROOMSTICKS_GIFT) },
  carl: { files: subscriberGiftFiles(CARL_GIFT) },
  'it-takes-a-zoo-complete': { files: [{ url: '/novels/it-takes-a-zoo/complete/pdf', filename: 'it-takes-a-zoo-complete.pdf', label: 'Complete PDF' }] },
};
// freeplaypublishing.com forwards its signup form to this route.
const PARTNER_SIGNUP_HOSTS = ['freeplaypublishing.com', 'www.freeplaypublishing.com'];
const CHECK_FAILED = 'The security check did not finish. Please refresh the page and try again.';
const schema = z.object({
  email: z.string().trim().min(1).email(),
  audiences: z.array(z.enum(VALID_AUDIENCES)).min(1).transform(audienceList),
  source: z.enum(VALID_SOURCES).optional(),
  magnet: z.enum(VALID_MAGNETS).optional(),
  updateMode: z.enum(VALID_UPDATE_MODES).default('add'),
  // Optional here so a page opened before a release gets a clear message, not a 400.
  token: z.string().max(2048).optional(),
});

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store, max-age=0', 'Referrer-Policy': 'no-referrer' } });
}

export async function POST(request: NextRequest) {
  const parsed = await parseBody(schema, request);
  if (!parsed.ok) return parsed.response;
  const email = parsed.data.email.toLowerCase();
  const apiKey = process.env.RESEND_CONTACTS_API_KEY?.trim();
  if (!apiKey) return json({ error: 'Signup is temporarily unavailable.' }, 503);
  try { readMailConfig(); }
  catch { return json({ error: 'Signup is temporarily unavailable.' }, 503); }
  // Runs before the shared admission count, so bots cannot use up readers' signups.
  const check = parsed.data.token
    ? await verifyTurnstile(parsed.data.token, { action: 'signup', hostnames: [request.nextUrl.hostname, ...PARTNER_SIGNUP_HOSTS] })
    : 'failed';
  if (check === 'failed') return json({ error: CHECK_FAILED }, 403);
  if (check === 'unavailable') return json({ error: 'Signup is temporarily unavailable.' }, 503);
  try {
    // Shared pre-provider admission protects Resend and verification delivery
    // even when an attacker distributes requests across many addresses.
    const admissionScript = `local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n`;
    const globalWindow = Math.floor(Date.now() / 3600000);
    const globalCount = await redisCommand<number>(['EVAL', admissionScript, 1, `writing:signup-global:${globalWindow}`, 3600]);
    if (globalCount > 500) return json({ error: 'Too many signup requests. Please try again later.' }, 429);
    const admissionKey = `writing:signup-admission:${signupEmailDigest(email)}`;
    const admitted = await redisCommand<string | null>(['SET', admissionKey, '1', 'EX', 60, 'NX']);
    if (admitted !== 'OK') return json({ ok: true, confirmationRequired: true, ...(parsed.data.magnet ? { magnet: MAGNETS[parsed.data.magnet] } : {}) });
    // Claim recipient-wide delivery cooldown before any provider request. The
    // key uses the address digest only, never selected topic/audience values.
    const id = newChallengeId();
    const cooldownKey = signupCooldownKey(email);
    const claimed = await redisCommand<string | null>(['SET', cooldownKey, id, 'EX', 600, 'NX']);
    if (claimed !== 'OK') return json({ ok: true, confirmationRequired: true, ...(parsed.data.magnet ? { magnet: MAGNETS[parsed.data.magnet] } : {}) });
    // Read only. No provider write occurs until the explicit confirmation POST.
    const subscriber = await findResendContact(email, apiKey);
    if (subscriber?.unsubscribed || await isResendSuppressed(email, apiKey)) {
      return json({ ok: true, confirmationRequired: true, ...(parsed.data.magnet ? { magnet: MAGNETS[parsed.data.magnet] } : {}) });
    }
    const createdAt = Date.now();
    const challenge: SignupChallenge = {
      encryptedEmail: encryptSignupEmail(email),
      emailDigest: signupEmailDigest(email),
      audiences: parsed.data.audiences,
      source: parsed.data.source ?? null,
      createdAt,
      ...(subscriber ? { subscriberId: subscriber.id } : {}),
      status: 'pending',
    };
    let attemptedMail = false;
    try {
      await putChallenge(id, challenge);
      const token = createVerificationToken(id, createdAt + challengeTtlMilliseconds);
      attemptedMail = true;
      await sendVerificationEmail({ email, token, audiences: challenge.audiences });
    } catch (error) {
      if (!attemptedMail || error instanceof MailRejectedError) {
        await redisCommand(['DEL', cooldownKey]);
        await redisCommand(['DEL', `writing:challenge:${id}`]);
        throw error;
      }
      // An ambiguous network result keeps the ten-minute keyed cooldown so a
      // retry cannot blindly send a duplicate verification message.
      return json({ ok: true, confirmationRequired: true, deliveryPending: true, ...(parsed.data.magnet ? { magnet: MAGNETS[parsed.data.magnet] } : {}) }, 202);
    }
    return json({ ok: true, confirmationRequired: true, ...(parsed.data.magnet ? { magnet: MAGNETS[parsed.data.magnet] } : {}) });
  } catch {
    // Request data, email addresses, tokens, and provider bodies never enter logs.
    return json({ error: 'Could not send a confirmation email right now. Please try again.' }, 502);
  }
}
