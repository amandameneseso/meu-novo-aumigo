import { defineConfig } from "vitest/config";

// Testes do backend Convex com convex-test (banco simulado em memória).
export default defineConfig({
  test: {
    environment: "edge-runtime",
    include: ["convex/**/*.test.js"],
  },
});
