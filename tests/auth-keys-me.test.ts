import { describe, it, expect } from 'vitest';
import { Astroway, AuthenticationError } from '../src/index.js';

function makeFetcher(
  impl: (input: Request | URL | string, init?: RequestInit) => Promise<Response>,
): typeof globalThis.fetch {
  return ((input: unknown, init: unknown) => impl(input as Request, init as RequestInit)) as typeof globalThis.fetch;
}

const KEY_INFO = {
  key_prefix: 'aw_live_a3f...',
  plan: 'indie',
  credits_remaining: 18432,
  credits_total_this_period: 50000,
  period_end: '2026-06-01T00:00:00.000Z',
  status: 'active',
  domain: 'example.com',
  domain_bound_at: '2026-05-14T18:22:00.000Z',
  created_at: '2026-05-12T08:00:00.000Z',
  referrer_source: 'wp_plugin',
};

describe('aw.auth.keys.me()', () => {
  it('sends GET /auth/keys/me with no body and unwraps data', async () => {
    const seen: { method: string; url: string; hasBody: boolean; key: string | null }[] = [];
    const fetcher = makeFetcher(async (input) => {
      const req = input instanceof Request ? input : new Request(String(input));
      seen.push({ method: req.method, url: req.url, hasBody: req.body !== null, key: req.headers.get('x-api-key') });
      return new Response(JSON.stringify({ ok: true, data: KEY_INFO }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    const aw = new Astroway({ apiKey: 'aw_test_x', fetch: fetcher });
    const info = await aw.auth.keys.me();

    expect(seen).toHaveLength(1);
    expect(seen[0]?.method).toBe('GET');
    expect(seen[0]?.hasBody).toBe(false);
    expect(new URL(seen[0]!.url).pathname).toMatch(/\/v1\/auth\/keys\/me$/);
    expect(seen[0]?.key).toBe('aw_test_x');
    expect(info).toEqual(KEY_INFO);
    expect(info.credits_remaining).toBe(18432);
  });

  it('throws AuthenticationError on 401', async () => {
    const fetcher = makeFetcher(async () => new Response(
      JSON.stringify({ ok: false, error: { code: 'INVALID_API_KEY', message: 'Invalid API key' } }),
      { status: 401, headers: { 'content-type': 'application/json' } },
    ));
    const aw = new Astroway({ apiKey: 'aw_test_bad', fetch: fetcher, retry: { maxRetries: 0 } });
    await expect(aw.auth.keys.me()).rejects.toBeInstanceOf(AuthenticationError);
  });
});
