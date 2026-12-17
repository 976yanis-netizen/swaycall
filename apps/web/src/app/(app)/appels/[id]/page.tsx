import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FlaskConical } from "lucide-react";
import { CALL_STATUS_LABELS, MEETING_TYPES, type CallOutcome } from "@swaycall/shared";
import { OutcomePicker } from "../../accueil/outcome-picker";
import { requireAppContext } from "@/lib/server/session";
import { PageContainer, Section, SoonBadge } from "@/components/app/page";
import { formatDateTime, formatDuration } from "@/lib/format";
import { CallHeader } from "./call-header";
import { CallTabs } from "./call-tabs";

export const metadata: Metadata = { title: "Détail de l'appel" };

const FUTURE_ANALYSIS = [
  "Compte rendu",
  "Besoins identifiés",
  "Objections exprimées",
  "Intentions du prospect",
  "Moments importants",
  "Opportunités manquées",
  "Prochaines étapes",
  "Recommandations commerciales",
  "Analyse de ta performance",
];

export default async function CallDetailPage({ params, searchParams }: PageProps<"/appels/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { supabase } = await requireAppContext();
  const { data: call } = await supabase
    .from("calls")
    .select("*, offers(id, name), copilot_profiles(id, name), call_preparations(id, objective)")
    .eq("id", id)
    .maybeSingle();
  if (!call) notFound();

  const [{ data: segments }, { data: suggestions }] = await Promise.all([
    supabase.from("transcript_segments").select("id, source, text, offset_ms").eq("call_id", id).order("offset_ms").order("created_at").limit(5000),
    supabase.from("suggestions").select("id, kind, title, body, trigger_text, offset_ms, engine, feedback").eq("call_id", id).order("offset_ms").limit(1000),
  ]);

  const meta: [string, React.ReactNode][] = [
    ["Prospect", call.prospect_name || "—"],
    ["Entreprise", call.prospect_company || "—"],
    ["Date", formatDateTime(call.started_at)],
    ["Durée", call.status === "live" ? "En cours" : formatDuration(call.duration_seconds)],
    ["Type", call.meeting_type ? (MEETING_TYPES.find((m) => m.value === call.meeting_type)?.label ?? call.meeting_type) : "—"],
    ["Offre", call.offers ? <Link className="text-primary hover:underline" href={`/offres/${call.offers.id}`}>{call.offers.name}</Link> : "—"],
    ["Copilote", call.copilot_profiles ? <Link className="text-primary hover:underline" href={`/copilote/${call.copilot_profiles.id}`}>{call.copilot_profiles.name}</Link> : "—"],
    ["Statut", CALL_STATUS_LABELS[call.status]],
  ];

  return (
    <PageContainer>
      <Link href="/appels" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Mes appels
      </Link>
      <CallHeader
        id={call.id}
        startEditing={sp.renommer === "1"}
        initial={{ title: call.title, prospect_name: call.prospect_name ?? "", prospect_company: call.prospect_company ?? "" }}
      />

      {call.transcription_mode === "demo" && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 px-4 py-3 text-[13px] leading-relaxed text-warning">
          <FlaskConical className="mt-0.5 size-4 shrink-0" />
          <p>
            <strong>Appel de démonstration.</strong> La transcription et les suggestions ci-dessous ont été simulées : elles ne proviennent pas d&apos;une
            conversation réelle.
          </p>
        </div>
      )}

      <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <CallTabs segments={segments ?? []} suggestions={suggestions ?? []} live={call.status === "live"} />
        </div>
        <aside className="grid content-start gap-6">
          {call.transcription_mode !== "demo" && call.status !== "live" && (
            <Section title="Résultat commercial" description="Il alimente ton taux de closing et ton chiffre d'affaires signé.">
              <OutcomePicker callId={call.id} initial={(call.outcome as CallOutcome | null) ?? null} initialAmount={call.outcome_amount === null ? null : Number(call.outcome_amount)} />
            </Section>
          )}
          <Section title="Informations">
            <dl className="grid gap-3 text-[13.5px]">
              {meta.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            {call.call_preparations?.objective && (
              <div className="mt-4 rounded-xl bg-secondary/60 p-3 text-[13px]">
                <p className="font-semibold">Objectif préparé</p>
                <p className="mt-0.5 text-muted-foreground">{call.call_preparations.objective}</p>
              </div>
            )}
          </Section>
          <Section title="Analyse de l'appel" actions={<SoonBadge />}>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              Après chaque rendez-vous, SwayCall analysera la conversation pour t&apos;aider à progresser. Ces analyses ne sont pas encore disponibles.
            </p>
            <ul className="mt-4 grid gap-1.5">
              {FUTURE_ANALYSIS.map((a) => (
                <li key={a} className="flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-[13px] font-medium text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-brand-300" /> {a}
                </li>
              ))}
            </ul>
          </Section>
        </aside>
      </div>
    </PageContainer>
  );
}
