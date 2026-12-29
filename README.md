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

## Automated course email delivery

After server-side Cashfree payment verification, the Worker records course enrolment and sends the student an email through Resend.
- Sender: `courses@academy.affinexa.net`
- Reply-to: `wecare@affinexa.net`
- `RESEND_API_KEY` is a Worker secret.
- Configure `COURSE_YOUTUBE_URL` and `COURSE_FACEBOOK_URL` with HTTPS URLs for the actual course materials before enabling live sales.
- If a required course URL is missing, the delivery row remains `WAITING_FOR_LINKS`; payment remains confirmed and the email is not sent with a broken link.
- Delivery attempts are recorded in D1. A deterministic Resend idempotency key and an atomic D1 claim protect against duplicate sends. Failed or stale attempts can be retried on a subsequent verified order-status check or payment webhook.
- Email failure never reverses or blocks a verified payment.

Apply the additional migration `0002_course_email_delivery.sql` after the existing checkout migration.

## First-time Cloudflare setup

1. Create a D1 database:

   ```powershell
   npx cf d1 create --name affinexa-academy
   ```

2. Copy the database `uuid` from the command output. Replace the explicit UUID in `cloudflare.config.ts` with that UUID if setting up a new environment. Do not use the database name in place of the UUID.

3. Apply the SQL migrations to the remote database:

   ```powershell
   npx cf d1 migrations apply <DATABASE_UUID> --dir migrations
   ```

   This applies unapplied migrations in numeric order and records them in D1's migration history.

4. Add Cashfree credentials as Worker secrets. Keep `CASHFREE_MODE` set to `sandbox` while testing.

5. Add the Resend API key as a Worker secret:

   ```powershell
   npx wrangler secret put RESEND_API_KEY --name affinexa-academy
   ```

   Enter the key at the hidden prompt. Never put the key in source control or a command-line argument.

6. Set the course URLs in the Cloudflare Worker configuration/environment:
   - `COURSE_YOUTUBE_URL`: HTTPS destination for the Faceless YouTube Channel course.
   - `COURSE_FACEBOOK_URL`: HTTPS destination for the Facebook Organic Growth course.

7. Configure the Cashfree webhook endpoint as `https://<your-academy-domain>/api/checkout/webhook` and subscribe to payment success events.

8. Deploy with the Cloudflare Workers deploy command configured for this project.

## Email domain and mailbox

The Resend sending domain is `academy.affinexa.net`. Publish the exact SPF/DKIM records supplied by Resend in Cloudflare DNS and wait until Resend reports the domain verified. Add the Resend return-path/DMARC records as directed by its dashboard. Do not guess or substitute DNS record values.

Resend is the transactional sending service; it does not itself provide an inbox for receiving replies. The `courses@academy.affinexa.net` sender uses `wecare@affinexa.net` as reply-to. Set up the actual mailbox/alias with an email hosting provider and configure its MX records separately. Preserve existing MX records for `affinexa.net`.

## Local development

Set local Worker secrets in the ignored `.dev.vars` file:

```dotenv
CASHFREE_APP_ID=your_sandbox_app_id
CASHFREE_SECRET_KEY=your_sandbox_secret_key
RESEND_API_KEY=your_resend_api_key
```

Never commit `.dev.vars`.

## Current fulfilment scope

This is email-based course delivery; there is no student login portal. Do not enable production sales until both course destinations are populated and a successful end-to-end test confirms payment, D1 enrolment, and email delivery.
