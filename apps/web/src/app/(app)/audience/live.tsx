import { Eye, MousePointerClick, UserPlus } from "lucide-react";
import { logError } from "@/lib/server/log";
import type { createAdminClient } from "@/lib/supabase/admin";
import { Section } from "@/components/app/page";

/** Un visiteur est présent si sa page a envoyé un signal depuis moins de 45 s (signal toutes les 20 s). */
const PRESENCE_WINDOW_S = 45;
/** Actions mises en avant dans le fil : celles des 5 dernières minutes. */
const RECENT_MIN = 5;
const FEED_SIZE = 15;

interface LiveEvent {
  id: number;
  created_at: string;
  kind: "view" | "click" | "signup";
  path: string;
  label: string | null;
  zone: string | null;
  visitor: string;
  source: string | null;
  device: string | null;
}

const KIND = {
  view: { icon: Eye, verb: "a ouvert" },
  click: { icon: MousePointerClick, verb: "a cliqué sur" },
  signup: { icon: UserPlus, verb: "a rejoint la liste d'attente" },
} as const;

const PAGES: Record<string, string> = { "/": "l'accueil", "/en": "l'accueil (anglais)", "/liste-attente": "la page d'inscription" };
const pageName = (path: string) => PAGES[path] ?? path;

interface Presence {
  visitor: string;
  path: string;
  source: string | null;
  device: string | null;
  first_seen: string;
}

function since(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return `depuis ${s} s`;
  return `depuis ${Math.floor(s / 60)} min`;
}
const timeFmt = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Paris" });

function describe(e: LiveEvent) {
  if (e.kind === "click") return `${KIND.click.verb} « ${e.label ?? "un bouton"} »`;
  if (e.kind === "signup") return KIND.signup.verb;
  return `${KIND.view.verb} ${pageName(e.path)}`;
}

/** Visiteurs présents et dernières actions. Les empreintes servent seulement à regrouper, jamais affichées. */
export async function LiveSection({ admin, now }: { admin: ReturnType<typeof createAdminClient>; now: number }) {
  const [activeRes, feedRes] = await Promise.all([
    admin
      .from("site_presence")
      .select("visitor, path, source, device, first_seen")
      .gte("last_seen", new Date(now - PRESENCE_WINDOW_S * 1000).toISOString())
      .order("first_seen", { ascending: true })
      .limit(200),
    admin
      .from("site_events")
      .select("id, created_at, kind, path, label, zone, visitor, source, device")
      .order("created_at", { ascending: false })
      .limit(FEED_SIZE),
  ]);
  if (activeRes.error) logError("audience.direct", activeRes.error);
  if (feedRes.error) logError("audience.fil", feedRes.error);
  if (activeRes.error || feedRes.error) {
    return (
      <Section title="En direct">
        <p className="text-[13.5px] text-muted-foreground">Le direct n&apos;a pas pu être chargé. Nouvel essai dans quelques secondes.</p>
      </Section>
    );
  }

  const present = (activeRes.data ?? []) as Presence[];
  const active = present.length;
  const feed = (feedRes.data ?? []) as LiveEvent[];
  // Numéro court par visiteur, dans l'ordre d'apparition, pour suivre un parcours sans exposer l'empreinte.
  const numbers = new Map<string, number>();
  for (const e of [...feed].reverse()) if (!numbers.has(e.visitor)) numbers.set(e.visitor, numbers.size + 1);
  for (const p of present) if (!numbers.has(p.visitor)) numbers.set(p.visitor, numbers.size + 1);

  return (
    <Section title="En direct" description="Les visiteurs qui ont une page du site ouverte en ce moment. Mis à jour toutes les 5 secondes.">
      <div className="grid gap-6 @3xl:grid-cols-[240px_1fr]">
        <div className="self-start rounded-2xl border bg-card p-5">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground">
            <span aria-hidden="true" className="relative flex size-2.5">
              {active > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-500 opacity-60" />}
              <span className={active > 0 ? "relative inline-flex size-2.5 rounded-full bg-brand-600" : "relative inline-flex size-2.5 rounded-full bg-muted-foreground/40"} />
            </span>
            Sur le site
          </p>
          <p className="mt-2 text-[40px] leading-none font-extrabold tracking-tight tabular-nums">{active}</p>
          <p className="mt-2 text-[12.5px] text-muted-foreground">{active === 0 ? "Personne en ce moment" : active === 1 ? "visiteur en ce moment" : "visiteurs en ce moment"}</p>
          {present.length > 0 && (
            <ul aria-label="Visiteurs présents" className="mt-4 grid gap-2.5 border-t pt-4 text-[12.5px]">
              {present.map((p) => (
                <li key={p.visitor}>
                  <span className="font-semibold">Visiteur {numbers.get(p.visitor)}</span> sur {pageName(p.path)}
                  <span className="block text-muted-foreground">
                    {[p.source ?? "Accès direct", p.device, since(p.first_seen, now)].filter(Boolean).join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {feed.length === 0 ? (
          <p className="text-[13.5px] text-muted-foreground">Aucune action enregistrée pour l&apos;instant.</p>
        ) : (
          <ol aria-label="Dernières actions" className="divide-y text-[13.5px]">
            {feed.map((e) => {
              const Icon = KIND[e.kind].icon;
              const recent = Date.parse(e.created_at) >= now - RECENT_MIN * 60_000;
              return (
                <li key={e.id} className="flex items-start gap-3 py-2.5">
                  <Icon aria-hidden="true" className={recent ? "mt-0.5 size-4 shrink-0 text-brand-600" : "mt-0.5 size-4 shrink-0 text-muted-foreground"} />
                  <div className="min-w-0 flex-1">
                    <p className="break-words">
                      <span className="font-semibold">Visiteur {numbers.get(e.visitor)}</span> {describe(e)}
                    </p>
                    <p className="text-[12.5px] text-muted-foreground">
                      {[e.zone, e.source ?? "Accès direct", e.device].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <time dateTime={e.created_at} className="shrink-0 text-[12.5px] text-muted-foreground tabular-nums">
                    {timeFmt.format(new Date(e.created_at))}
                  </time>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Section>
  );
}
