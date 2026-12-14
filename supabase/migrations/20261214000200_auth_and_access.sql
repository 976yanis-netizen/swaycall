-- SwayCall V0 — bêta privée, création de compte, RLS et stockage

-- ---------------------------------------------------------------------------
-- Hook Auth "Before User Created" : refuse toute création hors invitation.
-- S'applique à Google OAuth, aux invitations et à toute inscription par l'API.
-- À activer sur le projet hébergé : Authentication > Hooks > Before User Created.
-- ---------------------------------------------------------------------------
create or replace function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(coalesce(event -> 'user' ->> 'email', ''));
begin
  if v_email <> '' and exists (
    select 1 from public.beta_invitations i
    where i.email = v_email::extensions.citext and i.revoked_at is null
  ) then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'SwayCall est en bêta privée : cette adresse n''a pas encore été invitée.'
    )
  );
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_before_user_created(jsonb) from authenticated, anon, public;
grant select on table public.beta_invitations to supabase_auth_admin;

-- ---------------------------------------------------------------------------
-- Création automatique de l'environnement d'un nouvel utilisateur
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workspace_id uuid;
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_first text := nullif(trim(coalesce(v_meta ->> 'given_name', v_meta ->> 'first_name', '')), '');
  v_last text := nullif(trim(coalesce(v_meta ->> 'family_name', v_meta ->> 'last_name', '')), '');
begin
  if v_first is null and nullif(v_meta ->> 'full_name', '') is not null then
    v_first := split_part(v_meta ->> 'full_name', ' ', 1);
    v_last := nullif(trim(substr(v_meta ->> 'full_name', length(v_first) + 1)), '');
  end if;

  insert into public.workspaces (name, owner_id)
  values (coalesce(v_first, 'Mon espace'), new.id)
  returning id into v_workspace_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace_id, new.id, 'owner');

  insert into public.profiles (id, first_name, last_name, avatar_url)
  values (new.id, left(v_first, 80), left(v_last, 80), v_meta ->> 'avatar_url');

  insert into public.user_preferences (user_id) values (new.id);
  insert into public.business_profiles (workspace_id) values (v_workspace_id);

  insert into public.notifications (user_id, kind, title, body, link)
  values (
    new.id, 'welcome', 'Bienvenue sur SwayCall',
    'Ton copilote commercial est prêt à apprendre de toi. Commence par compléter ton profil.',
    '/accueil'
  );

  update public.beta_invitations
  set accepted_at = coalesce(accepted_at, now())
  where email = lower(new.email)::extensions.citext;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Profil de copilote par défaut : bascule atomique
-- ---------------------------------------------------------------------------
create or replace function public.set_default_copilot_profile(p_profile_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_ws uuid;
begin
  select workspace_id into v_ws from public.copilot_profiles where id = p_profile_id;
  if v_ws is null or not public.is_workspace_member(v_ws) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  update public.copilot_profiles set is_default = false where workspace_id = v_ws and is_default and id <> p_profile_id;
  update public.copilot_profiles set is_default = true where id = p_profile_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.beta_invitations enable row level security;
alter table public.business_profiles enable row level security;
alter table public.offers enable row level security;
alter table public.copilot_profiles enable row level security;
alter table public.copilot_profile_offers enable row level security;
alter table public.copilot_profile_knowledge enable row level security;
alter table public.knowledge_sources enable row level security;
alter table public.call_preparations enable row level security;
alter table public.calls enable row level security;
alter table public.transcript_segments enable row level security;
alter table public.suggestions enable row level security;
alter table public.notifications enable row level security;
alter table public.extension_auth_codes enable row level security;
alter table public.extension_sessions enable row level security;
alter table public.ai_usage enable row level security;
alter table public.rate_limit_hits enable row level security;

-- Tables purement serveur : aucun accès client.
revoke all on table public.beta_invitations from anon, authenticated;
revoke all on table public.extension_auth_codes from anon, authenticated;
revoke all on table public.rate_limit_hits from anon, authenticated;
revoke all on table public.ai_usage from anon, authenticated;
revoke execute on function public.check_rate_limit(text, integer, integer) from anon, authenticated, public;

-- Aucun accès anonyme aux données métier.
revoke all on all tables in schema public from anon;

-- Espaces de travail
create policy "members read workspace" on public.workspaces
  for select to authenticated using (public.is_workspace_member(id));
create policy "owner updates workspace" on public.workspaces
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "read own memberships" on public.workspace_members
  for select to authenticated using (user_id = (select auth.uid()));

-- Profils et préférences : uniquement soi-même
create policy "read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "update own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read own preferences" on public.user_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "update own preferences" on public.user_preferences
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Données d'espace de travail : CRUD par les membres
do $$
declare t text;
begin
  foreach t in array array[
    'business_profiles', 'offers', 'copilot_profiles', 'copilot_profile_offers', 'copilot_profile_knowledge',
    'knowledge_sources', 'call_preparations', 'calls', 'transcript_segments', 'suggestions'
  ] loop
    execute format('create policy "members select" on public.%I for select to authenticated using (public.is_workspace_member(workspace_id))', t);
    execute format('create policy "members insert" on public.%I for insert to authenticated with check (public.is_workspace_member(workspace_id))', t);
    execute format('create policy "members update" on public.%I for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id))', t);
    execute format('create policy "members delete" on public.%I for delete to authenticated using (public.is_workspace_member(workspace_id))', t);
  end loop;
end $$;

-- Le profil commercial est créé à l'inscription, jamais supprimé par le client.
drop policy "members delete" on public.business_profiles;
drop policy "members insert" on public.business_profiles;

-- Cohérence : une association copilote/offre doit relier deux objets du même espace.
create or replace function public.check_copilot_offer_workspace()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.copilot_profiles where id = new.copilot_profile_id and workspace_id = new.workspace_id)
     or not exists (select 1 from public.offers where id = new.offer_id and workspace_id = new.workspace_id) then
    raise exception 'workspace_mismatch';
  end if;
  return new;
