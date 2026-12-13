# Supabase Cron POC

This focused POC proves that Kotpot can automatically close cooking sessions after their join deadline. It also proves that repeating the same background job is safe.

## What the SQL files do

1. `001_setup_mock_sessions.sql` creates an isolated POC table and three mock sessions.
2. `002_process_due_sessions.sql` creates the deadline-processing function.
3. `003_verify_idempotency.sql` resets the mock data and runs the function twice.
4. `004_schedule_cron.sql` schedules the function to run every minute.

## Run the first verification

Open the SQL Editor in a Supabase development project. Run the files in numerical order. Enable the Supabase Cron integration before running file `004`.

The verification should show:

| Check | Expected result |
| --- | --- |
| First function call | `1` processed session |
| Overdue open session | Changed to `closed` |
| Future open session | Still `open` |
| Already closed session | Still `closed` |
| Second function call | `0` processed sessions |

The second call returns zero because the update requires `status = 'open'`. This condition makes the job idempotent: a session that was already processed is not processed again.

## Automatic-run check

Reset the overdue session to `open` with a deadline in the past. Within about one minute, Cron should change it back to `closed`. The Cron job history should show a successful run.

## Scope

This POC uses `public.poc_sessions`, not Kotpot's future production session table. External jobs such as AI price refreshes and notification nudges can later use Cron to call a protected backend endpoint over HTTPS.
