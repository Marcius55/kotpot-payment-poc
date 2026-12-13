# Supabase Cron POC research

## What Supabase Cron can do

Supabase Cron runs on Postgres using the `pg_cron` extension. A job can execute a SQL snippet, call a database function, or make an HTTP request such as invoking an Edge Function. Job definitions are stored in `cron.job`, and run history is available in `cron.job_run_details`.

Supabase recommends keeping jobs short: no more than eight jobs running concurrently and no job running longer than ten minutes.

Sources:

- [Supabase Cron overview](https://supabase.com/docs/guides/cron)
- [Supabase Cron quickstart](https://supabase.com/docs/guides/cron/quickstart)

## Recommended Kotpot POC

Prove one small deadline job instead of building every background task:

1. Add three mock cooking sessions: one past its join deadline, one still open, and one already closed.
2. Create a Postgres function called `process_due_sessions()`.
3. The function closes only rows where `status = 'open'` and `join_deadline <= now()`.
4. Schedule that function every minute with Supabase Cron.
5. Check that the overdue session closes, the future session stays open, and the already-closed session is unchanged.
6. Run the function twice and verify that the same session is not processed twice.

The idempotency rule is the important learning: every update must include the current expected status in its condition. A unique key can protect any separately recorded job effect. Supabase supports primary/unique keys and conflict-aware upserts for this kind of duplicate protection.

Sources:

- [Supabase tables and primary keys](https://supabase.com/docs/guides/database/tables)
- [Supabase JavaScript upsert](https://supabase.com/docs/reference/javascript/upsert)

## When Kotpot needs Node or Stripe

Closing a session can run entirely as a database function. A task that calls Stripe or sends a push should call the existing backend or a Supabase Edge Function over HTTPS; it should not place a Stripe secret directly in frontend code or a visible SQL command.

Supabase documents scheduled HTTP calls through `pg_net`. For scheduled Edge Function calls, Supabase recommends storing the URL and secret in Vault. Vault stores secrets encrypted on disk, but access to the decrypted view must still be restricted.

Sources:

- [Scheduling Edge Functions](https://supabase.com/docs/guides/functions/schedule-functions)
- [Supabase Vault](https://supabase.com/docs/guides/database/vault)
- [pg_net asynchronous HTTP](https://supabase.com/docs/guides/database/extensions/pg_net)

## What this POC proves

- Supabase Cron runs automatically without someone pressing a button.
- A database function can find and process records whose deadline has passed.
- Repeating the job does not repeat the same effect.
- Job history can be inspected when a run succeeds or fails.

It does not need to implement payouts, refunds, reminders, nudges, and price refreshes at the same time. Those can reuse the same pattern after the deadline POC works.
