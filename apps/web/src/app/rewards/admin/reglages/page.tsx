import type { Metadata } from "next";
import { getRewardsSettings } from "@/lib/server/rewards/core";
import { saveSettings } from "@/lib/actions/rewards-admin";
import { AdminForm } from "@/components/rewards/admin/ui";
import { F, TextInput } from "@/components/rewards/admin/fields";

export const metadata: Metadata = { title: "Réglages" };

export default async function SettingsPage() {
  const s = await getRewardsSettings();
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Réglages</h2>
          <p>Les points d&apos;inscription et de parrainage se règlent sur les missions automatiques correspondantes, dans l&apos;onglet Missions.</p>
        </div>
      </div>
      <div className="rw-card mt-6">
        <AdminForm action={saveSettings} className="grid gap-4 sm:grid-cols-2">
          <F label="Bonus de bienvenue du filleul (points)">
            <TextInput name="refereeBonus" type="number" min={0} required defaultValue={s.referee_bonus} />
          </F>
          <F label="Période de vérification d'un parrainage (heures)" hint="Le parrain est crédité après ce délai.">
            <TextInput name="referralHoldHours" type="number" min={0} max={2160} required defaultValue={s.referral_hold_hours} />
          </F>
          <F label="Parrainages crédités par semaine et par membre" hint="Au-delà, les suivants attendent la semaine suivante.">
            <TextInput name="referralWeeklyCap" type="number" min={0} max={1000} required defaultValue={s.referral_weekly_cap} />
          </F>
          <F label="Inscriptions par réseau et par jour" hint="Limite les créations de comptes en série.">
            <TextInput name="signupsPerIpDaily" type="number" min={1} max={1000} required defaultValue={s.signups_per_ip_daily} />
          </F>
          <F label="Paliers" hint="Nom:seuil séparés par des virgules, le premier à 0. Calculés sur les points gagnés." wide>
            <TextInput name="tiers" required defaultValue={s.tiers.map((t) => `${t.name}:${t.min}`).join(", ")} />
          </F>
        </AdminForm>
      </div>
    </>
  );
}
