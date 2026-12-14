-- SwayCall V0 — feedback bêta, conservation des données, notifications

-- ---------------------------------------------------------------------------
-- Feedback de la bêta (page "Aide et feedback")
-- ---------------------------------------------------------------------------
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('idea', 'bug', 'question', 'other')),
  message text not null check (char_length(message) between 3 and 5000),
  page text check (char_length(page) <= 200),
  created_at timestamptz not null default now()
);
create index feedback_user_idx on public.feedback (user_id, created_at desc);
alter table public.feedback enable row level security;
revoke all on table public.feedback from anon;
create policy "insert own feedback" on public.feedback
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "read own feedback" on public.feedback
  for select to authenticated using (user_id = (select auth.uid()));
revoke update, delete on table public.feedback from authenticated;

-- ---------------------------------------------------------------------------
-- Notifications créées côté serveur, en respectant les préférences
-- ---------------------------------------------------------------------------
create or replace function public.notify_user(
  p_user_id uuid, p_kind text, p_title text, p_body text default null, p_link text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  prefs public.user_preferences%rowtype;
begin
  select * into prefs from public.user_preferences where user_id = p_user_id;
  if found then
    if p_kind = 'call_completed' and not prefs.notify_call_completed then return; end if;
    if p_kind = 'transcript_ready' and not prefs.notify_transcript_ready then return; end if;
    if p_kind in ('knowledge_imported', 'processing_error') and not prefs.notify_knowledge_processed then return; end if;
  end if;
  insert into public.notifications (user_id, kind, title, body, link)
  values (p_user_id, p_kind, p_title, p_body, p_link);
end;
$$;
revoke execute on function public.notify_user(uuid, text, text, text, text) from anon, authenticated, public;
grant execute on function public.notify_user(uuid, text, text, text, text) to service_role;

-- Notification "document importé" déclenchée par la base, quel que soit le client.
create or replace function public.on_knowledge_file_inserted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  if new.kind = 'file' then
    select owner_id into v_owner from public.workspaces where id = new.workspace_id;
    perform public.notify_user(v_owner, 'knowledge_imported', 'Document importé',
      format('« %s » est enregistré dans ta base de connaissances.', left(new.title, 120)), '/connaissances');
  end if;
  return new;
end;
$$;
create trigger notify_knowledge_file after insert on public.knowledge_sources
  for each row execute function public.on_knowledge_file_inserted();

-- ---------------------------------------------------------------------------
-- Conservation : suppression des transcriptions au-delà de la durée choisie
-- ---------------------------------------------------------------------------
create or replace function public.purge_expired_transcripts()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted integer := 0;
  n integer;
begin
  delete from public.transcript_segments s
  using public.calls c, public.workspaces w, public.user_preferences p
  where s.call_id = c.id
    and c.workspace_id = w.id
    and p.user_id = w.owner_id
    and p.transcript_retention_days is not null
    and c.started_at < now() - make_interval(days => p.transcript_retention_days);
  get diagnostics n = row_count;
  deleted := deleted + n;

  delete from public.suggestions s
  using public.calls c, public.workspaces w, public.user_preferences p
  where s.call_id = c.id
    and c.workspace_id = w.id
    and p.user_id = w.owner_id
    and p.transcript_retention_days is not null
    and c.started_at < now() - make_interval(days => p.transcript_retention_days);
  get diagnostics n = row_count;
  deleted := deleted + n;

  -- Nettoyage technique
  delete from public.extension_auth_codes where expires_at < now() - interval '1 day';
  delete from public.rate_limit_hits where hit_at < now() - interval '1 day';
  return deleted;
end;
$$;
revoke execute on function public.purge_expired_transcripts() from anon, authenticated, public;

-- Les appels restés "en cours" plus de 6 h (onglet fermé, crash) sont marqués interrompus.
create or replace function public.close_stale_calls()
returns integer
language sql
security definer
set search_path = ''
as $$
  with updated as (
    update public.calls
    set status = 'interrupted',
        ended_at = coalesce(ended_at, started_at + interval '6 hours'),
        duration_seconds = coalesce(duration_seconds, 6 * 3600)
    where status = 'live' and started_at < now() - interval '6 hours'
    returning 1
  )
  select count(*)::integer from updated;
$$;
revoke execute on function public.close_stale_calls() from anon, authenticated, public;

create extension if not exists pg_cron;
select cron.schedule('swaycall-purge-transcripts', '17 3 * * *', $$select public.purge_expired_transcripts()$$);
select cron.schedule('swaycall-close-stale-calls', '*/30 * * * *', $$select public.close_stale_calls()$$);

-- ---------------------------------------------------------------------------
-- Stockage : extraction sûre de l'espace de travail depuis le chemin du fichier
-- ---------------------------------------------------------------------------
create or replace function public.storage_workspace_id(object_name text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return (string_to_array(object_name, '/'))[1]::uuid;
exception when others then
  return null;
end;
$$;

drop policy "members read knowledge files" on storage.objects;
drop policy "members upload knowledge files" on storage.objects;
drop policy "members update knowledge files" on storage.objects;
drop policy "members delete knowledge files" on storage.objects;

create policy "members read knowledge files" on storage.objects
  for select to authenticated
  using (bucket_id = 'knowledge' and public.is_workspace_member(public.storage_workspace_id(name)));
create policy "members upload knowledge files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'knowledge' and public.is_workspace_member(public.storage_workspace_id(name)));
create policy "members update knowledge files" on storage.objects
  for update to authenticated
  using (bucket_id = 'knowledge' and public.is_workspace_member(public.storage_workspace_id(name)));
create policy "members delete knowledge files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'knowledge' and public.is_workspace_member(public.storage_workspace_id(name)));
