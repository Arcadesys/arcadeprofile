import test from 'node:test';
import assert from 'node:assert/strict';
import { POST } from './route';

test('only validated, rate-limited messages reach Austen with the visitor as Reply-To', async t => {
  Object.assign(process.env, { UPSTASH_REDIS_REST_URL: 'https://redis.invalid', UPSTASH_REDIS_REST_TOKEN: 'test', RESEND_API_KEY: 'test', RESEND_FROM_EMAIL: 'site@example.org' });
  let count = 1;
  const mail: Record<string, unknown>[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    if (url === 'https://redis.invalid') return Response.json({result: count});
    assert.equal(url, 'https://api.resend.com/emails');
    mail.push(JSON.parse(String(options.body)));
    return Response.json({id: 'receipt'});
  });
  const send = async (extra = {}, origin = 'https://example.org') => (await POST(new Request('https://example.org/api/contact', {
    method: 'POST', headers: {origin, 'content-type':'application/json'},
    body: JSON.stringify({email: 'visitor@example.org', message: '<hello>', ...extra}),
  }))).status;
  assert.equal(await send({to:'other@example.org'}), 400);
  assert.equal(await send({website:'spam'}), 400);
  assert.equal(await send({email:'bad'}), 400);
  assert.equal(await send({}, 'https://other.example.org'), 403);
  assert.equal(await send(), 204);
  count = 5;
  assert.equal(await send(), 429);
  assert.equal(mail.length, 1);
  assert.deepEqual(mail[0].to, ['austen@thearcades.me']);
  assert.equal(mail[0].reply_to, 'visitor@example.org');
  assert.match(String(mail[0].html), /&lt;hello&gt;/);
});
