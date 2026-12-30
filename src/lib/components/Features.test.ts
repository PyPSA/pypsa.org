// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { flushSync, mount, unmount } from "svelte";
import Features from "./Features.svelte";

let component: ReturnType<typeof mount> | undefined;

function resize(width: number, height = 800) {
  window.innerWidth = width;
  window.innerHeight = height;
  window.dispatchEvent(new Event("resize"));
  flushSync();
}

function render(width: number) {
  window.innerWidth = width;
  window.innerHeight = 800;
  component = mount(Features, { target: document.body });
  flushSync();
}

function click(match: (button: HTMLButtonElement) => boolean) {
  const button = [...document.querySelectorAll("button")].find(match);
  if (!button) throw new Error("button not found");
  button.click();
  flushSync();
}

const next = () => click((b) => b.getAttribute("aria-label") === "Next page");
const tab = (label: string) => click((b) => b.textContent?.trim() === label);
const pager = () => document.body.textContent?.match(/Page \d+ of \d+/)?.[0];

afterEach(() => {
  if (component) unmount(component);
  component = undefined;
  document.body.innerHTML = "";
});

describe("homepage feature pager", () => {
  it("keeps the page on a phone when only the height changes", () => {
    render(390);
    next();
    next();
    expect(pager()).toBe("Page 3 of 6");
    resize(390, 700);
    expect(pager()).toBe("Page 3 of 6");
  });

  it("keeps the page on a tablet when the width stays within the breakpoint", () => {
    render(800);
    next();
    expect(pager()).toBe("Page 2 of 2");
    resize(820);
    expect(pager()).toBe("Page 2 of 2");
  });

  it("returns to page 1 when a resize crosses a breakpoint", () => {
    render(390);
    next();
    next();
    expect(pager()).toBe("Page 3 of 6");
    resize(800);
    expect(pager()).toBe("Page 1 of 2");
  });

  it("opens a newly selected tab on its first page", () => {
    render(390);
    next();
    next();
    expect(pager()).toBe("Page 3 of 6");
    tab("Analysis");
    expect(pager()).toMatch(/^Page 1 of \d+$/);
  });
});
