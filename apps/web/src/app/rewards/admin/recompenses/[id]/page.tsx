import { notFound } from "next/navigation";
import { FULFILLMENTS, ITEM_CATEGORIES } from "@swaycall/shared/rewards";
import { isoToZonedLocal } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { itemImageUrl } from "@/lib/server/rewards/core";
import { saveItem } from "@/lib/actions/rewards-admin";
import { AdminForm } from "@/components/rewards/admin/ui";
import { Choice, F, STATUS_OPTIONS, TextArea, TextInput } from "@/components/rewards/admin/fields";
import { ItemVisual } from "@/components/rewards/item-visual";

const local = (iso: string | null) => (iso ? isoToZonedLocal(iso, "Europe/Paris") : "");

export default async function ItemEditPage(props: PageProps<"/rewards/admin/recompenses/[id]">) {
  const { id } = await props.params;
  const creating = id === "nouvelle";
  if (!creating && !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data: item } = creating ? { data: null } : await createAdminClient().from("rewards_items").select("*").eq("id", id).maybeSingle();
  if (!creating && !item) notFound();
  const i = item;
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>{creating ? "Nouvelle récompense" : i!.title}</h2>
          <p>Sans visuel importé, une illustration aux couleurs de la catégorie est affichée.</p>
        </div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="rw-card">
          <AdminForm action={saveItem} className="grid gap-4 sm:grid-cols-2">
            {i && <input type="hidden" name="id" value={i.id} />}
            <F label="Titre">
              <TextInput name="title" required maxLength={80} defaultValue={i?.title} />
            </F>
            <F label="Identifiant" hint="Minuscules, chiffres et tirets.">
              <TextInput name="slug" required pattern="[a-z0-9-]{2,60}" defaultValue={i?.slug} />
            </F>
            <F label="Description" wide>
              <TextArea name="description" maxLength={800} defaultValue={i?.description} />
            </F>
            <F label="Catégorie">
              <Choice name="category" defaultValue={i?.category ?? "ressource"} options={Object.entries(ITEM_CATEGORIES)} />
            </F>
            <F label="Prix en points">
              <TextInput name="cost" type="number" required min={1} defaultValue={i?.cost ?? 500} />
            </F>
            <F label="Stock" hint="Vide = illimité. Diminue à chaque échange.">
              <TextInput name="stock" type="number" min={0} defaultValue={i?.stock ?? ""} />
            </F>
            <F label="Limite par membre">
              <TextInput name="perMemberLimit" type="number" required min={1} max={100} defaultValue={i?.per_member_limit ?? 1} />
            </F>
            <F label="Remise">
              <Choice name="fulfillment" defaultValue={i?.fulfillment ?? "launch"} options={Object.entries(FULFILLMENTS)} />
            </F>
            <F label="Lien ou code remis" hint="Pour « Lien ou code immédiat » : affiché au membre après l'échange.">
              <TextInput name="digitalContent" maxLength={500} defaultValue={i?.digital_content ?? ""} />
            </F>
            <F label="Début du drop (heure de Paris)" hint="Vide = disponible tout de suite.">
              <TextInput name="startsAt" type="datetime-local" defaultValue={local(i?.starts_at ?? null)} />
            </F>
            <F label="Fin (heure de Paris)" hint="Vide = sans fin.">
              <TextInput name="endsAt" type="datetime-local" defaultValue={local(i?.ends_at ?? null)} />
            </F>
            <F label="Visuel" hint="PNG, JPEG ou WebP, 2 Mo maximum, format paysage 16:10 conseillé.">
              <input name="image" type="file" accept="image/png,image/jpeg,image/webp" className="text-[13px] font-normal" />
            </F>
            {i?.image_path && (
              <label className="flex items-center gap-2 self-end text-[13px]">
                <input type="checkbox" name="removeImage" /> Retirer le visuel importé
              </label>
            )}
            <F label="Ordre d'affichage">
              <TextInput name="sort" type="number" min={0} max={10000} defaultValue={i?.sort ?? 100} />
            </F>
            <F label="Statut">
              <Choice name="status" defaultValue={i?.status ?? "draft"} options={STATUS_OPTIONS} />
            </F>
          </AdminForm>
        </div>
        {i && (
          <div className="rw-item self-start">
            <ItemVisual category={i.category} image={itemImageUrl(i.image_path)} title={i.title} />
            <div className="rw-item-body">
              <small>Aperçu du visuel</small>
              <h3>{i.title}</h3>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
