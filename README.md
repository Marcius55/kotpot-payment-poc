# Kotpot payment POC

This proof of concept tests Kotpot’s payment flow using Stripe test mode. No real money is used.

## What it proves

- A guest can pay before a cooking session with Stripe Checkout.
- A signed webhook confirms the payment.
- A host can complete Stripe Connect onboarding.
- Kotpot can refund the guest before release.
- Kotpot can transfer the payment to the host after the session.
- Repeated requests do not create duplicate refunds or transfers.

This POC uses Vue, Node/Express, SQLite and Stripe. It contains one mock session, guest and host. The `+24 h` button simulates a future scheduled job.

## Requirements

- Git
- Node.js 24
- npm
- Stripe CLI
- A Stripe test account with Connect enabled
- Access to this private GitHub repository

## Run locally

### 1. Download and install

```powershell
git clone https://github.com/Marcius55/kotpot-payment-poc.git
cd kotpot-payment-poc
npm install
Copy-Item apps/api/.env.example apps/api/.env
```

2. Configure Stripe
1. Sign in to your own Stripe account.
2. Switch to test or sandbox mode.
3. Enable Stripe Connect.
4. Find your test secret key. It begins with sk_test_.
5. Add it to apps/api/.env:
STRIPE_SECRET_KEY=sk_test_your_own_key
Never commit or share the .env file.
3. Start the project
In terminal 1:
npm run dev
Keep this terminal running.
4. Start Stripe webhooks
In terminal 2:

stripe login --interactive

stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed --forward-to localhost:3000/api/stripe/webhook
Stripe will display a webhook secret beginning with whsec_. Add it to apps/api/.env:
STRIPE_WEBHOOK_SECRET=whsec_your_own_secret
Restart terminal 1 after adding the webhook secret. Keep both terminals running.

Open http://localhost:5173.
Test the POC
1. Click Pay in Stripe test mode.
2. Use Stripe’s test card:
Card number: 4242 4242 4242 4242
Expiry date: Any future date
CVC: Any three digits
3. Return to Kotpot and refresh the payment status.
4. Complete the host’s Stripe test onboarding.
5. Test Refund guest before release.
6. Make a new test payment.
7. Test Simulate session +24 h and release.
Refund and release require separate payments because they are alternative outcomes.

