-- Run the deadline processor automatically every minute.
-- Reusing the same job name updates the existing job instead of duplicating it.

select cron.schedule(
  'kotpot-process-due-sessions',
  '* * * * *',
  'select public.process_due_sessions()'
);

select jobid, jobname, schedule, active, command
from cron.job
where jobname = 'kotpot-process-due-sessions';
