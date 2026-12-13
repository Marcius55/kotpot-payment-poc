-- Supabase Cron POC: isolated table and predictable test data.
-- This uses `poc_sessions` so it cannot be confused with a future production table.

create table if not exists public.poc_sessions (
  id uuid primary key,
  title text not null,
  join_deadline timestamptz not null,
  status text not null check (status in ('open', 'closed')),
  closed_at timestamptz
);

insert into public.poc_sessions (id, title, join_deadline, status, closed_at)
values
  (
    '00000000-0000-0000-0000-000000000001',
    'Overdue open session',
    now() - interval '10 minutes',
    'open',
    null
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'Future open session',
    now() + interval '1 day',
    'open',
    null
  ),
  (
    '00000000-0000-0000-0000-000000000003',
    'Already closed session',
    now() - interval '1 day',
    'closed',
    now() - interval '30 minutes'
  )
on conflict (id) do nothing;

select id, title, join_deadline, status, closed_at
from public.poc_sessions
order by id;
