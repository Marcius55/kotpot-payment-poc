-- Reset only the three POC rows so this demonstration can be repeated.

update public.poc_sessions
set
  join_deadline = now() - interval '10 minutes',
  status = 'open',
  closed_at = null
where id = '00000000-0000-0000-0000-000000000001';

update public.poc_sessions
set
  join_deadline = now() + interval '1 day',
  status = 'open',
  closed_at = null
where id = '00000000-0000-0000-0000-000000000002';

update public.poc_sessions
set
  join_deadline = now() - interval '1 day',
  status = 'closed',
  closed_at = now() - interval '30 minutes'
where id = '00000000-0000-0000-0000-000000000003';

-- Expected result: 1. Only the overdue open session is processed.
select public.process_due_sessions() as first_run_processed;

select id, title, status, closed_at
from public.poc_sessions
order by id;

-- Expected result: 0. The first run already closed the eligible session.
select public.process_due_sessions() as second_run_processed;

select id, title, status, closed_at
from public.poc_sessions
order by id;
