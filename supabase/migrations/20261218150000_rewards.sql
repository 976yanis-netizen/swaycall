-- SwayCall Rewards : programme de points du site vitrine (remplace la page Affiliation).
-- Tables purement serveur, comme waitlist_entries : RLS activée sans politique, aucun accès
-- anon/authenticated. Le site lit et écrit avec le client admin, après avoir vérifié la session
-- Rewards (cookie propre, distinct de la session SwayCall). Les opérations qui touchent à la fois
-- aux points et aux stocks passent par des fonctions SQL transactionnelles.

-- ---------------------------------------------------------------------------
-- Réglages (une seule ligne), modifiables depuis l'administration
-- ---------------------------------------------------------------------------
create table public.rewards_settings (
  id boolean primary key default true check (id),
  -- Les points d'inscription et de parrainage sont ceux des missions automatiques correspondantes.
  referee_bonus integer not null default 50 check (referee_bonus between 0 and 100000),
  -- Délai avant le crédit du parrain : laisse le temps d'annuler un parrainage suspect.
  referral_hold_hours integer not null default 72 check (referral_hold_hours between 0 and 2160),
  referral_weekly_cap integer not null default 20 check (referral_weekly_cap between 0 and 1000),
  signups_per_ip_daily integer not null default 5 check (signups_per_ip_daily between 1 and 1000),
  -- Paliers calculés sur les points gagnés : [{"name": "...", "min": 0}, ...]
  tiers jsonb not null default '[{"name":"Membre","min":0},{"name":"Ambassadeur","min":500},{"name":"Fondateur","min":1500}]'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.rewards_settings (id) values (true);

-- ---------------------------------------------------------------------------
-- Membres, liens de connexion et sessions
-- ---------------------------------------------------------------------------
create table public.rewards_members (
  id uuid primary key default gen_random_uuid(),
  email extensions.citext not null unique check (char_length(email) <= 254),
  -- Adresse canonique (Gmail : points et suffixe + retirés) : bloque les doublons déguisés.
  email_canonical text not null unique,
  display_name text check (char_length(display_name) between 2 and 24),
  referral_code text not null unique check (referral_code ~ '^[A-Z0-9]{8}$'),
  referred_by uuid references public.rewards_members (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'suspended')),
  verified_at timestamptz,
  hide_from_leaderboard boolean not null default false,
  -- Association au futur compte SwayCall (même adresse vérifiée des deux côtés).
  user_id uuid unique references auth.users (id) on delete set null,
  linked_at timestamptz,
  -- Empreintes salées (jamais l'IP ni le navigateur en clair), pour repérer l'auto-parrainage.
  signup_ip_hash text,
  signup_device_hash text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz
);
create index rewards_members_referred_by_idx on public.rewards_members (referred_by);
create index rewards_members_ip_idx on public.rewards_members (signup_ip_hash, created_at);

create table public.rewards_login_tokens (
  token_hash text primary key,
  member_id uuid not null references public.rewards_members (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);
create index rewards_login_tokens_member_idx on public.rewards_login_tokens (member_id);

create table public.rewards_sessions (
  token_hash text primary key,
  member_id uuid not null references public.rewards_members (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create index rewards_sessions_member_idx on public.rewards_sessions (member_id);

-- ---------------------------------------------------------------------------
-- Grand livre des points : une ligne immuable par mouvement, clé d'unicité
-- ---------------------------------------------------------------------------
create table public.rewards_ledger (
  id bigint generated always as identity primary key,
  member_id uuid not null references public.rewards_members (id) on delete cascade,
  amount integer not null check (amount <> 0),
  kind text not null check (kind in ('signup', 'mission', 'referral', 'referee_bonus', 'redemption', 'refund', 'adjustment')),
  label text not null check (char_length(label) <= 160),
  ref_id uuid,
  -- Ex. signup:{membre}, mission:{participation}, redemption:{échange} : un même fait ne crédite qu'une fois.
  idem_key text not null unique,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index rewards_ledger_member_idx on public.rewards_ledger (member_id, created_at desc);
create index rewards_ledger_created_idx on public.rewards_ledger (created_at);

-- ---------------------------------------------------------------------------
-- Événements, missions et participations
-- ---------------------------------------------------------------------------
create table public.rewards_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 80),
  description text not null default '' check (char_length(description) <= 600),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  -- Multiplicateur appliqué aux missions liées pendant l'événement.
  multiplier numeric(3, 2) not null default 1 check (multiplier between 1 and 5),
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  created_at timestamptz not null default now()
);

create table public.rewards_missions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  title text not null check (char_length(title) between 2 and 80),
  description text not null default '' check (char_length(description) <= 600),
  icon text not null default 'sparkles' check (char_length(icon) <= 30),
  points integer not null check (points between 1 and 100000),
  -- once : une fois ; weekly : une fois par semaine ; repeatable : sans limite (plafond éventuel).
  cadence text not null default 'once' check (cadence in ('once', 'weekly', 'repeatable')),
  -- auto : réglée par le système (auto_rule) ; form : questionnaire validé à l'envoi ; manual : preuve relue.
  validation text not null default 'manual' check (validation in ('auto', 'form', 'manual')),
  auto_rule text check (auto_rule in ('signup', 'referral')),
  proof text not null default 'none' check (proof in ('none', 'url', 'text')),
  -- Questionnaire : [{"label": "...", "options": ["...", "..."]}] (options vides = réponse libre).
  questions jsonb not null default '[]'::jsonb,
  action_url text check (action_url is null or action_url ~ '^https://'),
  action_label text check (char_length(action_label) <= 40),
  max_per_member integer check (max_per_member is null or max_per_member > 0),
  event_id uuid references public.rewards_events (id) on delete set null,
  starts_at timestamptz,
  ends_at timestamptz,
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  sort integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((validation = 'auto') = (auto_rule is not null))
);
-- Une seule mission par règle automatique (inscription, parrainage).
create unique index rewards_missions_auto_rule_idx on public.rewards_missions (auto_rule) where auto_rule is not null and status <> 'archived';

create table public.rewards_mission_completions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.rewards_members (id) on delete cascade,
  mission_id uuid not null references public.rewards_missions (id) on delete cascade,
  -- once, semaine ISO (2026-W51) ou numéro d'ordre pour les missions répétables.
  period_key text not null check (char_length(period_key) <= 40),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  proof text check (char_length(proof) <= 2000),
  answers jsonb,
  points integer,
  review_note text check (char_length(review_note) <= 400),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (member_id, mission_id, period_key)
);
create index rewards_completions_status_idx on public.rewards_mission_completions (status, created_at);

-- ---------------------------------------------------------------------------
-- Parrainages
-- ---------------------------------------------------------------------------
create table public.rewards_referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.rewards_members (id) on delete cascade,
  referee_id uuid not null unique references public.rewards_members (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'credited', 'rejected')),
  -- Signaux de suspicion (même réseau, même appareil...) : un parrainage signalé attend l'administration.
  flags text[] not null default '{}',
  available_at timestamptz not null,
  credited_at timestamptz,
  created_at timestamptz not null default now(),
  check (referrer_id <> referee_id)
);
create index rewards_referrals_referrer_idx on public.rewards_referrals (referrer_id, status);

