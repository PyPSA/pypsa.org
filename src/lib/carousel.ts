// Pure helpers shared by the homepage carousels (Models, Ecosystem).
// Timers and DOM handling stay in the components.

export type CarouselStep = { index: number; snapBack: boolean };

/** Cards visible at a viewport width, matching the Features grid breakpoints. */
export function visibleCount(width: number): 1 | 2 | 3 {
  if (width < 640) return 1;
  if (width < 1024) return 2;
  return 3;
}

/** Direction of a dominant horizontal wheel gesture, or null to ignore it. */
export function wheelDirection(dx: number, dy: number): "next" | "prev" | null {
  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
    return dx > 0 ? "next" : "prev";
  }
  return null;
}

/**
 * Forward step. `snapBack` means the index moved onto the duplicated set and
 * the component must reset to 0 once the animation ends. Null when all cards fit.
 */
export function stepNext(index: number, count: number, visible: number): CarouselStep | null {
  if (count <= visible) return null;
  return { index: index + 1, snapBack: index + 1 >= count };
}

/**
 * Backward step. From index 0 it jumps without animation to `count`, the start
 * of the duplicated set, and the component then animates one step back.
 */
export function stepPrev(index: number, count: number, visible: number): CarouselStep | null {
  if (count <= visible) return null;
  if (index === 0) return { index: count, snapBack: true };
  return { index: index - 1, snapBack: false };
}
