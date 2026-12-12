import "dotenv/config";
import cors from "cors";
import express from "express";
import { resolve } from "node:path";
import Stripe from "stripe";
import { z } from "zod";
import { checkoutIdempotencyKey } from "./checkout-attempt.js";
import { hostAccountIdempotencyKey } from "./host-account-attempt.js";
import { PaymentStore } from "./payment-store.js";
import {
  createStripeV2RecipientAccount,
  v2TransferStatus,
} from "./stripe-v2-account.js";

const port = Number(process.env.PORT ?? 3000);
const webUrl = process.env.WEB_URL ?? "http://localhost:5173";
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
const databasePath = resolve(
  process.env.DATABASE_PATH ?? ".data/kotpot-payment-poc.db",
);

const app = express();
const paymentStore = new PaymentStore(databasePath);

const getStripe = () => {
  if (!stripeSecretKey || stripeSecretKey === "sk_test_replace_me") {
    throw new Error(
      "Missing STRIPE_SECRET_KEY. Add your Stripe test key to apps/api/.env.",
    );
  }

  return new Stripe(stripeSecretKey);
};

app.use(cors({ origin: webUrl }));

// Stripe webhook verification needs the untouched request body. This route must
// stay before express.json() when Stripe is implemented in Step 3.
app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  (request, response) => {
    const signature = request.headers["stripe-signature"];

    if (typeof signature !== "string") {
      response.status(400).json({ message: "Missing Stripe signature." });
      return;
    }

    if (
      !stripeWebhookSecret ||
      stripeWebhookSecret === "whsec_replace_me"
    ) {
      response.status(500).json({
        message: "Missing STRIPE_WEBHOOK_SECRET in apps/api/.env.",
      });
      return;
    }

    try {
      const event = getStripe().webhooks.constructEvent(
        request.body,
        signature,
        stripeWebhookSecret,
      );

      let paymentAttemptId: string | undefined;
      let checkoutSessionId: string | undefined;
      let paymentIntentId: string | undefined;
      let status: "paid" | "failed" | undefined;

      if (
        event.type === "checkout.session.completed" ||
        event.type === "checkout.session.async_payment_succeeded"
      ) {
        const checkout = event.data.object;

        if (
          checkout.metadata?.session_id === demoSession.id &&
          checkout.payment_status === "paid"
        ) {
          paymentAttemptId = checkout.metadata.payment_attempt_id;
          checkoutSessionId = checkout.id;
          paymentIntentId =
            typeof checkout.payment_intent === "string"
              ? checkout.payment_intent
              : undefined;
          status = "paid";
          console.log(`Payment confirmed by webhook ${event.id}`);
        }
      }

      if (event.type === "checkout.session.async_payment_failed") {
        const checkout = event.data.object;
        if (checkout.metadata?.session_id === demoSession.id) {
          paymentAttemptId = checkout.metadata.payment_attempt_id;
          checkoutSessionId = checkout.id;
          paymentIntentId =
            typeof checkout.payment_intent === "string"
              ? checkout.payment_intent
              : undefined;
          status = "failed";
          console.log(`Payment failed in webhook ${event.id}`);
        }
      }

      const result = paymentStore.processStripeEvent({
        eventId: event.id,
        eventType: event.type,
        paymentAttemptId,
        checkoutSessionId,
        paymentIntentId,
        status,
      });

      response.json({ received: true, duplicate: result.duplicate });
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Invalid Stripe webhook.";
      console.error(`Webhook rejected: ${message}`);
      response.status(400).json({ message: "Invalid Stripe webhook." });
    }
  },
);

app.use(express.json());

const demoSession = {
  id: "session_mechelen_001",
  title: "Kotpot pasta night",
  hostName: "Demo host",
  startsAt: "2027-01-15T18:00:00+01:00",
  estimatedPricePerGuestCents: 850,
  currency: "eur",
};

const checkoutRequestSchema = z.object({
  sessionId: z.literal(demoSession.id),
  paymentAttemptId: z.uuid(),
});

const hostOnboardingSchema = z.object({
  email: z.email(),
});

const demoHostId = "host_demo_001";