-- ---------------------------------------------------------------------------
-- Boutique et échanges
-- ---------------------------------------------------------------------------
create table public.rewards_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  title text not null check (char_length(title) between 2 and 80),
  description text not null default '' check (char_length(description) <= 800),
  category text not null check (category in ('abonnement', 'minutes', 'reduction', 'acces', 'fondateur', 'ressource', 'coaching', 'physique', 'edition')),
  image_path text check (char_length(image_path) <= 200),
  cost integer not null check (cost between 1 and 10000000),
  -- null : quantité illimitée.
  stock integer check (stock is null or stock >= 0),
  per_member_limit integer not null default 1 check (per_member_limit between 1 and 100),
  -- launch : avantage réservé pour le lancement ; access : ajoute l'adresse aux invitations bêta ;
  -- digital : lien ou code révélé après l'échange ; manual : remise par l'équipe ; shipping : envoi postal.
  fulfillment text not null default 'launch' check (fulfillment in ('launch', 'access', 'digital', 'manual', 'shipping')),
  digital_content text check (char_length(digital_content) <= 500),
  starts_at timestamptz,
  ends_at timestamptz,
  status text not null default 'draft' check (status in ('draft', 'active', 'archived')),
  sort integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.rewards_redemptions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.rewards_members (id) on delete cascade,
  item_id uuid not null references public.rewards_items (id) on delete restrict,
  cost integer not null,
  status text not null default 'reserved' check (status in ('reserved', 'fulfilled', 'cancelled')),
  shipping jsonb,
  note text check (char_length(note) <= 400),
  created_at timestamptz not null default now(),
  fulfilled_at timestamptz,
  cancelled_at timestamptz
);
create index rewards_redemptions_member_idx on public.rewards_redemptions (member_id, created_at desc);
create index rewards_redemptions_item_idx on public.rewards_redemptions (item_id, status);

