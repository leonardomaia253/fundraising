# Fundraiser

**English** | [Português](README.pt-BR.md)

Fundraiser is an open-source donation campaign website built with React, Express, Stripe, and Amazon DynamoDB. It provides a campaign story, public donation totals, donor messages, social sharing, and card donations.

> **Project status:** Payment processing now uses server-validated Stripe PaymentIntents with idempotent DynamoDB persistence and a signed webhook. Before accepting real donations, configure production credentials and webhook delivery, review local laws and tax obligations, and complete the deployment checklist in [IMPROVEMENT_PLAN.md](IMPROVEMENT_PLAN.md).

## Features

- Campaign story and configurable campaign details
- Donation total and donor list, with anonymous display support
- Stripe PaymentIntents and card authentication
- Signed Stripe webhook for payment persistence
- Social sharing links
- DynamoDB-backed donation records

## Technology

- React 19 and Vite
- Express 5
- Stripe PaymentIntents with Stripe.js Elements
- Amazon DynamoDB through AWS SDK for JavaScript v3

## Requirements

- Node.js 20.19.0 or newer and pnpm 11.25.0
- AWS credentials with access to the configured DynamoDB table and region
- Stripe API test keys for development; keep secret keys on the server

## Local setup

1. Clone the repository, copy the environment templates, and install dependencies:

   ```powershell
   git clone https://github.com/lemworld/fundraiser.git
   cd fundraiser
   Copy-Item .env.example .env
   Copy-Item server/.env.example server/.env
   pnpm install
   pnpm --dir server install
   ```

2. Set `VITE_STRIPE_PUBLISHABLE_KEY` in the root `.env`. Set `STRIPE_SECRET_KEY_TEST` and `STRIPE_WEBHOOK_SECRET` in `server/.env`. Never place secret keys in a `VITE_` variable or client file. Customize the campaign content in `src/constants.js`.

3. Configure AWS credentials through the standard AWS credential chain. Set `AWS_REGION` and `DONATIONS_TABLE` in `server/.env` if you do not want the defaults (`us-east-1` and `Donations`).

4. Create the DynamoDB table if it does not already exist. New tables include the donation index and summary record model, and the script waits until both are active:

   ```powershell
   pnpm --dir server create-table
   ```

   For an existing table, stop the API, run `pnpm --dir server migrate-table`, wait for the backfill to finish, and then restart the API. This adds the chronological index and rebuilds campaign totals. Review DynamoDB capacity and back up existing data before migration. The migration uses `created` timestamps from existing donation records.

5. Configure a Stripe webhook endpoint at `/api/stripe/webhook` for `payment_intent.succeeded`. Put its signing secret in `server/.env` as `STRIPE_WEBHOOK_SECRET`.

6. Start the client and API together:

   ```powershell
   pnpm start
   ```

The client runs on port `3000` and proxies `/api` to the API on port `3001`. For deployments behind a reverse proxy, set `TRUST_PROXY_HOPS` to the number of trusted proxy hops. Set `ALLOWED_ORIGINS` to the exact public frontend origins.

## Payment and privacy notes

- Donation amounts are sent as integer cents and validated by the server. The browser does not set the charge amount.
- The full amount entered is charged. Stripe processing fees are deducted from the donation; exact fees depend on account, payment method, and region.
- Names, email addresses, and optional messages are stored with donation records. The public endpoint excludes email and hides names when anonymous display is selected.
- Webhook confirmation is required for reliable payment persistence. Failed webhook delivery must be monitored and retried by Stripe.

## Project improvement plan

See [IMPROVEMENT_PLAN.md](IMPROVEMENT_PLAN.md) for audit findings, completed code changes, and remaining infrastructure work.

## Contributing

Contributions are welcome. Open an issue for substantial changes and include focused verification for changed behavior.

## License

This project is licensed under the MIT License. See [LICENSE.md](LICENSE.md).
