export type TurnstileResult = 'passed' | 'failed' | 'unavailable';

/** Checks a one-time Turnstile token with Cloudflare. Anything uncertain is never 'passed'. */
export async function verifyTurnstile(
  token: string,
  expected: { action: string; hostnames: readonly string[] },
): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return 'unavailable';
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    if (!response.ok) return 'unavailable';
    const result = await response.json() as { success?: boolean; action?: string; hostname?: string };
    return result.success === true
      && result.action === expected.action
      && expected.hostnames.includes(result.hostname ?? '') ? 'passed' : 'failed';
  } catch {
    return 'unavailable';
  }
}
