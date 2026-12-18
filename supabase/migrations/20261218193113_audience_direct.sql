-- Audience en direct : qui est sur le site en ce moment.
-- Une ligne par visiteur, mise à jour toutes les 15 s tant que la page est ouverte et visible,
-- effacée quand il part (ou 2 minutes après son dernier signal). Aucun historique n'est gardé ici.
create table public.site_presence (
  visitor text primary key,
  path text not null check (char_length(path) <= 100),
  source text check (char_length(source) <= 100),
  device text check (device in ('mobile', 'ordinateur')),
  started_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
alter table public.site_presence enable row level security;
revoke all on table public.site_presence from anon, authenticated;

-- Même empreinte du jour que record_site_event : sel quotidien, IP et navigateur jamais stockés.
create or replace function public.site_fingerprint(p_ip text, p_agent text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Paris')::date;
  day_salt text;
begin
  insert into public.site_salts (day) values (today) on conflict (day) do nothing;
  select salt into day_salt from public.site_salts where day = today;
  return encode(extensions.digest(day_salt || '|' || coalesce(p_ip, '') || '|' || coalesce(p_agent, ''), 'sha256'), 'hex');
end;
$$;

-- Signal de présence (p_leave = true : le visiteur ferme la page).
create or replace function public.ping_site_presence(
  p_path text,
  p_ip text,
  p_agent text,
  p_source text default null,
  p_device text default null,
  p_leave boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  fingerprint text := public.site_fingerprint(p_ip, p_agent);
begin
  delete from public.site_presence where last_seen < now() - interval '2 minutes';
  if p_leave then
    delete from public.site_presence where visitor = fingerprint and path = p_path;
    return;
  end if;
  insert into public.site_presence as p (visitor, path, source, device)
  values (fingerprint, p_path, p_source, p_device)
  on conflict (visitor) do update
    set path = excluded.path,
        last_seen = now(),
        -- La provenance d'arrivée reste celle de la première page.
        source = coalesce(p.source, excluded.source),
        device = excluded.device;
end;
$$;

-- Visiteurs présents : signal reçu dans les 40 dernières secondes.
create or replace function public.site_live()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'count', count(*),
    'visitors', coalesce(jsonb_agg(jsonb_build_object(
      'path', path, 'source', coalesce(source, 'Accès direct'), 'device', device,
      'seconds', extract(epoch from now() - started_at)::int
    ) order by started_at desc), '[]'::jsonb)
  )
  from (
    select * from public.site_presence where last_seen > now() - interval '40 seconds' order by started_at desc limit 50
  ) p;
$$;

revoke execute on function public.site_fingerprint(text, text) from anon, authenticated, public;
revoke execute on function public.ping_site_presence(text, text, text, text, text, boolean) from anon, authenticated, public;
revoke execute on function public.site_live() from anon, authenticated, public;
grant execute on function public.ping_site_presence(text, text, text, text, text, boolean) to service_role;
grant execute on function public.site_live() to service_role;
