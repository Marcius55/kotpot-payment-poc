# Kotpot payment POC learnings

## What worked well

- The guest could pay through Stripe Checkout.
- Stripe's webhook correctly confirmed the payment.
- The host could complete Stripe onboarding.
- Refunding the guest worked.
- Transferring the payment to the host worked.
- Repeating a refund or transfer did not create a duplicate.

## What was the hardest part

- Setting up the Stripe CLI and webhooks.
- Setting up Stripe Connect for the host.
- Preventing duplicate payments, refunds and transfers.
- These parts need more practice before building the real application.

## What will be harder in the real application

- Automatically releasing payments 24 hours after each session.
- Managing payments for many guests and hosts.
- Handling complaints and refunds after the host has received the money.
- Moving the local SQLite database to Supabase.
- Completing Stripe's production and identity requirements.

## What is not suitable for the application

- Using the success page as proof of payment. A signed webhook is required.
- Letting card details pass through Kotpot.

## Conclusion

The POC showed that Stripe Checkout and Stripe Connect can support Kotpot's
payment idea. For the real application, we will keep Vue and Node/Express,
replace SQLite with Supabase Postgres, and replace the manual release button
with an automatic scheduled job.
