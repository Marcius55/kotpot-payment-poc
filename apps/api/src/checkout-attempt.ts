type CheckoutAttempt = {
  sessionId: string;
  guestId: string;
  attemptId: string;
};

// Current behavior extracted for a regression test. The test demonstrates why
// every new click incorrectly reopens the already-completed Checkout Session.
export const checkoutIdempotencyKey = ({
  sessionId,
  guestId,
  attemptId,
}: CheckoutAttempt) => `checkout:${sessionId}:${guestId}:${attemptId}:v1`;

