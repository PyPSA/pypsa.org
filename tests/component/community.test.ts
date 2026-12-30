import { flushSync, mount, unmount, type ComponentProps } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Community from "$lib/components/Community.svelte";
import { contributors } from "$lib/contributors/list";

const FILTERS = [
  "PyPSA",
  "atlite",
  "linopy",
  "powerplantmatching",
  "technology-data",
  "PyPSA-Eur",
  "PyPSA-Earth",
  "PyPSA-USA",
  "PyPSA-DE",
];
const PAGE_CHANGE_MS = 50;

let component: ReturnType<typeof mount> | undefined;

function open(url: string, width: number, props: ComponentProps<typeof Community> = {}) {
  window.history.replaceState(null, "", url);
  window.innerWidth = width;
  component = mount(Community, { target: document.body, props });
  flushSync();
}

const cards = () => [...document.querySelectorAll<HTMLAnchorElement>("a.contributor-link")];
const links = () => cards().map((card) => card.href);

function button(label: string): HTMLButtonElement {
  const found = [...document.querySelectorAll("button")].find(
    (b) => b.getAttribute("aria-label") === label || b.textContent?.trim().startsWith(label)
  );
  if (!found) throw new Error(`No button "${label}"`);
  return found;
}

function press(label: string) {
  button(label).click();
  vi.advanceTimersByTime(PAGE_CHANGE_MS);
  flushSync();
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(async () => {
  if (component) await unmount(component);
  component = undefined;
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe("contributor grid", () => {
  it.each(FILTERS)("shows cards when opened with the %s filter", (filter) => {
    open(`/?filter=${filter}`, 1280);
    expect(button(`Filter by ${filter}`)).toBeDefined();
    expect(cards().length).toBeGreaterThan(0);
  });

  it("replaces the cards when a filter is clicked", async () => {
    open("/?filter=PyPSA-Eur", 1280);
    const filtered = links();
    await unmount(component!);

    open("/", 1280);
    expect(links()).not.toEqual(filtered);
    press("Models");
    press("Filter by PyPSA-Eur");
    expect(links()).toEqual(filtered);
  });

  it("shows two people with the same name as separate cards", () => {
    open("/?filter=PyPSA-Eur", 1280);
    const namesakes = cards().filter((card) =>
      /Thomas\s+Gilon/.test(card.querySelector(".contributor-name")?.textContent ?? "")
    );
    expect(namesakes).toHaveLength(2);
    expect(namesakes[0].href).not.toBe(namesakes[1].href);
  });

  it("shows the second page after one press of Next page", () => {
    open("/", 1280);
    const first = links();
    press("Next page");
    expect(links()).toHaveLength(32);
    expect(links().filter((link) => first.includes(link))).toEqual([]);
  });

  it.each([
    { mode: "normal", width: 375, perPage: 12 },
    { mode: "normal", width: 800, perPage: 24 },
    { mode: "normal", width: 1280, perPage: 32 },
    { mode: "embed", width: 375, perPage: 12 },
    { mode: "embed", width: 800, perPage: 32 },
    { mode: "embed", width: 1280, perPage: 40 },
  ])(
    "pages through every contributor once in $mode mode at $width px",
    ({ mode, width, perPage }) => {
      open("/", width, { embedMode: mode === "embed" });
      expect(cards()).toHaveLength(perPage);

      const shown = links();
      for (let page = 1; page < Math.ceil(contributors.length / perPage); page++) {
        press("Next page");
        shown.push(...links());
      }
      expect(shown.sort()).toEqual(contributors.map((c) => c.socialNetworks[0].url).sort());
    }
  );
});
