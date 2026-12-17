-- Audience du site public : visites, clics et inscriptions, sans cookie.
-- Tables purement serveur (comme waitlist_entries) : aucun accès anon/authenticated,
-- écriture par /api/mesure et lecture par /audience avec le client admin.

-- Comptes autorisés à ouvrir le tableau de bord interne. Géré à la main en SQL.
create table public.app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Sel aléatoire du jour. Supprimé dès le lendemain : l'empreinte d'un visiteur
-- ne peut alors plus être recalculée ni reliée d'un jour à l'autre.
create table public.site_salts (
  day date primary key,
  salt text not null default encode(extensions.gen_random_bytes(32), 'hex')
);

create table public.site_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  -- Jour à Paris, pour compter des visiteurs par jour.
  day date not null default ((now() at time zone 'Europe/Paris')::date),
  kind text not null check (kind in ('view', 'click', 'signup')),
  path text not null check (char_length(path) <= 100),
  label text check (char_length(label) <= 80),
  zone text check (char_length(zone) <= 40),
  -- Empreinte du jour (jamais l'adresse IP ni le navigateur en clair).
  visitor text not null,
  source text check (char_length(source) <= 100),
  device text check (device in ('mobile', 'ordinateur'))
);
create index site_events_day_idx on public.site_events (day, kind);
create index site_events_visitor_idx on public.site_events (visitor, day);

alter table public.app_admins enable row level security;
alter table public.site_salts enable row level security;
alter table public.site_events enable row level security;
revoke all on table public.app_admins, public.site_salts, public.site_events from anon, authenticated;

-- Enregistre un événement. L'adresse IP et le navigateur servent au calcul de l'empreinte, puis sont oubliés.
create or replace function public.record_site_event(
  p_kind text,
  p_path text,
  p_ip text,
  p_agent text,
  p_label text default null,
  p_zone text default null,
  p_source text default null,
  p_device text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Paris')::date;
  day_salt text;
  fingerprint text;
begin
  insert into public.site_salts (day) values (today) on conflict (day) do nothing;
  select salt into day_salt from public.site_salts where day = today;
  fingerprint := encode(extensions.digest(day_salt || '|' || coalesce(p_ip, '') || '|' || coalesce(p_agent, ''), 'sha256'), 'hex');

  -- Garde-fou : un même visiteur ne peut pas gonfler les chiffres sans limite.
  if (select count(*) from public.site_events e where e.visitor = fingerprint and e.day = today) >= 300 then
    return false;
  end if;

  insert into public.site_events (kind, path, label, zone, visitor, source, device)
  values (p_kind, p_path, p_label, p_zone, fingerprint, p_source, p_device);
  return true;
end;
$$;

-- Chiffres du tableau de bord sur les p_days derniers jours (aujourd'hui compris).
-- « visiteurs » = visiteurs uniques par jour, additionnés : une personne qui revient demain compte deux fois.
create or replace function public.site_stats(p_days integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with bounds as (
    select (now() at time zone 'Europe/Paris')::date as today,
           (now() at time zone 'Europe/Paris')::date - (greatest(1, least(p_days, 365)) - 1) as first_day
  ),
  ev as (
    select e.* from public.site_events e, bounds b where e.day between b.first_day and b.today
  ),
  -- Une ligne par visiteur et par jour : sa provenance est celle de sa première page.
  visits as (
    select visitor, day,
           coalesce((array_agg(source order by id) filter (where kind = 'view'))[1], 'Accès direct') as source,
           bool_or(kind = 'view' and path in ('/', '/en')) as saw_home,
           bool_or(kind = 'view' and path = '/liste-attente') as saw_waitlist,
           bool_or(kind = 'signup') as signed_up,
           max(device) as device
    from ev group by visitor, day
  ),
  days as (
    select d::date as day from bounds b, generate_series(b.first_day, b.today, interval '1 day') d
  )
  select jsonb_build_object(
    'visitors', (select count(*) from visits),
    'views', (select count(*) from ev where kind = 'view'),
    'clicks', (select count(*) from ev where kind = 'click'),
    -- Vraies inscriptions (adresses enregistrées), même sans mesure d'audience.
    'signups', (
      select count(*) from public.waitlist_entries w, bounds b
      where (w.created_at at time zone 'Europe/Paris')::date >= b.first_day
    ),
    'home', (select count(*) from visits where saw_home),
    'home_then_waitlist', (select count(*) from visits where saw_home and saw_waitlist),
    'home_then_signup', (select count(*) from visits where saw_home and saw_waitlist and signed_up),
    'mobile', (select count(*) from visits where device = 'mobile'),
    'first_event_at', (select min(created_at) from public.site_events),
    'daily', (
      select jsonb_agg(jsonb_build_object('day', d.day, 'visitors', (select count(*) from visits v where v.day = d.day)) order by d.day)
      from days d
    ),
    'buttons', (
      select coalesce(jsonb_agg(to_jsonb(b) order by b.clicks desc, b.label), '[]'::jsonb) from (
        select label, zone, count(*) as clicks, count(distinct (visitor, day)) as visitors
        from ev where kind = 'click' and label is not null
        group by label, zone order by count(*) desc, label limit 20
      ) b
    ),
    'sources', (
      select coalesce(jsonb_agg(to_jsonb(s) order by s.visitors desc, s.source), '[]'::jsonb) from (
        select source, count(*) as visitors, count(*) filter (where signed_up) as signups
        from visits group by source order by count(*) desc, source limit 12
      ) s
    )
  );
$$;

-- Ménage quotidien : sels des jours passés, événements de plus de 13 mois.
create or replace function public.purge_site_events()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.site_salts where day < (now() at time zone 'Europe/Paris')::date;
  delete from public.site_events where created_at < now() - interval '13 months';
$$;

revoke execute on function public.record_site_event(text, text, text, text, text, text, text, text) from anon, authenticated, public;
revoke execute on function public.site_stats(integer) from anon, authenticated, public;
revoke execute on function public.purge_site_events() from anon, authenticated, public;
grant execute on function public.record_site_event(text, text, text, text, text, text, text, text) to service_role;
grant execute on function public.site_stats(integer) to service_role;

-- Heure UTC : 23 h 10 UTC = 0 h 10 ou 1 h 10 à Paris, donc juste après minuit.
select cron.schedule('swaycall-purge-audience', '10 23 * * *', $$select public.purge_site_events()$$);
