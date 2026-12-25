-- Clôture de secours des appels restés « en cours » (serveur injoignable, Chrome fermé…).
-- Avant : fermés au bout de 6 h avec une durée fausse de 6 h.
-- Maintenant : fermés après 1 h sans activité, avec la durée réelle (dernière phrase transcrite).
create or replace function public.close_stale_calls()
returns integer
language sql
security definer
set search_path = ''
as $$
  with activity as (
    select c.id,
           greatest(c.started_at, max(t.created_at)) as last_seen,
           coalesce(max(t.offset_ms), 0) / 1000 as seconds
    from public.calls c
    left join public.transcript_segments t on t.call_id = c.id
    where c.status = 'live' and c.started_at < now() - interval '1 hour'
    group by c.id
  ), updated as (
    update public.calls c
    set status = 'interrupted',
        ended_at = coalesce(c.ended_at, c.started_at + make_interval(secs => a.seconds)),
        duration_seconds = coalesce(c.duration_seconds, a.seconds)
    from activity a
    where c.id = a.id and a.last_seen < now() - interval '1 hour'
    returning 1
  )
  select count(*)::integer from updated;
$$;
revoke execute on function public.close_stale_calls() from anon, authenticated, public;

-- Répare les durées fausses laissées par l'ancienne règle.
update public.calls c
set duration_seconds = a.seconds,
    ended_at = c.started_at + make_interval(secs => a.seconds)
from (select call_id, max(offset_ms) / 1000 as seconds from public.transcript_segments group by call_id) a
where a.call_id = c.id
  and c.status = 'interrupted'
  and c.duration_seconds = 6 * 3600
  and c.ended_at = c.started_at + interval '6 hours';
