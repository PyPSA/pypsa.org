import { describe, expect, it } from "vitest";
import { stepNext, stepPrev, visibleCount, wheelDirection } from "../src/lib/carousel";

describe("visibleCount", () => {
  it.each([
    [0, 1],
    [639, 1],
    [640, 2],
    [1023, 2],
    [1024, 3],
    [1920, 3],
  ])("width %i shows %i cards", (width, expected) => {
    expect(visibleCount(width)).toBe(expected);
  });
});

describe("wheelDirection", () => {
  it.each([
    [10, 0, null],
    [11, 0, "next"],
    [-11, 0, "prev"],
    [11, 11, null],
    [11, 20, null],
    [11, -5, "next"],
  ])("(%i, %i) gives %s", (dx, dy, expected) => {
    expect(wheelDirection(dx, dy)).toBe(expected);
  });
});

describe("stepNext", () => {
  const count = 6;
  it("advances from the first index", () => {
    expect(stepNext(0, count, 3)).toEqual({ index: 1, snapBack: false });
  });
  it("advances to the last real index without snapping", () => {
    expect(stepNext(count - 2, count, 3)).toEqual({ index: count - 1, snapBack: false });
  });
  it("snaps back after stepping past the last index", () => {
    expect(stepNext(count - 1, count, 3)).toEqual({ index: count, snapBack: true });
  });
  it("does not move when every card fits", () => {
    expect(stepNext(0, 3, 3)).toBeNull();
    expect(stepNext(0, 2, 3)).toBeNull();
  });
});

describe("stepPrev", () => {
  const count = 6;
  it("jumps to the duplicated set from the first index", () => {
    expect(stepPrev(0, count, 3)).toEqual({ index: count, snapBack: true });
  });
  it("steps back from a middle index", () => {
    expect(stepPrev(2, count, 3)).toEqual({ index: 1, snapBack: false });
  });
  it("does not move when every card fits", () => {
    expect(stepPrev(0, 3, 3)).toBeNull();
    expect(stepPrev(0, 2, 3)).toBeNull();
  });
});
