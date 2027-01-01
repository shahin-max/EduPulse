import { ApiError } from "@/lib/api";

/** What the student chose for one question; only the changed fields are sent. */
export type AnswerInput = { selectedOptionId?: number | null; isMarkedForReview?: boolean };

export type QueueState = {
  /** Questions not yet stored on the server. */
  pending: number;
  /** The last try failed (no internet, server busy); it is retried until it works. */
  offline: boolean;
};

type Handlers = {
  send: (questionId: number, input: AnswerInput) => Promise<void>;
  onState: (state: QueueState) => void;
  /** The server refused this answer for good (not a connection problem). */
  onRejected: (questionId: number, error: ApiError) => void;
  /** 409: time ran out or the attempt was closed elsewhere. */
  onClosed: (error: ApiError) => void;
};

const PARALLEL = 4;
const RETRY_MS = [2_000, 4_000, 8_000, 15_000];
const storageKey = (attemptId: number) => `edupulse-test-${attemptId}`;

/** No connection, a timeout, "too many requests", a server error or an ended login: worth trying again. */
const temporary = (e: unknown) => !(e instanceof ApiError) || e.status === 0 || e.status === 401 || e.status === 429 || e.status >= 500;

/** Answers of an attempt kept on this device because they had not reached the server. */
export function storedAnswers(attemptId: number): Map<number, AnswerInput> {
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(storageKey(attemptId)) ?? "[]");
    return new Map(Array.isArray(rows) ? rows as [number, AnswerInput][] : []);
  } catch {
    return new Map();
  }
}

export function clearStoredAnswers(attemptId: number) {
  try { localStorage.removeItem(storageKey(attemptId)); } catch {}
}

/**
 * Sends a test's answers to the server and never drops one: an answer that cannot be sent stays on this
 * device (also across a reload) and is retried until it gets through. A question holds only its latest
 * answer, so a quick change of mind can't be stored in the wrong order.
 */
export class AnswerQueue {
  private pending: Map<number, AnswerInput>;
  private running: Promise<boolean> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private failures = 0;
  private stopped = true;

  constructor(private attemptId: number, private handlers: Handlers) {
    this.pending = storedAnswers(attemptId);
  }

  /** Begins sending, first whatever an earlier visit left behind. */
  start() {
    this.stopped = false;
    if (this.pending.size) void this.flush();
  }

  /** Stops sending (leaving the page). Unsent answers stay on the device. */
  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  push(questionId: number, input: AnswerInput) {
    // A new object each time: an answer changed while it is being sent is then sent again.
    this.pending.set(questionId, { ...this.pending.get(questionId), ...input });
    this.changed();
    void this.flush();
  }

  /** Sends everything now. False when something could not be sent (it is retried later). */
  flush(): Promise<boolean> {
    if (this.stopped) return Promise.resolve(this.pending.size === 0);
    clearTimeout(this.timer);
    this.running ??= this.run().finally(() => { this.running = null; });
    return this.running;
  }

  private async run(): Promise<boolean> {
    while (this.pending.size && !this.stopped) {
      const batch = [...this.pending].slice(0, PARALLEL);
      const results = await Promise.all(batch.map(([id, input]) => this.sendOne(id, input)));
      if (this.stopped) break;
      if (results.includes(false)) {
        this.failures += 1;
        this.changed();
        this.timer = setTimeout(() => void this.flush(), RETRY_MS[Math.min(this.failures, RETRY_MS.length) - 1]);
        return false;
      }
      this.failures = 0;
      this.changed();
    }
    return this.pending.size === 0;
  }

  /** False only when the answer has to be tried again. */
  private async sendOne(questionId: number, input: AnswerInput): Promise<boolean> {
    try {
      await this.handlers.send(questionId, input);
    } catch (e) {
      if (temporary(e)) return false;
      const error = e as ApiError;
      if (error.status === 409) {
        if (!this.stopped) {
          this.stop();
          this.pending.clear();
          this.changed();
          this.handlers.onClosed(error);
        }
        return true;
      }
      this.pending.delete(questionId);
      this.handlers.onRejected(questionId, error);
      return true;
    }
    if (this.pending.get(questionId) === input) this.pending.delete(questionId);
    return true;
  }

  private changed() {
    try {
      if (this.pending.size) localStorage.setItem(storageKey(this.attemptId), JSON.stringify([...this.pending]));
      else clearStoredAnswers(this.attemptId);
    } catch {}
    this.handlers.onState({ pending: this.pending.size, offline: this.failures > 0 });
  }
}
