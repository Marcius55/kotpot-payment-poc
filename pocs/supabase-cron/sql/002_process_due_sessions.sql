-- Close only sessions that are currently open and whose deadline has passed.
-- Returning the number of changed rows makes idempotency easy to demonstrate.

create or replace function public.process_due_sessions()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  processed_count integer;
begin
  update public.poc_sessions
  set
    status = 'closed',
    closed_at = now()
  where status = 'open'
    and join_deadline <= now();

  get diagnostics processed_count = row_count;
  return processed_count;
end;
$$;
