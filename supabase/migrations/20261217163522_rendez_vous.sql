-- SwayCall — rendez-vous planifiés, résultats commerciaux et socle des agendas
--
-- 1. Une préparation peut porter la date, la durée et le lien de visio du rendez-vous (saisie manuelle).
-- 2. Un appel terminé peut recevoir son résultat commercial, saisi par l'utilisateur.
-- 3. Socle des intégrations d'agenda (Google Agenda, Calendly) : connexions et événements importés.
--    Aucune synchronisation n'existe encore : ces tables restent vides tant que l'intégration n'est pas livrée.
--    Les jetons OAuth n'y seront jamais stockés (table serveur dédiée, sans accès client, à créer avec l'intégration).

-- ---------------------------------------------------------------------------
-- Agendas connectés (métadonnées uniquement)
-- ---------------------------------------------------------------------------
create table public.calendar_connections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('google_calendar', 'calendly')),
  account_label text check (char_length(account_label) <= 200),
  -- active : synchronisée ; needs_reauth : autorisation expirée ; error : dernière synchro en échec ; revoked : déconnectée
  status text not null default 'active' check (status in ('active', 'needs_reauth', 'error', 'revoked')),
  last_synced_at timestamptz,
  last_error text check (char_length(last_error) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index calendar_connections_workspace_idx on public.calendar_connections (workspace_id, provider);

-- ---------------------------------------------------------------------------
-- Événements importés
-- ---------------------------------------------------------------------------
create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  connection_id uuid not null references public.calendar_connections (id) on delete cascade,
  provider text not null check (provider in ('google_calendar', 'calendly')),
  -- Identifiant chez le fournisseur : une ligne par événement et par connexion (mises à jour idempotentes).
  external_id text not null check (char_length(external_id) <= 1024),
  -- iCalUID : le même rendez-vous vu dans deux agendas (ou Google + Calendly) n'est affiché qu'une fois.
  ical_uid text check (char_length(ical_uid) <= 1024),
  status text not null default 'confirmed' check (status in ('confirmed', 'tentative', 'cancelled')),
  title text check (char_length(title) <= 500),
  description text check (char_length(description) <= 10000),
  starts_at timestamptz not null,
  ends_at timestamptz,
  -- Fuseau d'origine de l'événement (IANA), pour l'affichage et les récurrences.
  time_zone text check (char_length(time_zone) <= 64),
  all_day boolean not null default false,
  meeting_url text check (char_length(meeting_url) <= 1000),
  platform text check (platform in ('google_meet', 'zoom', 'teams', 'other')),
  -- [{ "email", "name", "response", "organizer", "self" }] tel que fourni par l'agenda.
  attendees jsonb not null default '[]'::jsonb check (jsonb_typeof(attendees) = 'array'),
  is_private boolean not null default false,
  -- commercial / non_commercial : choix de l'utilisateur ; unknown : pas encore classé.
  classification text not null default 'unknown' check (classification in ('commercial', 'non_commercial', 'unknown')),
  -- Identité du prospect confirmée par l'utilisateur (jamais déduite automatiquement).
  prospect_name text check (char_length(prospect_name) <= 160),
  prospect_company text check (char_length(prospect_company) <= 160),
  source_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (connection_id, external_id)
);
create index calendar_events_upcoming_idx on public.calendar_events (workspace_id, starts_at);
create index calendar_events_ical_idx on public.calendar_events (workspace_id, ical_uid);

-- ---------------------------------------------------------------------------
-- Préparations : rendez-vous planifié
-- ---------------------------------------------------------------------------
alter table public.call_preparations
  add column scheduled_at timestamptz,
  add column duration_minutes integer check (duration_minutes is null or duration_minutes between 5 and 600),
  add column time_zone text not null default 'Europe/Paris' check (char_length(time_zone) <= 64),
  add column meeting_url text check (meeting_url is null or (char_length(meeting_url) <= 1000 and meeting_url ~* '^https://')),
  add column objections_to_anticipate text check (char_length(objections_to_anticipate) <= 5000),
  add column calendar_event_id uuid unique references public.calendar_events (id) on delete set null;
create index call_preparations_scheduled_idx on public.call_preparations (workspace_id, scheduled_at) where scheduled_at is not null;

-- ---------------------------------------------------------------------------
-- Appels : résultat commercial
-- ---------------------------------------------------------------------------
alter table public.calls
  add column outcome text check (outcome in ('won', 'in_progress', 'follow_up', 'lost')),
  -- Montant HT signé, en euros ; seulement pour un contrat signé.
  add column outcome_amount numeric(12, 2) check (outcome_amount is null or outcome_amount >= 0),
  add column outcome_recorded_at timestamptz,
  add constraint calls_amount_only_when_won check (outcome_amount is null or outcome = 'won');
create index calls_outcome_idx on public.calls (workspace_id, outcome) where outcome is not null;

-- ---------------------------------------------------------------------------
-- Horodatage, RLS et cohérence
-- ---------------------------------------------------------------------------
create trigger set_updated_at before update on public.calendar_connections for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.calendar_events for each row execute function public.set_updated_at();

alter table public.calendar_connections enable row level security;
alter table public.calendar_events enable row level security;

-- Écriture réservée au serveur (synchronisation) ; les membres lisent.
revoke all on table public.calendar_connections from anon, authenticated;
grant select on table public.calendar_connections to authenticated;
create policy "members select" on public.calendar_connections
  for select to authenticated using (public.is_workspace_member(workspace_id));

revoke all on table public.calendar_events from anon, authenticated;
grant select on table public.calendar_events to authenticated;
-- Seuls le classement et l'identité confirmée du prospect sont modifiables par l'utilisateur.
grant update (classification, prospect_name, prospect_company) on table public.calendar_events to authenticated;
create policy "members select" on public.calendar_events
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "members update" on public.calendar_events
  for update to authenticated using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));

-- Un événement appartient à une connexion du même espace.
create or replace function public.check_calendar_event_workspace()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.calendar_connections where id = new.connection_id and workspace_id = new.workspace_id) then
    raise exception 'workspace_mismatch';
  end if;
  return new;
end;
$$;
create trigger check_workspace before insert or update on public.calendar_events
  for each row execute function public.check_calendar_event_workspace();

-- Références croisées : on ajoute l'événement d'agenda aux contrôles existants.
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
  if (v_row ->> 'calendar_event_id') is not null
     and not exists (select 1 from public.calendar_events where id = (v_row ->> 'calendar_event_id')::uuid and workspace_id = new.workspace_id) then
    raise exception 'workspace_mismatch';
  end if;
  return new;
end;
$$;
