import assert from "node:assert/strict";
import test from "node:test";
import { buildRecipientAccountPayload } from "./stripe-v2-account.js";

test("v2 host account requests recipient transfers with an Express dashboard", () => {
  const payload = buildRecipientAccountPayload(
    " Host@Example.com ",
    "host_demo_001",
  );

  assert.equal(payload.contact_email, "host@example.com");
  assert.equal(payload.dashboard, "express");
  assert.equal(payload.identity.country, "be");
  assert.equal(payload.identity.entity_type, "individual");
  assert.equal(
    payload.configuration.recipient.capabilities.stripe_balance.stripe_transfers
      .requested,
    true,
  );
  assert.deepEqual(payload.defaults.responsibilities, {
    fees_collector: "application",
    losses_collector: "application",
  });
});