const hostReadiness = (account: Stripe.Account) => ({
  detailsSubmitted: account.details_submitted,
  payoutsEnabled: account.payouts_enabled,
  transfersStatus: account.capabilities?.transfers ?? "inactive",
  requirementsDue: account.requirements?.currently_due ?? [],
  disabledReason: account.requirements?.disabled_reason ?? null,
});

const chargeIdForPayment = async (paymentIntentId?: string) => {
  if (!paymentIntentId) {
    throw new Error("The paid record is missing its Stripe PaymentIntent ID.");
  }

  const paymentIntent = await getStripe().paymentIntents.retrieve(
    paymentIntentId,
    { expand: ["latest_charge"] },
  );

  if (typeof paymentIntent.latest_charge === "string") {
    return paymentIntent.latest_charge;
  }

  if (paymentIntent.latest_charge) {
    return paymentIntent.latest_charge.id;
  }

  throw new Error("Stripe did not return the original charge.");
};

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.get("/api/demo-session", (_request, response) => {
  response.json({
    ...demoSession,
    paymentStatus: paymentStore.getLatestStatus(demoSession.id),
  });
});

app.get("/api/hosts/demo", async (_request, response) => {
  const storedHost = paymentStore.getHost(demoHostId);

  if (!storedHost) {
    response.json({ status: "not_started" });
    return;
  }

  try {
    const account = await getStripe().accounts.retrieve(
      storedHost.stripeAccountId,
    );
    const readiness = hostReadiness(account);
    paymentStore.updateHostByStripeAccount(account.id, readiness);

    response.json({
      status:
        readiness.transfersStatus === "active" && readiness.payoutsEnabled
          ? "ready"
          : "requirements_due",
      email: storedHost.email,
      ...readiness,
    });
  } catch (caught) {
    const message =
      caught instanceof Error ? caught.message : "Unable to read host status.";
    response.status(500).json({ message });
  }
});

app.post("/api/hosts/demo/onboarding", async (request, response) => {
  const parsed = hostOnboardingSchema.safeParse(request.body);

  if (!parsed.success) {
    response.status(400).json({ message: "Enter a valid host email." });
    return;
  }

  try {
    let storedHost = paymentStore.getHost(demoHostId);

    if (!storedHost) {
      const account = await createStripeV2RecipientAccount({
        secretKey: stripeSecretKey!,
        email: parsed.data.email,
        hostId: demoHostId,
        idempotencyKey: hostAccountIdempotencyKey({
          hostId: demoHostId,
          email: parsed.data.email,
        }),
      });

      storedHost = {
        hostId: demoHostId,
        email: parsed.data.email,
        stripeAccountId: account.id,
        detailsSubmitted: false,
        payoutsEnabled: false,
        transfersStatus: v2TransferStatus(account),
      };
      paymentStore.saveHost(storedHost);
    }

    const accountLink = await getStripe().accountLinks.create({
      account: storedHost.stripeAccountId,
      refresh_url: `${webUrl}/?host_onboarding=refresh`,
      return_url: `${webUrl}/?host_onboarding=return`,
      type: "account_onboarding",
      collection_options: {
        fields: "eventually_due",
        future_requirements: "include",
      },
    });

    response.status(201).json({ url: accountLink.url });
  } catch (caught) {
    const message =
      caught instanceof Error ? caught.message : "Unable to start onboarding.";
    response.status(500).json({ message });
  }
});

