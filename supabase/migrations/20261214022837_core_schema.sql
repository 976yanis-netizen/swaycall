-- SwayCall V0 — schéma principal
-- Conventions :
--   * toutes les données métier appartiennent à un espace de travail (workspace_id) ;
--   * l'accès est contrôlé par RLS via public.is_workspace_member() ;
--   * created_at / updated_at partout, updated_at maintenu par trigger ;
--   * suppression en cascade depuis l'espace de travail (lui-même supprimé avec son propriétaire).

create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------------------
-- Utilitaires
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.activity_type as enum ('agency', 'coaching', 'consulting', 'freelance', 'closing', 'other');
create type public.knowledge_kind as enum (
  'text', 'note', 'script', 'objection', 'company', 'service', 'case_study', 'testimonial', 'file', 'url'
);
-- "saved" = enregistré mais pas encore traité par l'IA ; "processed" = contenu réellement exploité.
create type public.knowledge_status as enum ('saved', 'pending', 'processing', 'processed', 'error');
create type public.call_status as enum ('live', 'completed', 'interrupted', 'failed');
create type public.audio_source as enum ('user', 'prospect');
create type public.suggestion_kind as enum ('reply', 'objection', 'question', 'key_info', 'buying_signal', 'opportunity');
create type public.engine_mode as enum ('demo', 'openai', 'none');

-- ---------------------------------------------------------------------------
-- Espaces de travail
-- Un utilisateur = un espace en V0. La table d'adhésion prépare les équipes.
-- ---------------------------------------------------------------------------
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index workspaces_owner_id_idx on public.workspaces (owner_id);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_id_idx on public.workspace_members (user_id);
-- V0 : un utilisateur appartient à un seul espace.
create unique index workspace_members_one_workspace_per_user on public.workspace_members (user_id);

