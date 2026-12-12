# Kotpot payment POC: code walkthrough

The POC contains two applications:

```text
apps/web = Vue frontend
apps/api = Express backend
```

## Frontend

`apps/web/src/App.vue` displays one mock cooking session and calls the backend.

- `loadSession()` loads the payment status.
- `startCheckout()` creates a payment attempt and opens Stripe Checkout.
- `startHostOnboarding()` opens Stripe's host onboarding.
- `loadHostStatus()` checks whether the host can receive transfers.
- `runPaymentAction()` requests either a refund or release.

Stripe secret keys and card details never enter the Vue application.

## Backend

`apps/api/src/server.ts` contains the Express routes and Stripe operations.

- `POST /api/payments/checkout` creates a Stripe Checkout Session.
- `POST /api/stripe/webhook` verifies Stripe's signature and marks the payment
  as paid.
- `POST /api/hosts/demo/onboarding` creates the connected host account and
  returns a Stripe onboarding link.
- `GET /api/hosts/demo` checks whether the host is ready.
- `POST /api/payments/refund` refunds the guest before release.
- `POST /api/payments/release` transfers the payment to the verified host.

The webhook route uses the unchanged request body because Stripe needs it to
verify the signature. The browser success page is not accepted as proof of
payment.

## Local database

`apps/api/src/payment-store.ts` uses SQLite and creates three tables:

- `payments` stores payment, refund and transfer IDs.
- `processed_stripe_events` prevents duplicate webhook processing.
- `hosts` stores the Stripe account ID and readiness status.

The database survives an Express restart. In the real application, these tables
will move to Supabase Postgres.

## Duplicate protection

Stripe idempotency keys and database checks work together. Retrying the same
operation does not create another Checkout, host account, refund or transfer.

## What is simplified

- There is only one mock session, guest and host.
- The price is fixed at EUR 8.50.
- The `session +24 h` release is a manual button instead of a cron job.
- There is no authentication or report review.
- Post-release refunds are manual for the pilot.

The POC proves that Kotpot can safely charge a guest before the session and then
choose one result: refund the guest or transfer the money to the host.
