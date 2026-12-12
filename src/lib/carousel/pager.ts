// Looping carousel state shared by the homepage carousels. The track renders
// the items twice, so stepping past the last item animates onto the copy and
// then jumps back to index 0 with the transition switched off.

export type Timers = {
  setTimeout(fn: () => void, ms: number): unknown;
  setInterval(fn: () => void, ms: number): unknown;
  clearInterval(id: unknown): void;
};

export type PagerState = { index: number; transitioning: boolean };

export type WheelResult = "ignored" | "locked" | "stepped";

const WRAP_RESET_MS = 500;
const TRANSITION_RESTORE_MS = 50;
const WHEEL_LOCK_MS = 600;
const AUTOPLAY_MS = 5000;

// Resolved at call time so fake timers installed after import still apply.
const globalTimers: Timers = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
  clearInterval: (id) => globalThis.clearInterval(id as ReturnType<typeof setInterval>),
};

/** Items per view: 1 below 640 px, 2 below 1024 px, 3 otherwise. */
export function visibleCountForWidth(width: number): 1 | 2 | 3 {
  if (width < 640) return 1;
  if (width < 1024) return 2;
  return 3;
}

/** Step direction for a wheel delta: only a dominant horizontal swipe over 10 px counts. */
export function wheelStep(dx: number, dy: number): 1 | -1 | 0 {
  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
    return dx > 0 ? 1 : -1;
  }
  return 0;
}

export class CarouselPager {
  private index = 0;
  private transitioning = true;
  private readonly length: number;
  private readonly onChange: (s: PagerState) => void;
  private readonly timers: Timers;
  private wheelLocked = false;
  private autoplayId: unknown = null;
  private autoplayEnabled = true;

  constructor(opts: { length: number; onChange: (s: PagerState) => void; timers?: Timers }) {
    this.length = opts.length;
    this.onChange = opts.onChange;
    this.timers = opts.timers ?? globalTimers;
  }

  get state(): PagerState {
    return { index: this.index, transitioning: this.transitioning };
  }

  private set(index: number, transitioning: boolean) {
    this.index = index;
    this.transitioning = transitioning;
    this.onChange(this.state);
  }

  next(visibleCount: number) {
    if (this.length <= visibleCount) return;
    this.set(this.index + 1, this.transitioning);

    if (this.index >= this.length) {
      this.timers.setTimeout(() => {
        this.set(0, false);
        this.timers.setTimeout(() => {
          this.set(this.index, true);
        }, TRANSITION_RESTORE_MS);
      }, WRAP_RESET_MS);
    }
  }

  prev(visibleCount: number) {
    if (this.length <= visibleCount) return;

    if (this.index === 0) {
      this.set(this.length, false);
      this.timers.setTimeout(() => {
        this.set(this.index - 1, true);
      }, TRANSITION_RESTORE_MS);
    } else {
      this.set(this.index - 1, this.transitioning);
    }
  }

  goTo(index: number) {
    this.set(index, this.transitioning);
  }

  /** The caller prevents the event's default unless this returns "ignored". */
  wheel(dx: number, dy: number, visibleCount: number): WheelResult {
    if (this.wheelLocked) return "locked";

    const step = wheelStep(dx, dy);
    if (step === 0) return "ignored";

    this.wheelLocked = true;
    if (step > 0) {
      this.next(visibleCount);
    } else {
      this.prev(visibleCount);
    }
    this.stopAutoplay();
    this.timers.setTimeout(() => {
      this.wheelLocked = false;
    }, WHEEL_LOCK_MS);
    return "stepped";
  }

  startAutoplay(getVisibleCount: () => number) {
    this.autoplayId = this.timers.setInterval(() => {
      if (this.autoplayEnabled) {
        this.next(getVisibleCount());
      }
    }, AUTOPLAY_MS);
  }

  /** Stops autoplay for good, as any manual navigation does. */
  stopAutoplay() {
    this.autoplayEnabled = false;
    this.clearAutoplay();
  }

  destroy() {
    this.clearAutoplay();
  }

  private clearAutoplay() {
    if (this.autoplayId) {
      this.timers.clearInterval(this.autoplayId);
      this.autoplayId = null;
    }
  }
}
