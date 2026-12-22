-- Visite guidée : date de la première ouverture, au niveau du compte (null = pas encore vue).
-- Séparée de l'onboarding : la visite est facultative et ne conditionne aucun accès.
alter table public.user_preferences add column product_tour_seen_at timestamptz;

-- Les comptes qui ont déjà terminé leur onboarding ne sont pas interrompus :
-- la visite est considérée comme vue, et reste accessible depuis « Aide et feedback ».
update public.user_preferences p
set product_tour_seen_at = now()
from public.profiles pr
where pr.id = p.user_id and pr.onboarding_completed_at is not null;
