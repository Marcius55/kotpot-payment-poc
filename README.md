# Kotpot payment POC

This proof of concept tests Kotpot's most difficult payment flow using Stripe
test mode. No real money is used.

## What it proves

- A guest can pay before a cooking session with Stripe Checkout.
- A signed webhook safely confirms the payment.
- A host can complete Stripe Connect onboarding.
- Kotpot can refund the guest before release.
- After the session, Kotpot can transfer the payment to the host.
- Repeated requests do not create duplicate refunds or transfers.


This POC uses Vue, Node/Express, SQLite and Stripe. It has one mock session,
guest and host. The `+24 h` release button simulates a future scheduled job.



## Run locally on another computer

Requirements: Node.js 24, npm, Stripe CLI, and a Stripe test account with
Connect enabled.

1. Create or sign in to a Stripe account.
2. Switch to test mode/sandbox mode.
3. Enable Stripe Connect in the Stripe Dashboard.
4. Copy apps/api/.env.example to apps/api/.env:
Copy-Item apps/api/.env.example apps/api/.env
5. Find your Stripe test secret key. It begins with sk_test_.
6. Add it to apps/api/.env:
STRIPE_SECRET_KEY=sk_test_your_own_key
7. Install the Stripe CLI and log in:
stripe login --interactive
8. Start webhook forwarding:
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed --forward-to localhost:3000/api/stripe/webhook
9. Stripe will display a webhook secret beginning with whsec_. Add it to apps/api/.env:
STRIPE_WEBHOOK_SECRET=whsec_your_own_secret
10. Start or restart the project:
npm run dev

### 1. Download and install

```powershell
git clone https://github.com/Marcius55/kotpot-payment-poc.git
cd kotpot-payment-poc
npm install
Copy-Item apps/api/.env.example apps/api/.env
```

Add your own Stripe test secret key to `apps/api/.env`. Never commit this file.

### 2. Start the project

Terminal 1:

```powershell
npm run dev
```

Terminal 2:

```powershell
stripe login --interactive
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed --forward-to localhost:3000/api/stripe/webhook
```

Copy the `whsec_...` value printed by Stripe into
`STRIPE_WEBHOOK_SECRET` in `apps/api/.env`. Restart terminal 1, but keep both
terminals running.

Open `http://localhost:5173`.

## Test the POC

1. Make a Stripe test payment and refresh the payment status.
2. Complete the host's Stripe onboarding and refresh the host status.
3. Test **Refund guest before release**.
4. Make a new payment.
5. Test **Simulate session +24 h and release**.

Refund and release must use separate test payments because they are alternative
outcomes.

## Check the code

```powershell
npm test --workspace @kotpot/api
npm run typecheck
npm run build
```

More detail:

- [Code walkthrough](docs/code-walkthrough.md)
- [POC learnings](docs/poc-learnings.md)
- [Stripe research](docs/stripe-payment-poc-research.md)
