# Project Audit and Improvement Plan

## Implementation status

The audit plan has been implemented in the repository. The code changes and package migration are complete; production readiness still depends on campaign-owned Stripe/AWS configuration and a staging payment check.

| Area | Status | Result |
| --- | --- | --- |
| Payment safety | Implemented | Server validates donations in integer cents, creates Stripe PaymentIntents, confirms status and metadata, and uses Stripe idempotency keys. |
| Payment persistence | Implemented | Signed `payment_intent.succeeded` webhook and browser confirmation write donations idempotently. Donation and campaign counters update in one DynamoDB transaction. |
| API protection | Implemented | Exact CORS allowlist, request body limits, Helmet headers, general and payment rate limits, redacted server logs, and generic client-facing errors. |
| Data access | Implemented | Chronological GSI query, pagination cursor, and campaign summary replace repeated full-table scans for normal requests. |
| Legacy data | Migration provided | `server/migrate-table.js` adds/backfills the index and rebuilds the aggregate. It has not been run against a live table. |
| Dependencies/build | Implemented | React/Vite, Stripe Elements, Express 5, Stripe Node SDK, and AWS SDK v3 replace the obsolete integrations. pnpm lockfiles are checked in. |
| Frontend | Implemented | Loading/failure states, field validation and announcements, explicit currency formatting, accessible links/buttons, and HTML story injection removal. |
| Documentation/config | Implemented | English and Portuguese READMEs, environment templates, webhook instructions, and migration instructions are present. |

## Findings resolved

1. **Client-controlled charges:** the client sends an integer donation amount; the server validates the configured minimum/maximum and creates the intent for that exact amount.
2. **Legacy Stripe charge flow:** replaced token/customer/charge APIs with PaymentIntents and Stripe.js Elements, including bank authentication support.
3. **Payment/record race:** payment intent metadata carries the donor details; signed webhook and browser confirmation use a conditional transaction, so duplicate delivery does not double-count.
4. **Input and endpoint exposure:** donor fields, amount, CORS origins, body size, and request rates are bounded. Public results omit email and show anonymous names when requested.
5. **Secret/config handling:** Stripe secret keys are read from server-only environment variables. Frontend settings use Vite environment variables and never contain secret keys.
6. **Legacy packages and runtime:** Vite replaces Create React App; Stripe's maintained React Elements wrapper replaces `react-stripe-elements`; AWS SDK v3 replaces end-of-support v2.
7. **Poor error and accessibility states:** fetch and payment failures have visible messages; inputs expose validation states; primary navigation uses links instead of buttons nested in links.
8. **Unsafe campaign HTML:** campaign story is rendered as text; untrusted HTML injection was removed.
9. **Expensive donation listing:** new tables use a campaign/time GSI and atomic aggregate counters; existing tables have a migration script and the UI can load additional pages.

## Required campaign setup before live donations

These steps require account access and cannot be completed in the source repository:

1. Create the Stripe test and live keys and set them only in `server/.env`; put the publishable test/live key in the root `.env` as appropriate.
2. Create or migrate the DynamoDB table. For an existing table, stop API writes, back up the table, run `pnpm --dir server migrate-table`, wait for the backfill, and restart the API.
3. Create a Stripe webhook for `payment_intent.succeeded`, set `STRIPE_WEBHOOK_SECRET`, and configure the server URL, HTTPS, `ALLOWED_ORIGINS`, AWS region, and least-privilege IAM role.
4. Run an end-to-end test donation in Stripe test mode. Confirm success, authentication-required payments, declines, webhook retries, duplicate webhook delivery, cancellation, and the displayed public/anonymous donation results.
5. Before live mode, verify business, charitable solicitation, receipt, privacy, and tax requirements for the campaign's jurisdiction. Verify webhook delivery monitoring and reconciliation procedures.

## Technical limitations to address if the product grows

- The current schema supports one campaign (`campaign_id: default`). Multi-campaign administration requires explicit campaign identity, authorization, and an admin workflow.
- The campaign summary is maintained in a DynamoDB transaction with every donation. The migration script must finish before the updated API is used with an existing table.
- The repository has no automated unit/integration test suite or CI workflow yet. The Vite production build and Node server syntax were checked locally; run staging payment and DynamoDB migration checks before deployment.
- The service does not yet implement refunds, disputes, donor deletion/export, or configurable retention. Operators need procedures for these cases.

## Verification performed

- `pnpm install` completed for the frontend and server dependencies and generated lockfiles.
- `pnpm build` completed successfully after the Vite and router migrations.
- Production dependency audits reported no known vulnerabilities for the frontend or server dependency trees.
- Node syntax checks passed for the API entrypoint, app, configuration, donation helper, table creation script, and migration script.
- The API health route returned HTTP 200 from an in-process server using mock Stripe/AWS services. No external payment or database request was made.
- No live AWS table, Stripe account, or webhook secret was available; the migration and payment flow have not been exercised against external services.
