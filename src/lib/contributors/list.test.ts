import { describe, expect, it } from "vitest";
import { contributorsData } from "$lib/data/contributors";
import { avatarSrc } from "$lib/images";
import { markdownFor } from "$lib/site/markdown";
import { contributors } from "./list";

const APP_AVATAR = /^https:\/\/avatars\.githubusercontent\.com\/in\/\d+(\?|$)/;

describe("contributors", () => {
  it("has a unique avatar URL for every entry", () => {
    const seen = new Set<string>();
    const repeated = contributors
      .map((c) => c.imageUrl)
      .filter((url) => seen.size === seen.add(url).size);
    expect(repeated).toEqual([]);
  });

  it("has only avatar URLs the avatar helper accepts", () => {
    for (const { imageUrl } of contributors) expect(() => avatarSrc(imageUrl)).not.toThrow();
  });

  it("lists no GitHub App account", () => {
    expect(contributors.filter((c) => APP_AVATAR.test(c.imageUrl))).toEqual([]);
    expect(contributors.map((c) => c.firstName)).not.toContain("github-advanced-security");
  });

  it("leaves out nothing but GitHub App accounts", () => {
    const listed = new Set<unknown>(contributors);
    const dropped = contributorsData.filter((c) => !listed.has(c));
    expect(dropped.filter((c) => !APP_AVATAR.test(c.imageUrl))).toEqual([]);
  });

  it("is the list the Markdown homepage counts", () => {
    const count = /(\d+) contributors are listed/.exec(markdownFor("/"))?.[1];
    expect(Number(count)).toBe(contributors.length);
  });
});
