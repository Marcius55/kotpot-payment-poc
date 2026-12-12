https://docs.stripe.com/api/idempotent_requests)

## What to test

The POC is complete when it can demonstrate these scenarios in the sandbox:

1. Successful card Checkout marks a mock payment `paid` through a verified webhook.
2. A failed payment does not mark it paid.
3. Bancontact Checkout can be selected and completed in test mode.
4. Cancelling before release creates exactly one refund even if the request/job is repeated.
5. Running the release job twice creates exactly one transfer.
6. The transfer points to the correct connected host and original charge.
7. A post-release refund demonstrates the refund-plus-transfer-reversal requirement, or clearly records it as an intentionally manual pilot process.
8. Replaying a webhook event produces no duplicate state change.


