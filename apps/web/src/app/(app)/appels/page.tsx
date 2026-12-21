import type { Metadata } from "next";
import Link from "next/link";
import { PhoneCall, Search } from "lucide-react";
import { CALL_STATUS_LABELS, MEETING_TYPES } from "@swaycall/shared";
import { requireAppContext } from "@/lib/server/session";
import { EmptyState, PageContainer, PageHeader } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import { callChip, type CallInput, type CallRow } from "../accueil/home-rules";
import { CallFilters } from "./filters";

export const metadata: Metadata = { title: "Mes appels" };

const STATUSES = ["live", "completed", "interrupted", "failed"] as const;

// Mêmes teintes que « Derniers appels » sur l'accueil.
const CHIP_TONES: Record<NonNullable<CallRow["chip"]>["tone"], string> = {
  won: "bg-[#e4f4ea] text-brand-700",
  open: "bg-[#e8f0fb] text-[#3a5c9c]",
  todo: "bg-[#fcefe3] text-[#8a4b12]",
  lost: "bg-[#fbeae6] text-[#a1361f]",
  muted: "bg-secondary text-muted-foreground",
};

function CallResult({ call }: { call: Pick<CallInput, "outcome" | "status" | "transcription_mode"> }) {
  const chip = callChip(call) ?? { label: CALL_STATUS_LABELS[call.status], tone: "muted" as const };
  // Un essai peut porter un résultat : il reste signalé comme démonstration.
  const chips = call.outcome && call.transcription_mode === "demo" ? [{ label: "Démo", tone: "muted" as const }, chip] : [chip];
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
      {chips.map((c) => (
        <span key={c.label} className={cn("rounded-md px-2 py-1 text-[13px] font-semibold whitespace-nowrap", CHIP_TONES[c.tone])}>
          {c.label}
        </span>
      ))}
    </span>
  );
}

export default async function CallsPage({ searchParams }: PageProps<"/appels">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const status = typeof sp.statut === "string" && (STATUSES as readonly string[]).includes(sp.statut) ? sp.statut : "";
  const offer = typeof sp.offre === "string" ? sp.offre : "";
  const meeting = typeof sp.type === "string" ? sp.type.slice(0, 60) : "";

  const { supabase } = await requireAppContext();
  let query = supabase
    .from("calls")
    .select("id, title, prospect_name, prospect_company, started_at, duration_seconds, status, meeting_type, transcription_mode, outcome, offers(name), copilot_profiles(name)")
    .order("started_at", { ascending: false })
    .limit(200);
  if (q) {
    const safe = q.replace(/[%_,()\\]/g, " ");
    query = query.or(`title.ilike.%${safe}%,prospect_name.ilike.%${safe}%,prospect_company.ilike.%${safe}%`);
  }
  if (status) query = query.eq("status", status as (typeof STATUSES)[number]);
  if (offer && /^[0-9a-f-]{36}$/i.test(offer)) query = query.eq("offer_id", offer);
  if (meeting) query = query.eq("meeting_type", meeting);

  const [{ data: calls }, { count: total }, { data: offers }] = await Promise.all([
    query,
    supabase.from("calls").select("id", { count: "exact", head: true }),
    supabase.from("offers").select("id, name").order("name"),
  ]);
  const filtered = Boolean(q || status || offer || meeting);

  return (
    <PageContainer>
      <PageHeader title="Mes appels" description="Retrouve tes rendez-vous réalisés avec SwayCall et leurs transcriptions." />
      {(total ?? 0) === 0 ? (
        <EmptyState
          icon={PhoneCall}
          title="Aucun appel pour l'instant"
          description="Tes appels apparaîtront ici dès que tu auras utilisé ton copilote pendant un rendez-vous Google Meet."
          action={
            <Button asChild variant="outline">
              <Link href="/extension">Configurer l&apos;extension</Link>
            </Button>
          }
        />
      ) : (
        <>
          <CallFilters q={q} status={status} offer={offer} meeting={meeting} offers={offers ?? []} />
          {!calls || calls.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card/60 px-6 py-12 text-center">
              <Search className="size-6 text-muted-foreground" />
              <p className="mt-3 text-[15px] font-bold">Aucun appel ne correspond</p>
              <p className="mt-1 text-sm text-muted-foreground">{filtered ? "Modifie ta recherche ou tes filtres." : ""}</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
              <table className="w-full text-left text-[14px]">
                <thead className="border-b bg-secondary/40 text-[12px] font-bold tracking-wide text-muted-foreground uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3">Rendez-vous</th>
                    <th scope="col" className="hidden px-4 py-3 lg:table-cell">Offre · Copilote</th>
                    <th scope="col" className="px-4 py-3">Date</th>
                    <th scope="col" className="hidden px-4 py-3 sm:table-cell">Durée</th>
                    <th scope="col" className="px-5 py-3 text-right">Résultat</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {calls.map((c) => (
                    <tr key={c.id} className="group relative transition-colors hover:bg-secondary/40">
                      <td className="px-5 py-3.5">
                        <Link href={`/appels/${c.id}`} className="font-semibold outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset">
                          {c.title}
                        </Link>
                        <p className="text-[13px] text-muted-foreground">
                          {[c.prospect_name, c.prospect_company].filter(Boolean).join(" · ") || "Prospect non renseigné"}
                          {c.meeting_type && ` · ${MEETING_TYPES.find((m) => m.value === c.meeting_type)?.label ?? c.meeting_type}`}
                        </p>
                      </td>
                      <td className="hidden px-4 py-3.5 text-muted-foreground lg:table-cell">
                        {[c.offers?.name, c.copilot_profiles?.name].filter(Boolean).join(" · ") || "—"}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-muted-foreground">{formatDateTime(c.started_at)}</td>
                      <td className="hidden px-4 py-3.5 whitespace-nowrap text-muted-foreground tabular-nums sm:table-cell">{formatDuration(c.duration_seconds)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <CallResult call={{ ...c, outcome: c.outcome as CallInput["outcome"] }} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </PageContainer>
  );
}
