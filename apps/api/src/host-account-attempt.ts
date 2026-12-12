type HostAccountAttempt = {
  hostId: string;
  email: string;
};

// Current behavior extracted so the regression test can reproduce the Stripe
// parameter-mismatch error before the fix is applied.
export const hostAccountIdempotencyKey = ({
  hostId,
  email,
}: HostAccountAttempt) => {
  const normalizedEmail = email.trim().toLowerCase();
  const emailFingerprint = createHash("sha256")
    .update(normalizedEmail)
    .digest("hex")
    .slice(0, 16);

  return `host:${hostId}:${emailFingerprint}:accounts-v2-recipient:v3`;
};

import { createHash } from "node:crypto";

