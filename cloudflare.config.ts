import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "affinexa-academy",
    entrypoint,
    compatibilityDate: "2026-12-17",
    observability: { enabled: true },
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    env: {
      DB: bindings.d1({
        id: "REPLACE_WITH_D1_DATABASE_UUID",
        name: "affinexa-academy",
      }),
      CASHFREE_APP_ID: bindings.secret(),
      CASHFREE_SECRET_KEY: bindings.secret(),
      CASHFREE_MODE: bindings.text("sandbox"),
    },
  },
});
