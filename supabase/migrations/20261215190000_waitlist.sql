-- Liste d'attente publique : remplace « Rejoindre la bêta » sur le site.
-- Table purement serveur (comme beta_invitations) : l'inscription passe par une server action
-- limitée en débit, avec le client admin. Aucun accès anon/authenticated.
create table public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  email extensions.citext not null unique check (char_length(email) <= 254),
  first_name text check (char_length(first_name) <= 80),
  activity text check (activity in ('agency', 'coaching', 'consulting', 'freelance', 'closing', 'other')),
  created_at timestamptz not null default now(),
  -- Renseigné quand l'adresse est ajoutée à la bêta (pnpm invite ajouter).
  invited_at timestamptz
);

alter table public.waitlist_entries enable row level security;
revoke all on table public.waitlist_entries from anon, authenticated;
