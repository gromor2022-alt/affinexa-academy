# AffiNexa Academy

React + Vite frontend deployed through the Cloudflare Workers Vite plugin.

## Cashfree Standard Checkout

One-time hosted Cashfree checkout:
- ₹299 for either individual course.
- ₹499 for the two-course bundle.
- The Worker chooses the amount from a fixed server-side product catalogue; the browser cannot set the price.
- The Worker verifies the order directly with Cashfree and validates webhook signatures against the raw request body.
- Course enrolment records are created only after Cashfree reports the order as PAID.
- Cashfree credentials are Worker secrets and must never be committed to Git.

## First-time Cloudflare setup

1. Create a D1 database:

   ```powershell
   npx cf d1 create --name affinexa-academy
   ```

2. Copy the database `uuid` from the command output. Replace `REPLACE_WITH_D1_DATABASE_UUID` in `cloudflare.config.ts` with that UUID. Do not use the database name in place of the UUID.

3. Apply the checkout migration to the remote database (replace the placeholder with the UUID from step 2):

   ```powershell
   npx cf d1 migrations apply <DATABASE_UUID> --dir migrations
   ```

   This applies any unapplied SQL migrations in numeric order and records them in D1's migration history.
4. Add Cashfree **Test** credentials as Worker secrets. The CLI prompts for each value:

   ```powershell
   npx cf workers secrets update CASHFREE_APP_ID --worker affinexa-academy
   npx cf workers secrets update CASHFREE_SECRET_KEY --worker affinexa-academy
   ```

5. Keep `CASHFREE_MODE` set to `sandbox` while testing. For production, configure the production credentials, change the mode to `production`, deploy, and ensure the production domain is whitelisted in Cashfree.

6. Configure the Cashfree webhook endpoint as `https://<your-academy-domain>/api/checkout/webhook` and subscribe to payment success events.

7. Deploy with `npx cf deploy`.

## Local development

Set local Worker secrets in the ignored `.dev.vars` file:

```dotenv
CASHFREE_APP_ID=your_sandbox_app_id
CASHFREE_SECRET_KEY=your_sandbox_secret_key
```

Never commit `.dev.vars`.

## Current enrolment scope

A successful payment creates durable enrolment records in D1. This repository does not yet contain student login, protected course content, or automated course-delivery email. Connecting enrolment records to a student portal or delivery workflow is a separate next step; do not promise automatic course delivery until that workflow is implemented and tested.