-- Journal des actions d'administration.
create table public.rewards_admin_log (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users (id) on delete set null,
  action text not null check (char_length(action) <= 60),
  target text check (char_length(target) <= 120),
  details jsonb,
  created_at timestamptz not null default now()
);

-- Waitlist et Rewards synchronisées : l'entrée de liste d'attente pointe vers le membre.
alter table public.waitlist_entries add column rewards_member_id uuid references public.rewards_members (id) on delete set null;

do $$
declare t text;
begin
  foreach t in array array['rewards_settings', 'rewards_members', 'rewards_login_tokens', 'rewards_sessions', 'rewards_ledger',
    'rewards_events', 'rewards_missions', 'rewards_mission_completions', 'rewards_referrals', 'rewards_items',
    'rewards_redemptions', 'rewards_admin_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Fonctions (serveur uniquement)
-- ---------------------------------------------------------------------------

-- Solde, points gagnés (paliers, classement) et points gagnés ce mois-ci.
create or replace function public.rewards_member_totals(p_member uuid)
returns table (balance integer, earned integer, earned_month integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(sum(amount), 0)::integer,
    coalesce(sum(amount) filter (where kind not in ('redemption', 'refund')), 0)::integer,
    coalesce(sum(amount) filter (where kind not in ('redemption', 'refund')
      and created_at >= date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris'), 0)::integer
  from public.rewards_ledger
  where member_id = p_member;
$$;

-- Classement : points gagnés (hors échanges), membres actifs vérifiés, visibles.
create or replace function public.rewards_leaderboard(p_month boolean, p_limit integer default 50)
returns table (member_id uuid, display_name text, referral_code text, points integer, rank integer)
language sql
stable
security definer
set search_path = ''
as $$
  with scores as (
    select l.member_id, sum(l.amount)::integer as points
    from public.rewards_ledger l
    where l.kind not in ('redemption', 'refund')
      and (not p_month or l.created_at >= date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris')
    group by l.member_id
    having sum(l.amount) > 0
  ), ranked as (
    select s.member_id, m.display_name, m.referral_code, s.points,
      rank() over (order by s.points desc)::integer as rank,
      m.hide_from_leaderboard
    from scores s
    join public.rewards_members m on m.id = s.member_id
    where m.status = 'active' and m.verified_at is not null
  )
  select member_id, display_name, referral_code, points, rank
  from ranked
  where not hide_from_leaderboard
  order by rank, member_id
  limit least(greatest(p_limit, 1), 200);
$$;

-- Rang d'un membre (même calcul que le classement, y compris s'il est masqué).
create or replace function public.rewards_member_rank(p_member uuid, p_month boolean)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  with scores as (
    select l.member_id, sum(l.amount) as points
    from public.rewards_ledger l
    join public.rewards_members m on m.id = l.member_id and m.status = 'active' and m.verified_at is not null
    where l.kind not in ('redemption', 'refund')
      and (not p_month or l.created_at >= date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris')
    group by l.member_id
    having sum(l.amount) > 0
  )
  select (1 + count(*) filter (where points > (select points from scores where member_id = p_member)))::integer
  from scores
  where exists (select 1 from scores where member_id = p_member);
$$;

-- Échange en boutique : verrouille le membre et la récompense, vérifie disponibilité, limite,
-- stock et solde, puis débite et réserve dans la même transaction (pas de survente, pas de solde négatif).
create or replace function public.rewards_redeem(p_member uuid, p_item uuid, p_shipping jsonb default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.rewards_members%rowtype;
  v_item public.rewards_items%rowtype;
  v_balance integer;
  v_taken integer;
  v_redemption uuid;
begin
  select * into v_member from public.rewards_members where id = p_member for update;
  if not found or v_member.status <> 'active' or v_member.verified_at is null then
    return jsonb_build_object('error', 'member');
  end if;
  select * into v_item from public.rewards_items where id = p_item for update;
  if not found or v_item.status <> 'active' then
    return jsonb_build_object('error', 'unavailable');
  end if;
  if v_item.starts_at is not null and v_item.starts_at > now() then
    return jsonb_build_object('error', 'not_started');
  end if;
  if v_item.ends_at is not null and v_item.ends_at <= now() then
    return jsonb_build_object('error', 'ended');
  end if;
  if v_item.stock is not null and v_item.stock <= 0 then
    return jsonb_build_object('error', 'sold_out');
  end if;
  select count(*) into v_taken from public.rewards_redemptions
  where member_id = p_member and item_id = p_item and status <> 'cancelled';
  if v_taken >= v_item.per_member_limit then
    return jsonb_build_object('error', 'limit');
  end if;
  if v_item.fulfillment = 'shipping' and p_shipping is null then
    return jsonb_build_object('error', 'shipping');
  end if;
  select coalesce(sum(amount), 0) into v_balance from public.rewards_ledger where member_id = p_member;
  if v_balance < v_item.cost then
    return jsonb_build_object('error', 'balance');
  end if;

  insert into public.rewards_redemptions (member_id, item_id, cost, shipping, status, fulfilled_at)
  values (p_member, p_item, v_item.cost, case when v_item.fulfillment = 'shipping' then p_shipping end,
    case when v_item.fulfillment in ('digital', 'access') then 'fulfilled' else 'reserved' end,
    case when v_item.fulfillment in ('digital', 'access') then now() end)
  returning id into v_redemption;

  insert into public.rewards_ledger (member_id, amount, kind, label, ref_id, idem_key)
  values (p_member, -v_item.cost, 'redemption', 'Échange : ' || v_item.title, v_redemption, 'redemption:' || v_redemption);

  if v_item.stock is not null then
    update public.rewards_items set stock = stock - 1, updated_at = now() where id = p_item;
  end if;

  -- Accès anticipé : l'adresse rejoint la liste d'invitations de la bêta.
  if v_item.fulfillment = 'access' then
    insert into public.beta_invitations (email, note)
    values (v_member.email, 'Rewards : ' || v_item.title)
    on conflict (email) do update set revoked_at = null;
  end if;

  return jsonb_build_object('redemption', v_redemption);
end;
$$;

-- Annulation d'un échange par l'administration : rembourse les points et remet en stock.
create or replace function public.rewards_cancel_redemption(p_redemption uuid, p_admin uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.rewards_redemptions%rowtype;
begin
  select * into v_row from public.rewards_redemptions where id = p_redemption for update;
  if not found or v_row.status = 'cancelled' then
    return false;
  end if;
  update public.rewards_redemptions set status = 'cancelled', cancelled_at = now() where id = p_redemption;
  insert into public.rewards_ledger (member_id, amount, kind, label, ref_id, idem_key, created_by)
  select v_row.member_id, v_row.cost, 'refund', 'Remboursement : ' || i.title, p_redemption, 'refund:' || p_redemption, p_admin
  from public.rewards_items i where i.id = v_row.item_id;
  update public.rewards_items set stock = stock + 1, updated_at = now() where id = v_row.item_id and stock is not null;
  return true;
end;
$$;

-- Chiffres du programme pour l'administration.
create or replace function public.rewards_stats(p_days integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with since as (select now() - make_interval(days => greatest(p_days, 1)) as t)
  select jsonb_build_object(
    'members', (select count(*) from public.rewards_members),
    'verified', (select count(*) from public.rewards_members where verified_at is not null),
    'new_members', (select count(*) from public.rewards_members, since where created_at >= since.t),
    'new_verified', (select count(*) from public.rewards_members, since where verified_at >= since.t),
    'linked', (select count(*) from public.rewards_members where user_id is not null),
    'points_earned', (select coalesce(sum(amount), 0) from public.rewards_ledger, since where amount > 0 and kind <> 'refund' and created_at >= since.t),
    'points_spent', (select coalesce(-sum(amount), 0) from public.rewards_ledger, since where kind = 'redemption' and created_at >= since.t),
    'outstanding', (select coalesce(sum(amount), 0) from public.rewards_ledger),
    'pending_reviews', (select count(*) from public.rewards_mission_completions where status = 'pending'),
    'referrals', (select count(*) from public.rewards_referrals, since where created_at >= since.t),
    'referrals_credited', (select count(*) from public.rewards_referrals, since where credited_at >= since.t),
    'referrals_flagged', (select count(*) from public.rewards_referrals where status = 'pending' and cardinality(flags) > 0),
    'redemptions', (select count(*) from public.rewards_redemptions, since where created_at >= since.t and status <> 'cancelled'),
    'to_fulfil', (select count(*) from public.rewards_redemptions where status = 'reserved'),
    'top_missions', coalesce((
      select jsonb_agg(jsonb_build_object('title', x.title, 'count', x.n) order by x.n desc)
      from (
        select m.title, count(*) as n
        from public.rewards_mission_completions c
        join public.rewards_missions m on m.id = c.mission_id, since
        where c.status = 'approved' and c.created_at >= since.t
        group by m.title
        order by n desc
        limit 8
      ) x
    ), '[]'::jsonb),
    'top_items', coalesce((
      select jsonb_agg(jsonb_build_object('title', x.title, 'count', x.n) order by x.n desc)
      from (
        select i.title, count(*) as n
        from public.rewards_redemptions r
        join public.rewards_items i on i.id = r.item_id, since
        where r.status <> 'cancelled' and r.created_at >= since.t
        group by i.title
        order by n desc
        limit 8
      ) x
    ), '[]'::jsonb),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day, 'members', d.n) order by d.day)
      from (
        select (created_at at time zone 'Europe/Paris')::date as day, count(*) as n
        from public.rewards_members, since
        where created_at >= since.t
        group by 1
      ) d
    ), '[]'::jsonb)
  );
$$;

do $$
declare f text;
begin
  foreach f in array array['rewards_member_totals(uuid)', 'rewards_leaderboard(boolean, integer)', 'rewards_member_rank(uuid, boolean)',
    'rewards_redeem(uuid, uuid, jsonb)', 'rewards_cancel_redemption(uuid, uuid)', 'rewards_stats(integer)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Espace de stockage public des visuels de récompenses (écriture serveur uniquement)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rewards', 'rewards', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Contenu de départ. Les missions automatiques sont actives ; tout ce qui dépend
-- d'une décision (liens sociaux, récompenses, prix) reste en brouillon.
-- ---------------------------------------------------------------------------
insert into public.rewards_missions (slug, title, description, icon, points, cadence, validation, auto_rule, proof, questions, action_label, status, sort) values
  ('rejoindre-la-liste', 'Rejoindre la liste d''attente', 'Confirme ton adresse e-mail pour activer ton espace et réserver ta place.', 'mail-check', 100, 'once', 'auto', 'signup', 'none', '[]', null, 'active', 10),
  ('inviter-un-ami', 'Inviter un ami', 'Partage ton lien. Tu gagnes des points dès que ton filleul confirme son adresse et que la période de vérification est passée.', 'user-plus', 150, 'repeatable', 'auto', 'referral', 'none', '[]', null, 'active', 20),
  ('questionnaire-vente', 'Répondre au questionnaire', 'Trois questions sur ta façon de vendre, pour nous aider à construire SwayCall pour toi.', 'clipboard-list', 50, 'once', 'form', null, 'none',
    '[{"label":"Combien de rendez-vous commerciaux fais-tu par semaine ?","options":["Moins de 3","3 à 10","Plus de 10"]},{"label":"Sur quel outil de visio ?","options":["Google Meet","Zoom","Microsoft Teams","Autre"]},{"label":"Quel est ton plus grand défi en rendez-vous ?","options":[]}]',
    'Répondre', 'active', 30),
  ('retour-produit', 'Faire un retour sur le produit', 'Une idée, un manque, une frustration ? Dis-nous ce qui t''aiderait à mieux vendre. Les retours sont relus par l''équipe.', 'message-square', 40, 'weekly', 'manual', null, 'text', '[]', null, 'active', 40),
  ('suivre-linkedin', 'Suivre SwayCall sur LinkedIn', 'Abonne-toi à la page, puis colle le lien de ton profil pour que l''équipe vérifie.', 'at-sign', 30, 'once', 'manual', null, 'url', '[]', 'Ouvrir LinkedIn', 'draft', 50),
  ('suivre-x', 'Suivre SwayCall sur X', 'Abonne-toi au compte, puis colle le lien de ton profil pour que l''équipe vérifie.', 'at-sign', 30, 'once', 'manual', null, 'url', '[]', 'Ouvrir X', 'draft', 60),
  ('partager-publication', 'Partager une publication', 'Partage une publication de SwayCall avec ton réseau, puis colle le lien de ton partage.', 'share-2', 40, 'weekly', 'manual', null, 'url', '[]', null, 'active', 70),
  ('creer-du-contenu', 'Créer du contenu sur SwayCall', 'Un post, une vidéo ou un article qui parle de SwayCall. Colle le lien : l''équipe le relit.', 'pen-line', 200, 'repeatable', 'manual', null, 'url', '[]', null, 'active', 80),
  ('beta-privee', 'Participer à la bêta privée', 'Utilise SwayCall en rendez-vous réel pendant la bêta, puis raconte-nous comment ça s''est passé.', 'rocket', 300, 'once', 'manual', null, 'text', '[]', null, 'draft', 90);

insert into public.rewards_items (slug, title, description, category, cost, stock, per_member_limit, fulfillment, status, sort) values
  ('acces-anticipe', 'Accès anticipé à SwayCall', 'Passe devant dans la liste d''attente : ton adresse est ajoutée aux invitations de la bêta privée.', 'acces', 300, 100, 1, 'access', 'draft', 10),
  ('mois-offert', 'Un mois d''abonnement offert', 'Un mois offert sur ton abonnement, à utiliser au lancement officiel.', 'abonnement', 1200, null, 3, 'launch', 'draft', 20),
  ('reduction-20', '20 % sur ton abonnement', 'Une réduction de 20 % sur ta première année, à utiliser au lancement officiel.', 'reduction', 800, null, 1, 'launch', 'draft', 30),
  ('minutes-bonus', '5 heures de copilote en plus', 'Des heures supplémentaires de copilote en direct, créditées sur ton compte au lancement.', 'minutes', 500, null, 2, 'launch', 'draft', 40),
  ('offre-fondatrice', 'Offre fondatrice', 'Le tarif fondateur garanti à vie, réservé aux membres les plus actifs.', 'fondateur', 2500, 50, 1, 'launch', 'draft', 50),
  ('guide-objections', 'E-book : répondre aux objections', 'Notre guide des objections les plus fréquentes en rendez-vous high ticket, avec des réponses prêtes à adapter.', 'ressource', 150, null, 1, 'digital', 'draft', 60),
  ('coaching-30', 'Session de coaching commercial', '30 minutes en visio pour travailler ton pitch ou ta découverte avec l''équipe.', 'coaching', 2000, 10, 1, 'manual', 'draft', 70),
  ('pack-swaycall', 'Pack SwayCall', 'Un carnet et un tote bag SwayCall, envoyés chez toi.', 'physique', 1500, 30, 1, 'shipping', 'draft', 80);

-- Même règle que canonicalEmail() côté serveur (packages/shared/src/rewards.ts).
create or replace function public.rewards_canonical_email(p_email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(lower(p_email), '@', 2) in ('gmail.com', 'googlemail.com')
      then replace(split_part(split_part(lower(p_email), '@', 1), '+', 1), '.', '') || '@gmail.com'
    else split_part(split_part(lower(p_email), '@', 1), '+', 1) || '@' || split_part(lower(p_email), '@', 2)
  end;
$$;

-- Inscrits déjà présents dans la liste d'attente : ils deviennent membres (non vérifiés).
-- Leurs points arrivent à leur première connexion, qui prouve la possession de l'adresse.
do $$
declare
  r record;
  v_code text;
  v_id uuid;
begin
  for r in select id, email from public.waitlist_entries where rewards_member_id is null order by created_at loop
    loop
      v_code := upper(substr(translate(encode(extensions.gen_random_bytes(12), 'base64'), '+/=OIl01', ''), 1, 8));
      exit when char_length(v_code) = 8 and not exists (select 1 from public.rewards_members where referral_code = v_code);
    end loop;
    insert into public.rewards_members (email, email_canonical, referral_code)
    values (r.email, public.rewards_canonical_email(r.email::text), v_code)
    on conflict do nothing
    returning id into v_id;
    if v_id is not null then
      update public.waitlist_entries set rewards_member_id = v_id where id = r.id;
    end if;
  end loop;
end $$;
