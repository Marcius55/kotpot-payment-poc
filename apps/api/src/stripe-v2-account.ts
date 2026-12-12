const STRIPE_V2_VERSION = "2026-11-18.endive";

type CreateRecipientAccountInput = {
  secretKey: string;
  email: string;
  hostId: string;
  idempotencyKey: string;
};

export type StripeV2Account = {
  id: string;
  contact_email?: string;
  configuration?: {
    recipient?: {
      capabilities?: {
        stripe_balance?: {
          stripe_transfers?: {
            status?: string;
          };
        };
      };
    };
  };
};

export const buildRecipientAccountPayload = (email: string, hostId: string) => ({
  contact_email: email.trim().toLowerCase(),
  display_name: "Kotpot Demo Host",
  dashboard: "express",
  identity: {
    country: "be",
    entity_type: "individual",
  },
  configuration: {
    recipient: {
      capabilities: {
        stripe_balance: {
          stripe_transfers: { requested: true },
        },
      },
    },
  },
  defaults: {
    currency: "eur",
    responsibilities: {
      fees_collector: "application",
      losses_collector: "application",
    },
  },
  metadata: { kotpot_host_id: hostId },
  include: ["configuration.recipient", "identity", "requirements"],
});

export const createStripeV2RecipientAccount = async ({
  secretKey,
  email,
  hostId,
  idempotencyKey,
}: CreateRecipientAccountInput): Promise<StripeV2Account> => {
  const response = await fetch("https://api.stripe.com/v2/core/accounts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
      "Stripe-Version": STRIPE_V2_VERSION,
    },
    body: JSON.stringify(buildRecipientAccountPayload(email, hostId)),
  });

  const result = (await response.json()) as
    | StripeV2Account
    | { error?: { message?: string; code?: string } };

  if (!response.ok || !("id" in result)) {
    const message =
      "error" in result
        ? result.error?.message ?? result.error?.code
        : undefined;
    throw new Error(message ?? "Stripe could not create the v2 host account.");
  }

  return result;
};

export const v2TransferStatus = (account: StripeV2Account) =>
  account.configuration?.recipient?.capabilities?.stripe_balance
    ?.stripe_transfers?.status ?? "pending";

