import assert from "node:assert/strict";
import test from "node:test";
import { checkoutIdempotencyKey } from "./checkout-attempt.js";

const base = {
  sessionId: "session_mechelen_001",
  guestId: "guest_demo_001",
};

test("a retry of the same payment attempt reuses its idempotency key", () => {
  const first = checkoutIdempotencyKey({ ...base, attemptId: "attempt_one" });
  const retry = checkoutIdempotencyKey({ ...base, attemptId: "attempt_one" });

  assert.equal(first, retry);
});

test("a new payment attempt gets a new idempotency key", () => {
  const first = checkoutIdempotencyKey({ ...base, attemptId: "attempt_one" });
  const second = checkoutIdempotencyKey({ ...base, attemptId: "attempt_two" });

  assert.notEqual(first, second);
});

