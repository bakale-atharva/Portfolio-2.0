import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: [
      "lib/**/*.test.ts",
      "convex/**/*.test.ts",
      "components/**/*.test.tsx",
      "agent/**/*.test.ts",
      "app/**/*.test.ts",
      "content/**/*.test.ts",
    ],
    server: { deps: { inline: ["convex-test"] } },
  },
});
