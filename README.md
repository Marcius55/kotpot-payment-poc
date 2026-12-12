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
