export interface AdaptiveLimiterOptions {
  /** Tasks running at once while all is well. */
  maxConcurrency: number;
  /** Successes needed to raise the concurrency by one again after a busy answer. */
  recoverAfter: number;
  /** Pause after the first busy answer; doubles with every further one. */
  minBackoffMs: number;
  maxBackoffMs: number;
  /** Source of the jitter (tests). */
  random?: () => number;
}

export interface RunOptions {
  /** Queue in front of the non-priority tasks. */
  priority?: boolean;
  /** Aborting it drops the task while it is still queued (`run` rejects). */
  signal?: AbortSignal;
}

interface Waiter {
  start: (epoch: number) => void;
  cancel: () => void;
}

/** Concurrency cap that halves and pauses (exponential backoff) on busy results, recovering step by step. */
export class AdaptiveLimiter {
  private readonly opts: Required<AdaptiveLimiterOptions>;
  private limit: number;
  private active = 0;
  private readonly urgent: Waiter[] = [];
  private readonly normal: Waiter[] = [];
  private successes = 0;
  private backoffMs = 0;
  private pausedUntil = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  // Bumped by every escalation: results of tasks started before it say
  // nothing new (one burst of busy answers escalates only once).
  private epoch = 0;

  constructor(opts: AdaptiveLimiterOptions) {
    this.opts = { random: Math.random, ...opts };
    this.limit = opts.maxConcurrency;
  }

  get concurrency(): number {
    return this.limit;
  }

  get queued(): number {
    return this.urgent.length + this.normal.length;
  }

  async run<T>(
    task: () => Promise<T>,
    isBusy: (result: T) => boolean,
    { priority = false, signal }: RunOptions = {},
  ): Promise<T> {
    signal?.throwIfAborted();
    const queue = priority ? this.urgent : this.normal;
    const epoch = await new Promise<number>((resolve, reject) => {
      const onAbort = () => waiter.cancel();
      const waiter: Waiter = {
        start: (e) => {
          signal?.removeEventListener('abort', onAbort);
          resolve(e);
        },
        cancel: () => {
          const i = queue.indexOf(waiter);
          if (i >= 0) queue.splice(i, 1);
          reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'));
        },
      };
      signal?.addEventListener('abort', onAbort, { once: true });
      queue.push(waiter);
      this.pump();
    });

    try {
      const result = await task();
      if (isBusy(result)) this.busy(epoch);
      else this.ok(epoch);
      return result;
    } finally {
      this.active--;
      this.pump();
    }
  }

  private busy(epoch: number) {
    if (epoch === this.epoch) {
      this.epoch++;
      this.successes = 0;
      this.limit = Math.max(1, Math.floor(this.limit / 2));
      this.backoffMs =
        this.backoffMs === 0
          ? this.opts.minBackoffMs
          : Math.min(this.backoffMs * 2, this.opts.maxBackoffMs);
    }
    // Late answers of the same burst still extend the pause (no instant retry).
    const pause = this.backoffMs * (0.75 + 0.5 * this.opts.random());
    this.pausedUntil = Math.max(this.pausedUntil, Date.now() + pause);
  }

  private ok(epoch: number) {
    if (epoch !== this.epoch || this.backoffMs === 0) return;
    if (++this.successes < this.opts.recoverAfter) return;
    this.successes = 0;
    this.limit = Math.min(this.opts.maxConcurrency, this.limit + 1);
    if (this.limit === this.opts.maxConcurrency) this.backoffMs = 0;
  }

  private pump() {
    const wait = this.pausedUntil - Date.now();
    if (wait > 0) {
      if (this.timer === null && this.queued > 0) {
        this.timer = setTimeout(() => {
          this.timer = null;
          this.pump();
        }, wait);
      }
      return;
    }
    while (this.active < this.limit) {
      const next = this.urgent.shift() ?? this.normal.shift();
      if (!next) return;
      this.active++;
      next.start(this.epoch);
    }
  }
}