create or replace function public.is_workspace_member(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.current_workspace_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.workspace_id from public.workspace_members m
  where m.user_id = (select auth.uid())
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Profils et préférences
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text check (char_length(first_name) <= 80),
  last_name text check (char_length(last_name) <= 80),
  avatar_url text,
  -- Onboarding niveau 1 : étape courante et date de fin (null = à terminer)
  onboarding_step text not null default 'identity',
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  notify_call_completed boolean not null default true,
  notify_transcript_ready boolean not null default true,
  notify_knowledge_processed boolean not null default true,
  notify_product_updates boolean not null default true,
  -- Conservation : null = illimitée, sinon nombre de jours avant suppression des transcriptions
  transcript_retention_days integer check (transcript_retention_days is null or transcript_retention_days between 1 and 3650),
  -- Les fichiers audio bruts ne sont jamais conservés en V0 ; le champ prépare un futur opt-in.
  keep_raw_audio boolean not null default false check (keep_raw_audio = false),
  hide_getting_started boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Bêta privée : liste d'invitations (gérée depuis Supabase, jamais exposée au client)
-- ---------------------------------------------------------------------------
create table public.beta_invitations (
  id uuid primary key default gen_random_uuid(),
  email extensions.citext not null unique,
  note text,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  revoked_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Profil commercial (niveau 1 + niveau 2 de personnalisation)
-- ---------------------------------------------------------------------------
create table public.business_profiles (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  company_name text check (char_length(company_name) <= 160),
  website text check (char_length(website) <= 500),
  activity_type public.activity_type,
  activity_other text check (char_length(activity_other) <= 120),
  offer_summary text check (char_length(offer_summary) <= 2000),
  main_goal text check (char_length(main_goal) <= 120),
  main_goal_other text check (char_length(main_goal_other) <= 500),
  -- Niveau 2 : champs libres, tous facultatifs
  description text check (char_length(description) <= 10000),
  ideal_customer text check (char_length(ideal_customer) <= 5000),
  prospect_pains text check (char_length(prospect_pains) <= 5000),
  selling_points text check (char_length(selling_points) <= 5000),
  common_objections text check (char_length(common_objections) <= 5000),
  objection_responses text check (char_length(objection_responses) <= 10000),
  competitors text check (char_length(competitors) <= 5000),
  sales_process text check (char_length(sales_process) <= 5000),
  positioning text check (char_length(positioning) <= 5000),
  guarantees text check (char_length(guarantees) <= 5000),
  goals text check (char_length(goals) <= 5000),
  tone text check (char_length(tone) <= 2000),
  instructions text check (char_length(instructions) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Offres
-- ---------------------------------------------------------------------------
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  description text check (char_length(description) <= 5000),
  price_label text check (char_length(price_label) <= 160),
  ideal_customer text check (char_length(ideal_customer) <= 5000),
  problems text check (char_length(problems) <= 5000),
  benefits text check (char_length(benefits) <= 5000),
  features text check (char_length(features) <= 5000),
  selling_points text check (char_length(selling_points) <= 5000),
  differentiators text check (char_length(differentiators) <= 5000),
  guarantees text check (char_length(guarantees) <= 5000),
  -- [{ "objection": "...", "response": "..." }]
  objections jsonb not null default '[]'::jsonb check (jsonb_typeof(objections) = 'array'),
  notes text check (char_length(notes) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index offers_workspace_id_idx on public.offers (workspace_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- Profils de copilote
-- ---------------------------------------------------------------------------
create table public.copilot_profiles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text check (char_length(description) <= 2000),
  meeting_type text check (char_length(meeting_type) <= 60),
  main_goal text check (char_length(main_goal) <= 1000),
  tone text check (char_length(tone) <= 60),
  -- Préférences de comportement (clés libres, valeurs booléennes ou textuelles)
  behavior jsonb not null default '{}'::jsonb check (jsonb_typeof(behavior) = 'object'),
  -- Instructions personnalisées, une par entrée
  instructions text[] not null default '{}' check (cardinality(instructions) <= 30),
  -- Méthodologie commerciale optionnelle (ex. 'spin', 'meddic', 'custom'), non imposée en V0
  methodology text check (char_length(methodology) <= 60),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index copilot_profiles_workspace_id_idx on public.copilot_profiles (workspace_id, updated_at desc);
create unique index copilot_profiles_one_default on public.copilot_profiles (workspace_id) where is_default;

create table public.copilot_profile_offers (
  copilot_profile_id uuid not null references public.copilot_profiles (id) on delete cascade,
  offer_id uuid not null references public.offers (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  primary key (copilot_profile_id, offer_id)
);
create index copilot_profile_offers_offer_idx on public.copilot_profile_offers (offer_id);

-- ---------------------------------------------------------------------------
-- Base de connaissances
-- ---------------------------------------------------------------------------
create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  kind public.knowledge_kind not null,
  category text check (char_length(category) <= 80),
  -- Contenu saisi (types textuels) ou extrait plus tard (fichiers, liens)
  content text check (char_length(content) <= 200000),
  url text check (char_length(url) <= 2000),
  storage_path text,
  file_name text check (char_length(file_name) <= 255),
  mime_type text check (char_length(mime_type) <= 120),
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  status public.knowledge_status not null default 'saved',
  status_detail text check (char_length(status_detail) <= 500),
  processed_at timestamptz,
  offer_id uuid references public.offers (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint knowledge_file_has_path check (kind <> 'file' or storage_path is not null),
  constraint knowledge_url_has_url check (kind <> 'url' or url is not null)
);
create index knowledge_sources_workspace_idx on public.knowledge_sources (workspace_id, updated_at desc);
create index knowledge_sources_offer_idx on public.knowledge_sources (offer_id);

-- Connaissances pertinentes d'un profil de copilote
create table public.copilot_profile_knowledge (
  copilot_profile_id uuid not null references public.copilot_profiles (id) on delete cascade,
  knowledge_source_id uuid not null references public.knowledge_sources (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  primary key (copilot_profile_id, knowledge_source_id)
);
create index copilot_profile_knowledge_source_idx on public.copilot_profile_knowledge (knowledge_source_id);

-- ---------------------------------------------------------------------------
-- Préparations d'appel
-- ---------------------------------------------------------------------------
create table public.call_preparations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text check (char_length(title) <= 200),
  prospect_name text check (char_length(prospect_name) <= 160),
  prospect_company text check (char_length(prospect_company) <= 160),
  prospect_website text check (char_length(prospect_website) <= 500),
  meeting_type text check (char_length(meeting_type) <= 60),
  context text check (char_length(context) <= 5000),
  known_info text check (char_length(known_info) <= 5000),
  objective text check (char_length(objective) <= 2000),
  notes text check (char_length(notes) <= 5000),
  offer_id uuid references public.offers (id) on delete set null,
  copilot_profile_id uuid references public.copilot_profiles (id) on delete set null,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index call_preparations_workspace_idx on public.call_preparations (workspace_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- Appels, transcriptions, suggestions
-- ---------------------------------------------------------------------------
create table public.calls (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  preparation_id uuid references public.call_preparations (id) on delete set null,
  offer_id uuid references public.offers (id) on delete set null,
  copilot_profile_id uuid references public.copilot_profiles (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  prospect_name text check (char_length(prospect_name) <= 160),
  prospect_company text check (char_length(prospect_company) <= 160),
  meeting_type text check (char_length(meeting_type) <= 60),
  platform text not null default 'google_meet' check (platform in ('google_meet', 'teams', 'zoom', 'other')),
  status public.call_status not null default 'live',
  transcription_mode public.engine_mode not null default 'none',
  suggestion_mode public.engine_mode not null default 'none',
  -- Traçabilité de l'écran d'information sur le consentement (ne vaut pas garantie de conformité)
  consent_acknowledged_at timestamptz,
  consent_notice_version text,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  -- Réservé aux futures analyses (compte rendu, objections, prochaines étapes…)
  analysis jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index calls_workspace_started_idx on public.calls (workspace_id, started_at desc);
create index calls_status_idx on public.calls (workspace_id, status);

create table public.transcript_segments (
  id uuid primary key default gen_random_uuid(),
  call_id uuid not null references public.calls (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  source public.audio_source not null,
  text text not null check (char_length(text) between 1 and 20000),
  -- Décalage en millisecondes depuis le début de l'appel, pour l'ordre chronologique
  offset_ms integer not null check (offset_ms >= 0),
  -- Identifiant client pour rendre l'envoi idempotent (reconnexions, renvois)
  client_id text not null check (char_length(client_id) <= 120),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (call_id, client_id)
);
create index transcript_segments_call_idx on public.transcript_segments (call_id, offset_ms);

create table public.suggestions (
  id uuid primary key default gen_random_uuid(),
  call_id uuid not null references public.calls (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  kind public.suggestion_kind not null,
  title text not null check (char_length(title) between 1 and 200),
  body text not null check (char_length(body) between 1 and 2000),
  trigger_text text check (char_length(trigger_text) <= 2000),
  engine public.engine_mode not null,
  offset_ms integer not null default 0 check (offset_ms >= 0),
  client_id text not null check (char_length(client_id) <= 120),
  feedback text check (feedback in ('useful', 'not_useful')),
  created_at timestamptz not null default now(),
  unique (call_id, client_id)
);
create index suggestions_call_idx on public.suggestions (call_id, offset_ms);

-- ---------------------------------------------------------------------------
-- Notifications internes
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in (
    'welcome', 'onboarding', 'extension_connected', 'call_completed',
    'transcript_ready', 'knowledge_imported', 'processing_error', 'system'
  )),
  title text not null check (char_length(title) <= 200),
  body text check (char_length(body) <= 1000),
  link text check (char_length(link) <= 500 and link like '/%'),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

-- ---------------------------------------------------------------------------
-- Extension Chrome : codes d'association et sessions (jetons hachés, côté serveur)
-- ---------------------------------------------------------------------------
create table public.extension_auth_codes (
  code_hash text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  code_challenge text not null,
  extension_id text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index extension_auth_codes_user_idx on public.extension_auth_codes (user_id);

create table public.extension_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  label text not null default 'Extension Chrome' check (char_length(label) <= 120),
  access_token_hash text not null unique,
  access_expires_at timestamptz not null,
  refresh_token_hash text not null unique,
  refresh_expires_at timestamptz not null,
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index extension_sessions_user_idx on public.extension_sessions (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Usage IA (limites de consommation) et limitation de débit
-- ---------------------------------------------------------------------------
create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  call_id uuid references public.calls (id) on delete set null,
  kind text not null check (kind in ('transcription_session', 'suggestion')),
  -- Pour la transcription : secondes autorisées par la clé éphémère émise
  quantity integer not null default 1 check (quantity >= 0),
  created_at timestamptz not null default now()
);
create index ai_usage_user_idx on public.ai_usage (user_id, kind, created_at desc);

create table public.rate_limit_hits (
  key text not null,
  hit_at timestamptz not null default now()
);
create index rate_limit_hits_key_idx on public.rate_limit_hits (key, hit_at desc);

-- Renvoie true si la requête est autorisée, et l'enregistre.
create or replace function public.check_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  hits integer;
begin
  delete from public.rate_limit_hits where key = p_key and hit_at < now() - make_interval(secs => p_window_seconds);
  select count(*) into hits from public.rate_limit_hits where key = p_key;
  if hits >= p_max then
    return false;
  end if;
  insert into public.rate_limit_hits (key) values (p_key);
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggers updated_at
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'workspaces', 'profiles', 'user_preferences', 'business_profiles', 'offers',
    'copilot_profiles', 'knowledge_sources', 'call_preparations', 'calls'
  ] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;
