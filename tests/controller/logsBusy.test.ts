import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RequestContext } from '../../src/utils/types/internal/request';

vi.mock('../../src/controller/global/notification', () => ({ showError: vi.fn() }));
vi.mock('../../src/controller/global/availability', () => ({ reportResponse: vi.fn() }));

const { getEntityLogs, logLimiter } = await import('../../src/model/logs');
const { showError } = await import('../../src/controller/global/notification');

let backend = 0;
let ctx: RequestContext;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

describe('getEntityLogs', () => {
  beforeEach(() => {
    // A fresh backend per test: limiters and cache entries are per URL.
    ctx = {
      yacURL: `https://yac-${++backend}.example.org`,
      entityTypeName: 'host',
      accessedEntityType: null,
      backendObject: null,
      entityTypeList: null,
    };
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(showError).mockClear();
  });

  it('returns the logs', async () => {
    const log = {
      name: 'install',
      time: '2026-12-17T10:00:00Z',
      message: 'ok',
      problem: false,
      progress: null,
      has_content: false,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json([log])),
    );
    await expect(getEntityLogs('a', ctx)).resolves.toEqual({ kind: 'success', logs: [log] });
  });

  it('reports a 429 as busy without a toast and slows the backend down', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json({ detail: 'Too Many Requests' }, 429)),
    );
    await expect(getEntityLogs('a', ctx)).resolves.toEqual({ kind: 'busy' });
    expect(showError).not.toHaveBeenCalled();
    expect(logLimiter(ctx.yacURL ?? '').concurrency).toBeLessThan(6);
  });

  it('reports a blocked request (429 without CORS headers) as busy without a toast', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    );
    await expect(getEntityLogs('a', ctx)).resolves.toEqual({ kind: 'busy' });
    expect(showError).not.toHaveBeenCalled();
  });

  it('keeps at most 6 log requests per backend in flight', async () => {
    const pending: Array<() => void> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>((res) => {
            pending.push(() => res(json([])));
          }),
      ),
    );
    const calls = Array.from({ length: 20 }, (_, i) => getEntityLogs(`e${i}`, ctx));
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(6));

    pending.shift()?.();
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(7));

    while (pending.length) {
      pending.shift()?.();
      await new Promise((r) => setTimeout(r, 0));
    }
    const results = await Promise.all(calls);
    expect(results.every((r) => r.kind === 'success')).toBe(true);
  });
});
