import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["src/**/*.test.ts", "src/**/*.test.tsx", "scripts/**/*.test.mjs"],
    exclude: ["src/**/*.integration.test.ts"],
    coverage: {
      provider: "v8",
      // Le module de règles est entièrement couvert (plan, section 4 ; exigence E21).
      include: ["src/domaine/**/*.ts"],
      exclude: ["src/domaine/**/*.test.ts", "src/domaine/**/*.test-utils.ts", "src/domaine/types.ts"],
      thresholds: { lines: 100 },
      reporter: ["text"],
    },
  },
});
