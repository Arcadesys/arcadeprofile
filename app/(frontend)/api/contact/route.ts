import { createHash } from 'node:crypto';
import { z } from 'zod';
import { MailAmbiguousError, sendMail } from '@/lib/mail-transport';
import { redisCommand } from '@/lib/writing-signup';

const fields = z.object({
  name: z.string().trim().max(100).regex(/^[^\r\n]*$/).optional(),
  email: z.string().trim().max(254).email(),
  message: z.string().trim().min(1).max(4000),
  token: z.string().trim().min(1).max(2048),
  website: z.literal('').optional(),
}).strict();

const increment = 'local n=redis.call("INCR",KEYS[1]); if n==1 then redis.call("EXPIRE",KEYS[1],600) end; return n';
const escapeHtml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export async function POST(request: Request) {
  const headers = request.headers;
  if (headers.get('origin') !== new URL(request.url).origin) return new Response(null, { status: 403 });
  if (headers.get('content-type')?.split(';')[0] !== 'application/json') return new Response(null, { status: 415 });
  if (Number(headers.get('content-length')) > 32768) return new Response(null, { status: 413 });
  const input = fields.safeParse(await request.json().catch(() => null));
  if (!input.success) return new Response(null, { status: 400 });
  const { name, email, message } = input.data;
  const ip = headers.get('x-vercel-forwarded-for') || headers.get('x-forwarded-for') || 'local';
  const key = createHash('sha256').update(ip.split(',')[0].trim()).digest('hex');
  try {
    const count = await redisCommand<number>(['EVAL', increment, 1, 'contact:rate:' + key]);
    if (!Number.isInteger(count)) throw new Error('Rate limit unavailable');
    if (count > 4) return new Response(null, { status: 429 });
    const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
    if (!secret) return new Response(null, { status: 503 });
    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: input.data.token }),
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    if (!verification.ok) return new Response(null, { status: 503 });
    const result = await verification.json();
    if (result.success !== true || result.action !== 'contact' || result.hostname !== new URL(request.url).hostname) {
      return new Response(null, { status: 403 });
    }
    const text = [name && 'Name: ' + name, 'Reply email: ' + email].filter(Boolean).join('\n') + '\n\n' + message;
    await sendMail({
      to: 'austen@thearcades.me',
      replyTo: email,
      category: 'contact',
      subject: 'New message from The Arcades contact form',
      text,
      html: '<p>' + escapeHtml(text).replaceAll('\n', '<br>') + '</p>',
      idempotencyKey: 'contact-' + createHash('sha256').update(text).digest('hex'),
    });
    return new Response(null, { status: 204 });
  } catch (error) {
    return new Response(null, { status: error instanceof MailAmbiguousError ? 502 : 503 });
  }
}
