# AffiNexa Academy

React + Vite frontend deployed through the Cloudflare Workers Vite plugin.

## Cashfree Standard Checkout

The site uses Cashfree hosted Standard Checkout for one-time payments:
- ₹299 for either individual course.
- ₹499 for the two-course bundle.
- The Worker chooses the amount from a fixed server-side product catalogue.
- The Worker creates orders, verifies order status directly with Cashfree, validates webhook signatures against the raw request body, and records course enrolments only after Cashfree reports the order as PAID.
- Cashfree credentials are Worker secrets and must never be included in frontend code or committed to Git.

## First-time Cloudflare setup

1. Deploy the Worker configuration using the connected Cloudflare account. The D1 binding named `affinexa-academy` is configured for Cloudflare provisioning.
2. Apply the migration:

   ```powershell
   npx cf d1 migrations apply affinexa-academy --remote
   ```

3. Add Cashfree **Test** credentials as Worker secrets (the CLI prompts for each value):

   ```powershell
   npx cf secret put CASHFREE_APP_ID
   npx cf secret put CASHFREE_SECRET_KEY
   ```

4. Keep `CASHFREE_MODE` set to `sandbox` in `cloudflare.config.ts` while testing. For production, configure production credentials, change the mode to `production`, deploy, and confirm that the production website domain is whitelisted in Cashfree.
5. Configure the Cashfree webhook endpoint as `https://<your-academy-domain>/api/checkout/webhook` and subscribe to payment success events.

## Local development

Set local Worker secrets in the ignored `.dev.vars` file:

```dotenv
CASHFREE_APP_ID=your_sandbox_app_id
CASHFREE_SECRET_KEY=your_sandbox_secret_key
```

Never commit `.dev.vars`.

## Current enrolment scope

A successful payment creates durable enrolment records in D1. This repository does not yet contain student login, protected course content, or automated course-delivery email. Connecting enrolment records to a student portal or delivery workflow is a separate next step; do not promise automatic course delivery until that workflow is implemented and tested.