end;
$$;
create trigger check_workspace before insert or update on public.copilot_profile_offers
  for each row execute function public.check_copilot_offer_workspace();

create or replace function public.check_copilot_knowledge_workspace()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.copilot_profiles where id = new.copilot_profile_id and workspace_id = new.workspace_id)
     or not exists (select 1 from public.knowledge_sources where id = new.knowledge_source_id and workspace_id = new.workspace_id) then
    raise exception 'workspace_mismatch';
  end if;
  return new;
end;
$$;
create trigger check_workspace before insert or update on public.copilot_profile_knowledge
  for each row execute function public.check_copilot_knowledge_workspace();

-- Cohérence des références croisées (offre / copilote / préparation) dans le même espace.
create or replace function public.check_same_workspace_refs()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_row jsonb := to_jsonb(new);
begin
  if (v_row ->> 'offer_id') is not null
     and not exists (select 1 from public.offers where id = (v_row ->> 'offer_id')::uuid and workspace_id = new.workspace_id) then
    raise exception 'workspace_mismatch';
  end if;
  if (v_row ->> 'copilot_profile_id') is not null
     and not exists (select 1 from public.copilot_profiles where id = (v_row ->> 'copilot_profile_id')::uuid and workspace_id = new.workspace_id) then
    raise exception 'workspace_mismatch';
  end if;
  if (v_row ->> 'preparation_id') is not null
     and not exists (select 1 from public.call_preparations where id = (v_row ->> 'preparation_id')::uuid and workspace_id = new.workspace_id) then
    raise exception 'workspace_mismatch';
  end if;
  if (v_row ->> 'call_id') is not null
     and not exists (select 1 from public.calls where id = (v_row ->> 'call_id')::uuid and workspace_id = new.workspace_id) then
    raise exception 'workspace_mismatch';
  end if;
  return new;
end;
$$;
do $$
declare t text;
begin
  foreach t in array array['knowledge_sources', 'call_preparations', 'calls', 'transcript_segments', 'suggestions'] loop
    execute format('create trigger check_same_workspace before insert or update on public.%I for each row execute function public.check_same_workspace_refs()', t);
  end loop;
end $$;

-- Notifications : lecture et marquage comme lu de ses propres notifications
create policy "read own notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "update own notifications" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "delete own notifications" on public.notifications
  for delete to authenticated using (user_id = (select auth.uid()));
revoke insert on table public.notifications from authenticated;
revoke update on table public.notifications from authenticated;
grant update (read_at) on table public.notifications to authenticated;

-- Sessions d'extension : lecture des métadonnées (jamais des empreintes de jetons), révocation
revoke all on table public.extension_sessions from authenticated;
grant select (id, user_id, workspace_id, label, access_expires_at, refresh_expires_at, last_used_at, revoked_at, created_at)
  on table public.extension_sessions to authenticated;
grant update (revoked_at) on table public.extension_sessions to authenticated;
create policy "read own extension sessions" on public.extension_sessions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "revoke own extension sessions" on public.extension_sessions
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Colonnes protégées : le client ne peut pas modifier l'onboarding d'un autre ni le propriétaire.
revoke update on table public.workspaces from authenticated;
grant update (name) on table public.workspaces to authenticated;
revoke update on table public.profiles from authenticated;
grant update (first_name, last_name, avatar_url, onboarding_step, onboarding_completed_at) on table public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Stockage privé des documents de la base de connaissances
-- Chemin : {workspace_id}/{source_id}/{nom_de_fichier}
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'knowledge', 'knowledge', false, 20971520,
  array[
    'application/pdf', 'text/plain', 'text/markdown', 'text/csv',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
)
on conflict (id) do nothing;

create policy "members read knowledge files" on storage.objects
  for select to authenticated
  using (bucket_id = 'knowledge' and public.is_workspace_member(((storage.foldername(name))[1])::uuid));
create policy "members upload knowledge files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'knowledge' and public.is_workspace_member(((storage.foldername(name))[1])::uuid));
create policy "members update knowledge files" on storage.objects
  for update to authenticated
  using (bucket_id = 'knowledge' and public.is_workspace_member(((storage.foldername(name))[1])::uuid));
create policy "members delete knowledge files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'knowledge' and public.is_workspace_member(((storage.foldername(name))[1])::uuid));
