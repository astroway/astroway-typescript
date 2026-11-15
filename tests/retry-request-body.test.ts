import { describe, it, expect } from 'vitest';
import { Astroway } from '../src/index.js';

describe('a retried POST resends its body', () => {
  it('the second attempt reads the same body, no "already been used"', async () => {
    const bodies: string[] = [];
    let n = 0;
    const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit) => {
      const req = input instanceof Request ? input : new Request(input, init);
      bodies.push(await req.text());
      n += 1;
      if (n === 1) return new Response('{"ok":false,"error":{"code":"X","message":"busy"}}', { status: 503, headers: { 'content-type': 'application/json' } });
      return new Response('{"ok":true,"data":{"x":1}}', { status: 200, headers: { 'content-type': 'application/json' } });
    };
    const aw = new Astroway({ apiKey: 'aw_test_x', fetch: fetchImpl as typeof fetch, retry: { maxRetries: 1, baseDelayMs: 1 } });
    await aw.chart.compute({ date: '1990-05-15', time: '15:30', latitude: 50.45, longitude: 30.52, timezoneOffset: 3 } as any);
    expect(n).toBe(2);
    expect(bodies[1]).toBe(bodies[0]);
    expect(bodies[0]).toContain('1990-05-15');
  });
});
