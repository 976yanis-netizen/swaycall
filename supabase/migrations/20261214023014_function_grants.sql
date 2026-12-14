-- SwayCall V0 — durcissement des droits d'exécution (recommandations de l'analyseur Supabase)
-- Les fonctions de trigger ne doivent pas être appelables par l'API REST.
revoke execute on function public.handle_new_user() from anon, authenticated, public;
revoke execute on function public.on_knowledge_file_inserted() from anon, authenticated, public;
-- Fonctions d'accès : inutiles aux visiteurs anonymes. is_workspace_member reste exécutable
-- par les utilisateurs connectés, car les politiques RLS l'appellent avec leurs droits.
revoke execute on function public.is_workspace_member(uuid) from anon, public;
revoke execute on function public.current_workspace_id() from anon, public;
grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.current_workspace_id() to authenticated;
