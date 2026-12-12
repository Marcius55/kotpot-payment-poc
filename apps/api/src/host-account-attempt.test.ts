import assert from "node:assert/strict";
import test from "node:test";
import { hostAccountIdempotencyKey } from "./host-account-attempt.js";

test("the same normalized host email reuses its account key", () => {
  const first = hostAccountIdempotencyKey({
    hostId: "host_demo_001",
    email: "Host@Example.com ",
  });
  const retry = hostAccountIdempotencyKey({
    hostId: "host_demo_001",
    email: "host@example.com",
  });

  assert.equal(first, retry);
});

test("a different host email gets a different account key", () => {
  const first = hostAccountIdempotencyKey({
    hostId: "host_demo_001",
    email: "first@example.com",
  });
  const second = hostAccountIdempotencyKey({
    hostId: "host_demo_001",
    email: "second@example.com",
  });

  assert.notEqual(first, second);
});

