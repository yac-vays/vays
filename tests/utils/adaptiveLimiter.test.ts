import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdaptiveLimiter } from '../../src/utils/adaptiveLimiter';

type Outcome = 'ok' | 'busy';

/** A task that stays running until settled by the test. */
function controlled() {
  let settle!: (outcome: Outcome) => void;
  const promise = new Promise<Outcome>((res) => (settle = res));
  const task = vi.fn(() => promise);
  return { task, settle };
}

const isBusy = (o: Outcome) => o === 'busy';

function limiter(maxConcurrency = 4) {
  return new AdaptiveLimiter({
    maxConcurrency,
    recoverAfter: 2,
    minBackoffMs: 1000,
    maxBackoffMs: 8000,
    random: () => 0.5, // no jitter
  });
}

const flush = () => vi.advanceTimersByTimeAsync(0);

describe('AdaptiveLimiter', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('runs at most maxConcurrency tasks at once', async () => {
    const l = limiter(2);
    const tasks = [controlled(), controlled(), controlled()];
    const runs = tasks.map((t) => l.run(t.task, isBusy));
    await flush();
    expect(tasks.map((t) => t.task.mock.calls.length)).toEqual([1, 1, 0]);

    tasks[0].settle('ok');
    await expect(runs[0]).resolves.toBe('ok');
    await flush();
    expect(tasks[2].task).toHaveBeenCalledOnce();
  });

  it('starts priority tasks first', async () => {
    const l = limiter(1);
    const blocker = controlled();
    const normal = controlled();
    const urgent = controlled();
    l.run(blocker.task, isBusy);
    l.run(normal.task, isBusy);
    l.run(urgent.task, isBusy, { priority: true });
    await flush();

    blocker.settle('ok');
    await flush();
    expect(urgent.task).toHaveBeenCalledOnce();
    expect(normal.task).not.toHaveBeenCalled();
  });

  it('halves the concurrency and pauses once per burst of busy answers', async () => {
    const l = limiter(4);
    const burst = [controlled(), controlled(), controlled(), controlled()];
    burst.forEach((t) => l.run(t.task, isBusy));
    const next = controlled();
    l.run(next.task, isBusy);
    await flush();

    burst.forEach((t) => t.settle('busy'));
    await flush();
    // Four busy answers of tasks started together: one escalation only.
    expect(l.concurrency).toBe(2);
    expect(next.task).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(999);
    expect(next.task).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(next.task).toHaveBeenCalledOnce();
  });

  it('doubles the pause for repeated busy answers, up to the maximum', async () => {
    const l = limiter(1);
    const pauses: number[] = [];
    for (let i = 0; i < 5; i++) {
      const t = controlled();
      const run = l.run(t.task, isBusy);
      const start = Date.now();
      // Wait until the task actually started (after the previous pause).
      await flush();
      while (t.task.mock.calls.length === 0) await vi.advanceTimersByTimeAsync(100);
      pauses.push(Date.now() - start);
      t.settle('busy');
      await run;
    }
    expect(pauses).toEqual([0, 1000, 2000, 4000, 8000]);
  });

  it('recovers concurrency and drops the backoff after enough successes', async () => {
    const l = limiter(2);
    const first = controlled();
    const run = l.run(first.task, isBusy);
    await flush();
    first.settle('busy');
    await run;
    expect(l.concurrency).toBe(1);

    await vi.advanceTimersByTimeAsync(1000);
    for (let i = 0; i < 2; i++) await l.run(async () => 'ok' as Outcome, isBusy);
    expect(l.concurrency).toBe(2);

    // Backoff starts over at the minimum.
    const again = controlled();
    const run2 = l.run(again.task, isBusy);
    await flush();
    again.settle('busy');
    await run2;
    const after = controlled();
    l.run(after.task, isBusy);
    await vi.advanceTimersByTimeAsync(1000);
    expect(after.task).toHaveBeenCalledOnce();
  });

  it('drops a queued task when its signal aborts', async () => {
    const l = limiter(1);
    const blocker = controlled();
    l.run(blocker.task, isBusy);
    const dropped = controlled();
    const abort = new AbortController();
    const run = l.run(dropped.task, isBusy, { signal: abort.signal });
    const waiting = controlled();
    l.run(waiting.task, isBusy);
    await flush();

    abort.abort();
    await expect(run).rejects.toThrow();
    expect(l.queued).toBe(1);

    blocker.settle('ok');
    await flush();
    expect(dropped.task).not.toHaveBeenCalled();
    expect(waiting.task).toHaveBeenCalledOnce();
  });

  it('frees the slot when a task throws', async () => {
    const l = limiter(1);
    await expect(l.run(() => Promise.reject(new Error('boom')), isBusy)).rejects.toThrow('boom');
    await expect(l.run(async () => 'ok' as Outcome, isBusy)).resolves.toBe('ok');
  });
});
