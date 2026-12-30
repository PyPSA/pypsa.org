import { flushSync, mount, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const pageStore = vi.hoisted(() => ({ url: new URL("http://localhost/") }));

vi.mock("$app/stores", () => ({
  page: {
    subscribe(run: (value: { url: URL }) => void) {
      run({ url: pageStore.url });
      return () => {};
    },
  },
}));

const { default: Navbar } = await import("$lib/components/Navbar.svelte");

const ACTIVE = "bg-primary/10";
let navbar: Record<string, unknown> | undefined;

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  });
  // jsdom cannot navigate; keep link clicks from trying.
  document.addEventListener("click", preventNavigation);
});

afterEach(async () => {
  if (navbar) await unmount(navbar);
  navbar = undefined;
  document.body.innerHTML = "";
  document.removeEventListener("click", preventNavigation);
});

function preventNavigation(event: Event) {
  event.preventDefault();
}

function openMenu(path: string) {
  pageStore.url = new URL(path, "http://localhost/");
  navbar = mount(Navbar, { target: document.body });
  flushSync();
  document.querySelector<HTMLElement>('[aria-label="Open menu"]')!.click();
  flushSync();
  return document.querySelector<HTMLElement>('[role="dialog"]')!;
}

function link(menu: HTMLElement, href: string) {
  return menu.querySelector<HTMLAnchorElement>(`a[href="${href}"]`)!;
}

// The entry's styled element is the link itself or a control nested in it.
function isHighlighted(menu: HTMLElement, href: string) {
  const anchor = link(menu, href);
  return [anchor, ...anchor.querySelectorAll("*")].some((el) => el.classList.contains(ACTIVE));
}

async function clickAndWait(element: HTMLElement) {
  element.click();
  flushSync();
  // The sheet stays in the DOM until its closing animation is over.
  await new Promise((resolve) => setTimeout(resolve, 600));
}

describe("mobile menu", () => {
  test("has no button inside a link", () => {
    const menu = openMenu("/");
    expect(menu.querySelectorAll("a button")).toHaveLength(0);
  });

  test("highlights Events on an event detail page", () => {
    const menu = openMenu("/events/4th-user-meeting");
    expect(isHighlighted(menu, "/events")).toBe(true);
    expect(isHighlighted(menu, "/roadmap")).toBe(false);
  });

  test.each(["/events", "/roadmap"])("highlights the current page on %s", (path) => {
    const menu = openMenu(path);
    expect(isHighlighted(menu, path)).toBe(true);
  });

  test("starts keyboard focus on the first menu entry", async () => {
    const menu = openMenu("/");
    await vi.waitFor(() => expect(document.activeElement).toBe(link(menu, "/#features")));
  });

  test("closes on a logo click on the homepage", async () => {
    const menu = openMenu("/");
    await clickAndWait(link(menu, "/"));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  test("closes on a page link click", async () => {
    const menu = openMenu("/");
    await clickAndWait(link(menu, "/roadmap"));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  test("opens Docs in a new tab and closes", async () => {
    const menu = openMenu("/");
    const docs = menu.querySelector<HTMLAnchorElement>('a[target="_blank"]')!;
    expect(docs.textContent).toContain("Docs");
    expect(docs.getAttribute("rel")).toBe("noopener noreferrer");
    await clickAndWait(docs);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });
});
