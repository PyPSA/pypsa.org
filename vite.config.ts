import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vitest/config";

const env = { TZ: "UTC" };

export default defineConfig({
  plugins: [sveltekit()],
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
          exclude: ["tests/components/**"],
          env,
        },
      },
      {
        extends: true,
        // Mount Svelte's client build; the node tests resolve modules as usual.
        resolve: { conditions: ["browser"] },
        test: {
          name: "components",
          include: ["tests/components/**/*.test.ts"],
          environment: "jsdom",
          env,
        },
      },
    ],
  },
});
