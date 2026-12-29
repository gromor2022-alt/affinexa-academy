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
        id: "6843fa78-7548-4e19-9c39-2299c2876b26",
        name: "affinexa-academy",
      }),
      CASHFREE_APP_ID: bindings.secret(),
      CASHFREE_SECRET_KEY: bindings.secret(),
      CASHFREE_MODE: bindings.text("production"),
      RESEND_API_KEY: bindings.secret(),
      COURSE_YOUTUBE_URL: bindings.text(
        "https://academy.affinexa.net/courses/faceless-youtube-mastery.pdf"
      ),
      COURSE_FACEBOOK_URL: bindings.text(
        "https://academy.affinexa.net/courses/facebook-growth-monetisation.pdf"
      ),
    },
  },
});
