import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { PaymentStore } from "./payment-store.js";

test("payment status and processed events survive a restart", () => {
  const directory = mkdtempSync(join(tmpdir(), "kotpot-payment-store-"));
  const filename = join(directory, "payments.db");

  try {
    const first = new PaymentStore(filename);
    first.createPendingPayment({
      paymentAttemptId: "attempt_one",
      sessionId: "session_one",
      guestId: "guest_one",
      checkoutSessionId: "cs_test_one",
    });

    const processed = first.processStripeEvent({
      eventId: "evt_one",
      eventType: "checkout.session.completed",
      paymentAttemptId: "attempt_one",
      checkoutSessionId: "cs_test_one",
      paymentIntentId: "pi_test_one",
      status: "paid",
    });

    assert.equal(processed.duplicate, false);
    assert.equal(first.getLatestStatus("session_one"), "paid");
    first.close();

    const restarted = new PaymentStore(filename);
    assert.equal(restarted.getLatestStatus("session_one"), "paid");

    const replayed = restarted.processStripeEvent({
      eventId: "evt_one",
      eventType: "checkout.session.completed",
      paymentAttemptId: "attempt_one",
      status: "paid",
    });

    assert.equal(replayed.duplicate, true);
    restarted.close();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("connected host readiness survives a restart", () => {
  const directory = mkdtempSync(join(tmpdir(), "kotpot-host-store-"));
  const filename = join(directory, "hosts.db");

  try {
    const first = new PaymentStore(filename);
    first.saveHost({
      hostId: "host_demo_001",
      email: "host@example.com",
      stripeAccountId: "acct_test_one",
      detailsSubmitted: false,
      payoutsEnabled: false,
      transfersStatus: "pending",
    });
    first.close();

    const restarted = new PaymentStore(filename);
    assert.deepEqual(restarted.getHost("host_demo_001"), {
      hostId: "host_demo_001",
      email: "host@example.com",
      stripeAccountId: "acct_test_one",
      detailsSubmitted: false,
      payoutsEnabled: false,
      transfersStatus: "pending",
    });
    restarted.close();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("refund and release results are stored idempotently", () => {
  const store = new PaymentStore(":memory:");

  store.createPendingPayment({
    paymentAttemptId: "refund_attempt",
    sessionId: "refund_session",
    guestId: "guest_one",
    checkoutSessionId: "cs_refund",
  });
  store.processStripeEvent({
    eventId: "evt_refund_paid",
    eventType: "checkout.session.completed",
    paymentAttemptId: "refund_attempt",
    paymentIntentId: "pi_refund",
    status: "paid",
  });
  store.markRefunded("refund_attempt", "ch_refund", "re_test_one");
  assert.equal(store.getLatestStatus("refund_session"), "refunded");

  store.createPendingPayment({
    paymentAttemptId: "release_attempt",
    sessionId: "release_session",
    guestId: "guest_two",
    checkoutSessionId: "cs_release",
  });
  store.processStripeEvent({
    eventId: "evt_release_paid",
    eventType: "checkout.session.completed",
    paymentAttemptId: "release_attempt",
    paymentIntentId: "pi_release",
    status: "paid",
  });
  store.markReleased("release_attempt", "ch_release", "tr_test_one");
  assert.equal(store.getLatestStatus("release_session"), "released");

  store.close();
});

