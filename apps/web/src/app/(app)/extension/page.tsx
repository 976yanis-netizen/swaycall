import type { Metadata } from "next";
import Link from "next/link";
import { Mic, MonitorUp, MousePointerClick, PanelRight, Play, ShieldCheck } from "lucide-react";
import { requireAppContext } from "@/lib/server/session";
import { PageContainer, PageHeader, Section } from "@/components/app/page";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { ExtensionSetup } from "@/components/extension/extension-setup";
import { publicEnv } from "@/lib/env";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Extension Chrome" };

export default async function ExtensionPage() {
  const { supabase } = await requireAppContext();
  const { data: sessions } = await supabase
    .from("extension_sessions")
    .select("id, label, created_at, last_used_at")
    .is("revoked_at", null)
    .gt("refresh_expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  const steps = [
    { icon: MonitorUp, title: "Rejoins ton appel Google Meet", text: "Comme d'habitude, depuis Chrome." },
    { icon: MousePointerClick, title: "Ouvre SwayCall", text: "Clique sur l'icône de l'extension, choisis ton copilote, ton offre ou ta préparation." },
    { icon: ShieldCheck, title: "Informe tes interlocuteurs", text: "Préviens les participants et obtiens leur accord avant toute capture." },
    { icon: Play, title: "Démarre ton copilote", text: "Les suggestions s'affichent dans un overlay flottant ou dans le panneau latéral." },
  ];

  return (
    <PageContainer>
      <PageHeader title="Extension Chrome" description="Ton copilote, directement dans tes rendez-vous Google Meet." />
      <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid content-start gap-6">
          <Section title="Installation et connexion">
            <ExtensionSetup storeUrl={publicEnv.extensionStoreUrl} />
          </Section>
          <Section title="Comment ça marche">
            <ol className="grid gap-4">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <s.icon className="size-[18px]" />
                  </span>
                  <div>
                    <p className="text-[14px] font-bold">
                      {i + 1}. {s.title}
                    </p>
                    <p className="text-[13.5px] text-muted-foreground">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Section>
        </div>
        <aside className="grid content-start gap-6">
          <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            <div className="flex items-center gap-3 border-b bg-[radial-gradient(100%_120%_at_0%_0%,var(--brand-50),transparent_60%)] p-5">
              <CopilotOrb size={40} state="live" />
              <div>
                <p className="text-[14px] font-bold">Deux modes d&apos;affichage</p>
                <p className="text-[12.5px] text-muted-foreground">Bascule sans interrompre ta session</p>
              </div>
            </div>
            <ul className="grid gap-3 p-5 text-[13.5px]">
              <li className="flex gap-3">
                <Mic className="mt-0.5 size-4 shrink-0 text-brand-600" />
                <span>
                  <strong>Overlay flottant</strong> : une fenêtre compacte, déplaçable, au-dessus de ton appel.
                </span>
              </li>
              <li className="flex gap-3">
                <PanelRight className="mt-0.5 size-4 shrink-0 text-brand-600" />
                <span>
                  <strong>Panneau latéral</strong> : plus d&apos;espace, à côté de ta visioconférence.
                </span>
              </li>
            </ul>
          </div>
          <Section title="Appareils associés">
            {sessions && sessions.length > 0 ? (
              <ul className="grid gap-2 text-[13px]">
                {sessions.map((s) => (
                  <li key={s.id} className="rounded-xl bg-secondary/60 px-3 py-2.5">
                    <p className="font-semibold">{s.label}</p>
                    <p className="text-muted-foreground">Associée le {formatDateTime(s.created_at)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13.5px] text-muted-foreground">Aucune extension associée.</p>
            )}
            <Link href="/parametres?section=extension" className="mt-3 inline-block text-[13px] font-semibold text-primary hover:underline">
              Gérer les accès
            </Link>
          </Section>
        </aside>
      </div>
    </PageContainer>
  );
}
