-- Assistant intégré à l'espace client : conversations et messages.
-- Les conversations sont personnelles : membre de l'espace ET auteur de la conversation.

create table public.assistant_conversations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default 'Nouvelle conversation' check (char_length(title) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index assistant_conversations_user_idx on public.assistant_conversations (user_id, updated_at desc);

create table public.assistant_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.assistant_conversations (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 8000),
  -- Actions proposées par l'assistant : [{ id, type, label, payload, status, result_id }]
  actions jsonb not null default '[]'::jsonb check (jsonb_typeof(actions) = 'array'),
  -- Moteur ayant produit la réponse : 'openai' ou 'demo' (null pour les messages de l'utilisateur)
  engine text check (engine in ('openai', 'demo')),
  created_at timestamptz not null default now()
);
create index assistant_messages_conversation_idx on public.assistant_messages (conversation_id, created_at);

create trigger set_updated_at before update on public.assistant_conversations
  for each row execute function public.set_updated_at();

-- Cohérence : un message appartient à une conversation du même espace et du même utilisateur.
create or replace function public.check_assistant_message_conversation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.assistant_conversations
    where id = new.conversation_id and workspace_id = new.workspace_id and user_id = new.user_id
  ) then
    raise exception 'workspace_mismatch';
  end if;
  return new;
end;
$$;
create trigger check_conversation before insert or update on public.assistant_messages
  for each row execute function public.check_assistant_message_conversation();
revoke execute on function public.check_assistant_message_conversation() from anon, authenticated, public;

alter table public.assistant_conversations enable row level security;
alter table public.assistant_messages enable row level security;

do $$
declare t text;
begin
  foreach t in array array['assistant_conversations', 'assistant_messages'] loop
    execute format('create policy "own select" on public.%I for select to authenticated using (public.is_workspace_member(workspace_id) and user_id = (select auth.uid()))', t);
    execute format('create policy "own insert" on public.%I for insert to authenticated with check (public.is_workspace_member(workspace_id) and user_id = (select auth.uid()))', t);
    execute format('create policy "own update" on public.%I for update to authenticated using (public.is_workspace_member(workspace_id) and user_id = (select auth.uid())) with check (public.is_workspace_member(workspace_id) and user_id = (select auth.uid()))', t);
    execute format('create policy "own delete" on public.%I for delete to authenticated using (public.is_workspace_member(workspace_id) and user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- Suivi de consommation : nouvelle catégorie pour l'assistant.
alter table public.ai_usage drop constraint ai_usage_kind_check;
alter table public.ai_usage add constraint ai_usage_kind_check
  check (kind in ('transcription_session', 'suggestion', 'assistant'));
