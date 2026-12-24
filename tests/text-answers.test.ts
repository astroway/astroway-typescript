import { describe, it, expect } from 'vitest';
import { Astroway } from '../src/index.js';

const chart = { date: '1990-07-14', time: '14:30:00', timezoneOffset: 3, latitude: 50.45, longitude: 30.52 };
const client = (body: string, type: string) => new Astroway({
  apiKey: 'aw_test_x',
  fetch: (async () => new Response(body, { status: 200, headers: { 'content-type': type, 'x-request-id': 'r1' } })) as typeof fetch,
});

describe('answers that are text', () => {
  it.each([['text/markdown; charset=utf-8', '# Natal\n"quoted"'], ['text/html; charset=utf-8', '<h1>Natal</h1>'], ['image/svg+xml', '<svg/>']])('%s comes back as a string', async (type, body) => {
    expect(await client(body, type).reports.natal({ chart, format: 'markdown' } as never)).toBe(body);
  });
  it('JSON is unwrapped as before', async () => {
    expect(await client('{"ok":true,"data":{"url":"u"}}', 'application/json').reports.natal({ chart } as never)).toEqual({ url: 'u' });
  });
  it("a caller's own parseAs gets the raw text", async () => {
    const r = await client('# Natal', 'text/markdown').client.POST('/reports/natal' as never, { body: { chart }, parseAs: 'text' } as never) as { data: unknown };
    expect(r.data).toBe('# Natal');
  });
});
