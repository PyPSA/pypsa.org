import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [sveltekit()],
  // Component tests need Svelte's browser build; the server build cannot mount.
  resolve: process.env.VITEST ? { conditions: ["browser"] } : undefined,
  test: {
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    env: { TZ: "UTC" },
  },
});
