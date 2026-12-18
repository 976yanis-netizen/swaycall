-- Présence en direct sur le site public : qui a la page ouverte en ce moment.
-- Une ligne par visiteur (empreinte du jour), mise à jour par un signal envoyé
-- toutes les 20 s tant que l'onglet est visible, supprimée quand il quitte la page.
-- Purement serveur, comme site_events.

create table public.site_presence (
  visitor text primary key,
  path text not null check (char_length(path) <= 100),
  source text check (char_length(source) <= 100),
  device text check (device in ('mobile', 'ordinateur')),
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create index site_presence_last_seen_idx on public.site_presence (last_seen);

alter table public.site_presence enable row level security;
revoke all on table public.site_presence from anon, authenticated;

-- Même empreinte que record_site_event : sel du jour + IP + navigateur, jamais stockés en clair.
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

-- p_present = false : le visiteur quitte la page, il disparaît tout de suite du direct.
create or replace function public.touch_site_presence(
  p_present boolean,
  p_path text,
  p_ip text,
  p_agent text,
  p_source text default null,
  p_device text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  fingerprint text := public.site_fingerprint(p_ip, p_agent);
begin
  -- Ménage : rien n'est gardé au-delà d'une heure.
  delete from public.site_presence where last_seen < now() - interval '1 hour';

  if not p_present then
    delete from public.site_presence where visitor = fingerprint;
    return;
  end if;

  insert into public.site_presence as p (visitor, path, source, device)
  values (fingerprint, p_path, p_source, p_device)
  on conflict (visitor) do update
    set path = excluded.path,
        source = coalesce(p.source, excluded.source),
        device = excluded.device,
        last_seen = now();
end;
$$;

revoke all on function public.site_fingerprint(text, text) from public, anon, authenticated;
revoke all on function public.touch_site_presence(boolean, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.touch_site_presence(boolean, text, text, text, text, text) to service_role;
