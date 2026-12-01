-- =====================================================================
--  011: Start the "Collect offers" workflows on time, every hour. Safe to re-run.
--
--  GitHub runs scheduled workflows only when it has spare capacity, so the
--  hourly cron in .github/workflows often ran 5–14 hours apart. Here Supabase
--  (pg_cron, which runs on time) asks GitHub to start the workflows instead,
--  through the same API as the "Run workflow" button. Those runs start at once.
--
--  Needs one Vault secret named github_actions_token: a fine-grained GitHub
--  token for this repo only, with "Actions: Read and write". Add it in the
--  dashboard (Integrations → Vault), never in this file. Without it the jobs
--  only log a warning, and GitHub's own schedule still runs as a backup.
--
--  Check recent calls (204 = started):
--    select status_code, content, created from net._http_response order by created desc limit 5;
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Not in "public", so the website's API can't call it.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.dispatch_workflow(workflow text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  token text;
begin
  select decrypted_secret into token
  from vault.decrypted_secrets
  where name = 'github_actions_token';

  if token is null then
    raise warning 'dispatch_workflow: Vault secret github_actions_token is missing';
    return null;
  end if;

  return net.http_post(
    url := 'https://api.github.com/repos/Pubudugunawardhana/Food-Discovery-and-Deals-Application/actions/workflows/'
           || workflow || '/dispatches',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || token,
      'Accept', 'application/vnd.github+json',
      'X-GitHub-Api-Version', '2022-11-28',
      'User-Agent', 'offer-giraffe-cron',
      'Content-Type', 'application/json'
    ),
    body := jsonb_build_object('ref', 'Deployment')
  );
end;
$$;

revoke all on function private.dispatch_workflow(text) from public, anon, authenticated;

-- Same minutes as the workflows' own cron lines. Re-running updates the jobs.
select cron.schedule('collect-offers',    '17 * * * *', $$select private.dispatch_workflow('scrape.yml')$$);
select cron.schedule('collect-offers-lk', '47 * * * *', $$select private.dispatch_workflow('scrape-lk.yml')$$);
