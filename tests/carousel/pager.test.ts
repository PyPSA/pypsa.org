import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CarouselPager,
  visibleCountForWidth,
  wheelStep,
  type PagerState,
} from "../../src/lib/carousel/pager";

function makePager(length: number) {
  const onChange = vi.fn<(s: PagerState) => void>();
  const pager = new CarouselPager({ length, onChange });
  return { pager, onChange };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("visibleCountForWidth", () => {
  it.each([
    [639, 1],
    [640, 2],
    [1023, 2],
    [1024, 3],
  ])("maps %i px to %i items", (width, count) => {
    expect(visibleCountForWidth(width)).toBe(count);
  });
});

describe("wheelStep", () => {
  it("needs a horizontal delta above 10", () => {
    expect(wheelStep(10, 0)).toBe(0);
    expect(wheelStep(11, 0)).toBe(1);
  });

  it("ignores a vertically dominant delta", () => {
    expect(wheelStep(30, 40)).toBe(0);
    expect(wheelStep(30, 30)).toBe(0);
  });

  it("steps back on a negative delta", () => {
    expect(wheelStep(-11, 0)).toBe(-1);
  });
});

describe("CarouselPager", () => {
  it("starts at index 0 with the transition on", () => {
    const { pager } = makePager(5);
    expect(pager.state).toEqual({ index: 0, transitioning: true });
  });

  it("wraps forward past the end through the duplicated track", () => {
    const { pager, onChange } = makePager(5);
    pager.goTo(4);
    onChange.mockClear();

    pager.next(3);
    expect(pager.state).toEqual({ index: 5, transitioning: true });
    expect(onChange).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(499);
    expect(pager.state).toEqual({ index: 5, transitioning: true });

    vi.advanceTimersByTime(1);
    expect(pager.state).toEqual({ index: 0, transitioning: false });

    vi.advanceTimersByTime(49);
    expect(pager.state).toEqual({ index: 0, transitioning: false });

    vi.advanceTimersByTime(1);
    expect(pager.state).toEqual({ index: 0, transitioning: true });
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(onChange.mock.calls.map(([s]) => s)).toEqual([
      { index: 5, transitioning: true },
      { index: 0, transitioning: false },
      { index: 0, transitioning: true },
    ]);
  });

  it("steps forward without a reset inside the range", () => {
    const { pager } = makePager(5);
    pager.next(3);
    vi.advanceTimersByTime(1000);
    expect(pager.state).toEqual({ index: 1, transitioning: true });
  });

  it("wraps backward from index 0", () => {
    const { pager, onChange } = makePager(5);

    pager.prev(3);
    expect(pager.state).toEqual({ index: 5, transitioning: false });

    vi.advanceTimersByTime(49);
    expect(pager.state).toEqual({ index: 5, transitioning: false });

    vi.advanceTimersByTime(1);
    expect(pager.state).toEqual({ index: 4, transitioning: true });
    expect(onChange).toHaveBeenCalledTimes(2);

    pager.prev(3);
    expect(pager.state).toEqual({ index: 3, transitioning: true });
  });

  it.each([
    [3, 3],
    [2, 3],
  ])("does nothing with %i items and %i visible", (length, vc) => {
    const { pager, onChange } = makePager(length);
    pager.next(vc);
    pager.prev(vc);
    vi.advanceTimersByTime(1000);
    expect(onChange).not.toHaveBeenCalled();
    expect(pager.state).toEqual({ index: 0, transitioning: true });
  });

  it("goTo sets the index only", () => {
    const { pager, onChange } = makePager(5);
    pager.goTo(3);
    expect(pager.state).toEqual({ index: 3, transitioning: true });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  describe("wheel", () => {
    it("ignores a delta at the threshold and steps just above it", () => {
      const { pager } = makePager(5);
      expect(pager.wheel(10, 0, 3)).toBe("ignored");
      expect(pager.state.index).toBe(0);
      expect(pager.wheel(11, 0, 3)).toBe("stepped");
      expect(pager.state.index).toBe(1);
    });

    it("ignores a vertically dominant delta", () => {
      const { pager } = makePager(5);
      expect(pager.wheel(20, 40, 3)).toBe("ignored");
      expect(pager.state.index).toBe(0);
    });

    it("steps back on a negative delta", () => {
      const { pager } = makePager(5);
      pager.goTo(2);
      expect(pager.wheel(-20, 0, 3)).toBe("stepped");
      expect(pager.state.index).toBe(1);
    });

    it("holds the lock for 600 ms", () => {
      const { pager } = makePager(5);
      expect(pager.wheel(20, 0, 3)).toBe("stepped");

      vi.advanceTimersByTime(599);
      expect(pager.wheel(20, 0, 3)).toBe("locked");
      expect(pager.wheel(0, 40, 3)).toBe("locked");
      expect(pager.state.index).toBe(1);

      vi.advanceTimersByTime(1);
      expect(pager.wheel(20, 0, 3)).toBe("stepped");
      expect(pager.state.index).toBe(2);
    });

    it("stops autoplay on a step", () => {
      const { pager } = makePager(5);
      pager.startAutoplay(() => 3);
      pager.wheel(20, 0, 3);
      vi.advanceTimersByTime(20_000);
      expect(pager.state.index).toBe(1);
    });
  });

  describe("autoplay", () => {
    it("steps every 5000 ms with the current visible count", () => {
      const { pager } = makePager(5);
      let vc = 3;
      pager.startAutoplay(() => vc);

      vi.advanceTimersByTime(4999);
      expect(pager.state.index).toBe(0);
      vi.advanceTimersByTime(1);
      expect(pager.state.index).toBe(1);
      vi.advanceTimersByTime(5000);
      expect(pager.state.index).toBe(2);

      vc = 5;
      vi.advanceTimersByTime(5000);
      expect(pager.state.index).toBe(2);
    });

    it("halts on stopAutoplay", () => {
      const { pager } = makePager(5);
      pager.startAutoplay(() => 3);
      vi.advanceTimersByTime(5000);
      pager.stopAutoplay();
      vi.advanceTimersByTime(20_000);
      expect(pager.state.index).toBe(1);
      expect(vi.getTimerCount()).toBe(0);
    });

    it("halts on destroy", () => {
      const { pager } = makePager(5);
      pager.startAutoplay(() => 3);
      pager.destroy();
      vi.advanceTimersByTime(20_000);
      expect(pager.state.index).toBe(0);
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