app.post("/api/payments/checkout", async (request, response) => {
  const parsed = checkoutRequestSchema.safeParse(request.body);

  if (!parsed.success) {
    response.status(400).json({ message: "Unknown cooking session." });
    return;
  }

  try {
    const checkout = await getStripe().checkout.sessions.create(
      {
        mode: "payment",
        payment_method_types: ["card"],
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: demoSession.currency,
              unit_amount: demoSession.estimatedPricePerGuestCents,
              product_data: {
                name: demoSession.title,
                description: "Kotpot test payment for one guest",
              },
            },
          },
        ],
        metadata: {
          session_id: demoSession.id,
          guest_id: "guest_demo_001",
          payment_attempt_id: parsed.data.paymentAttemptId,
        },
        payment_intent_data: {
          transfer_group: demoSession.id,
          metadata: {
            session_id: demoSession.id,
            guest_id: "guest_demo_001",
            payment_attempt_id: parsed.data.paymentAttemptId,
          },
        },
        success_url: `${webUrl}/?checkout=success&checkout_session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${webUrl}/?checkout=cancelled`,
      },
      {
        idempotencyKey: checkoutIdempotencyKey({
          sessionId: demoSession.id,
          guestId: "guest_demo_001",
          attemptId: parsed.data.paymentAttemptId,
        }),
      },
    );

    if (!checkout.url) {
      throw new Error("Stripe did not return a Checkout URL.");
    }

    paymentStore.createPendingPayment({
      paymentAttemptId: parsed.data.paymentAttemptId,
      sessionId: demoSession.id,
      guestId: "guest_demo_001",
      checkoutSessionId: checkout.id,
    });
    response.status(201).json({ url: checkout.url });
  } catch (caught) {
    const message =
      caught instanceof Error ? caught.message : "Unable to create Checkout.";
    response.status(500).json({ message });
  }
});

app.post("/api/payments/refund", async (_request, response) => {
  const payment = paymentStore.getLatestPaidPayment(demoSession.id);

  if (!payment) {
    response.status(409).json({ message: "There is no paid payment to refund." });
    return;
  }

  if (payment.transferId) {
    response.status(409).json({
      message:
        "This payment was already released. Post-release refunds are manual in this POC.",
    });
    return;
  }

  if (payment.refundId) {
    response.json({ status: "refunded", duplicate: true });
    return;
  }

  try {
    const chargeId = payment.chargeId ?? (await chargeIdForPayment(payment.paymentIntentId));
    const refund = await getStripe().refunds.create(
      {
        payment_intent: payment.paymentIntentId,
        metadata: {
          session_id: demoSession.id,
          payment_attempt_id: payment.paymentAttemptId,
        },
      },
      { idempotencyKey: `refund:${payment.paymentAttemptId}:v1` },
    );

    paymentStore.markRefunded(payment.paymentAttemptId, chargeId, refund.id);
    response.json({ status: "refunded", duplicate: false });
  } catch (caught) {
    const message =
      caught instanceof Error ? caught.message : "Unable to refund payment.";
    response.status(500).json({ message });
  }
});

app.post("/api/payments/release", async (_request, response) => {
  const payment = paymentStore.getLatestPaidPayment(demoSession.id);
  const storedHost = paymentStore.getHost(demoHostId);

  if (!payment) {
    response.status(409).json({ message: "There is no paid payment to release." });
    return;
  }

  if (payment.refundId) {
    response.status(409).json({ message: "This payment was already refunded." });
    return;
  }

  if (payment.transferId) {
    response.json({ status: "released", duplicate: true });
    return;
  }

  if (!storedHost) {
    response.status(409).json({ message: "Complete host onboarding first." });
    return;
  }

  try {
    const account = await getStripe().accounts.retrieve(
      storedHost.stripeAccountId,
    );
    const readiness = hostReadiness(account);
    paymentStore.updateHostByStripeAccount(account.id, readiness);

    if (readiness.transfersStatus !== "active") {
      response.status(409).json({
        message: "The host's Stripe transfer capability is not active yet.",
      });
      return;
    }

    const chargeId = payment.chargeId ?? (await chargeIdForPayment(payment.paymentIntentId));
    const transfer = await getStripe().transfers.create(
      {
        amount: demoSession.estimatedPricePerGuestCents,
        currency: demoSession.currency,
        destination: storedHost.stripeAccountId,
        source_transaction: chargeId,
        transfer_group: demoSession.id,
        metadata: {
          session_id: demoSession.id,
          payment_attempt_id: payment.paymentAttemptId,
        },
      },
      { idempotencyKey: `release:${payment.paymentAttemptId}:v1` },
    );

    paymentStore.markReleased(payment.paymentAttemptId, chargeId, transfer.id);
    response.json({ status: "released", duplicate: false });
  } catch (caught) {
    const message =
      caught instanceof Error ? caught.message : "Unable to release payment.";
    response.status(500).json({ message });
  }
});

app.listen(port, () => {
  console.log(`Kotpot payment POC API listening on http://localhost:${port}`);
});

