import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Los evals pueden usar la API paga: no son parte de `npm test`, se corren a pedido. */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("../", import.meta.url)),
      "server-only": fileURLToPath(new URL("../tests/server-only.ts", import.meta.url)),
    },
  },
  test: { environment: "node", include: ["evals/**/*.eval.ts"], testTimeout: 30 * 60_000, disableConsoleIntercept: true },
});
