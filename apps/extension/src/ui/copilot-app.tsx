import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AUDIO_SOURCE_LABELS, SUGGESTION_KINDS } from "@swaycall/shared";
import { ArrowDown, ArrowLeft, ArrowRight, ChevronDown, CircleAlert, ExternalLink, Info, Link2, LogOut, Mic, Pin, Play, ShieldCheck, ThumbsDown, ThumbsUp, Video, X, Zap } from "lucide-react";
import type { UiCommand } from "@/lib/messages";
import { safeChrome } from "@/lib/ext-context";
import type { AppState, UiSegment } from "@/lib/state";
import { CueBadge, KIND_STYLE, Orb, PinButton, Rich, cn, useFreshCue } from "./components";
import { copilotStatus } from "./status";

type Surface = "overlay" | "sidepanel" | "popup";

/** Derniers réglages de démarrage (préférence d'interface, chrome.storage.local). */
const LAST_START_KEY = "lastStart";
interface LastStart {
  copilot: string;
  offer: string;
  mode: "live" | "demo";
}

interface Props {
  surface: Surface;
  state: AppState;
  send: (cmd: UiCommand) => void;
  /** Onglet ciblé (onglet Meet courant). */
  tabId: number | null;
  /** true si l'onglet ciblé est une réunion Google Meet. */
  inMeeting: boolean;
}

/**
 * Contenu du copilote, identique dans l'overlay, le panneau latéral et le popup.
 * Toutes les données viennent du service worker : changer de surface ne relance rien.
 */
export function CopilotApp({ surface, state, send, tabId, inMeeting }: Props) {
  const { auth, call } = state;
  const [dismissedEnded, setDismissedEnded] = useState<string | null>(null);

  if (auth.status === "loading") {
    return (
      <Center>
        <Orb size={40} state="idle" />
        <p className="mt-3 text-[13px] text-[var(--muted-foreground)]">Chargement…</p>
      </Center>
    );
  }

  if (auth.status === "signed_out") {
    return (
      <Center>
        <Orb size={52} />
        <h2 className="mt-5 text-[17px] font-extrabold tracking-tight">Connecte ton compte SwayCall</h2>
        <p className="mt-1.5 max-w-[280px] text-[13px] leading-relaxed text-[var(--muted-foreground)]">
          L&apos;extension utilisera tes profils de copilote, tes offres et tes préparations d&apos;appel.
        </p>
        <button className="sc-btn-primary mt-5" onClick={() => send({ type: "pair" })}>
          <Link2 className="size-4" /> {auth.pairing ? "Relancer la connexion" : "Connecter mon compte"}
        </button>
        {auth.pairing && <p className="mt-3 text-[12px] text-[var(--muted-foreground)]">Termine l&apos;association dans l&apos;onglet SwayCall qui vient de s&apos;ouvrir.</p>}
        {auth.error && <p className="mt-3 text-[12px] text-[var(--destructive)]">{auth.error}</p>}
      </Center>
    );
  }

  if (call && (call.phase === "starting" || call.phase === "ending")) {
    return (
      <Center>
        <Orb size={48} state="live" />
        <p className="mt-4 text-[14px] font-semibold">{call.phase === "starting" ? "Démarrage du copilote…" : "Enregistrement de l'appel…"}</p>
      </Center>
    );
  }

  if (call && call.phase === "live") return <LiveView surface={surface} state={state} send={send} />;

  if (call && call.phase === "ended" && dismissedEnded !== call.id) {
    return (
      <Center>
        <Orb size={44} state="idle" />
        <h2 className="mt-4 text-[17px] font-extrabold tracking-tight">Appel terminé</h2>
        <p className="mt-1.5 text-[13px] text-[var(--muted-foreground)]">
          {state.segments.filter((s) => s.final).length} échanges transcrits et {state.suggestions.length} suggestions enregistrés dans ton espace.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button className="sc-btn-primary" onClick={() => send({ type: "openApp", path: `/appels/${call.id}` })}>
            Voir l&apos;appel <ExternalLink className="size-3.5" />
          </button>
          <button className="sc-btn-ghost" onClick={() => setDismissedEnded(call.id)}>
            Nouvel appel
          </button>
        </div>
      </Center>
    );
  }

  return <StartFlow surface={surface} state={state} send={send} tabId={tabId} inMeeting={inMeeting} errorMessage={call?.phase === "error" ? call.error : null} />;
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col items-center justify-center px-6 py-8 text-center">{children}</div>;
}

// -----------------------------------------------------------------------------------------
// Préparation + consentement
// -----------------------------------------------------------------------------------------
function StartFlow({ surface, state, send, tabId, inMeeting, errorMessage }: Props & { errorMessage: string | null }) {
  const ctx = state.context;
  const auth = state.auth.status === "signed_in" ? state.auth : null;
  const realAvailable = auth?.transcription === "openai";
  const defaultCopilot = ctx?.copilots.find((c) => c.is_default)?.id ?? "";
  const [step, setStep] = useState<"setup" | "consent">("setup");
  const [prep, setPrep] = useState("");
  const [copilot, setCopilot] = useState(defaultCopilot);
  const [offer, setOffer] = useState("");
  const [prospect, setProspect] = useState("");
  const [mode, setMode] = useState<"live" | "demo">(realAvailable ? "live" : "demo");
  const [agreed, setAgreed] = useState(false);
  const [last, setLast] = useState<LastStart | null>(null);
  useEffect(() => {
    void safeChrome(() => chrome.storage.local.get(LAST_START_KEY)).then((r) => setLast((r?.[LAST_START_KEY] as LastStart | undefined) ?? null));
  }, []);

  const startWith = (o: { mode: "live" | "demo"; prep: string; copilot: string; offer: string; prospect: string }) => {
    if (tabId == null) return;
    // Seuls des identifiants de réglages sont gardés localement, comme préférence d'interface.
    // Vue par défaut : le prompteur en haut de la réunion ; le panneau latéral reste au choix.
    void safeChrome(() => chrome.storage.local.set({ [LAST_START_KEY]: { copilot: o.copilot, offer: o.offer, mode: o.mode } satisfies LastStart }));
    send({
      type: "start",
      options: {
        tabId,
        mode: o.mode,
        preparationId: o.prep || null,
        copilotProfileId: o.copilot || null,
        offerId: o.offer || null,
        prospectName: o.prospect.trim() || null,
        consentAcknowledged: true,
      },
    });
  };
  // Démarrage rapide : derniers réglages (ou copilote par défaut). En écoute réelle, l'écran de consentement reste obligatoire.
  const quick = {
    copilot: last?.copilot && ctx?.copilots.some((c) => c.id === last.copilot) ? last.copilot : defaultCopilot,
    offer: last?.offer && ctx?.offers.some((o) => o.id === last.offer) ? last.offer : "",
    mode: (realAvailable && (last?.mode ?? "live") === "live" ? "live" : "demo") as "live" | "demo",
  };
  const quickLabel = [ctx?.copilots.find((c) => c.id === quick.copilot)?.name, ctx?.offers.find((o) => o.id === quick.offer)?.name, quick.mode === "live" ? "écoute réelle" : "démonstration"]
    .filter(Boolean)
    .join(" · ");
  const quickStart = () => {
    setPrep("");
    setCopilot(quick.copilot);
    setOffer(quick.offer);
    setMode(quick.mode);
    if (quick.mode === "demo") startWith({ ...quick, prep: "", prospect: "" });
    else setStep("consent");
  };

  useEffect(() => setCopilot((c) => c || defaultCopilot), [defaultCopilot]);
  useEffect(() => setMode(realAvailable ? "live" : "demo"), [realAvailable]);
  // Une préparation pré-remplit le copilote et l'offre associés.
  useEffect(() => {
    const p = ctx?.preparations.find((x) => x.id === prep);
    if (p?.copilot_profile_id) setCopilot(p.copilot_profile_id);
    if (p?.offer_id) setOffer(p.offer_id);
  }, [prep, ctx]);

  if (!inMeeting || tabId == null) {
    return (
      <Center>
        <span className="grid size-12 place-items-center rounded-2xl bg-[var(--brand-50)] text-[var(--brand-600)]">
          <Video className="size-6" />
        </span>
        <h2 className="mt-4 text-[16px] font-extrabold tracking-tight">Rejoins une réunion Google Meet</h2>
        <p className="mt-1.5 max-w-[280px] text-[13px] leading-relaxed text-[var(--muted-foreground)]">
          Le copilote se lance depuis l&apos;onglet de ta réunion. Teams et Zoom arriveront plus tard.
        </p>
        <button className="sc-btn-ghost mt-4" onClick={() => void chrome.tabs?.create?.({ url: "https://meet.google.com/" })} hidden={surface === "overlay"}>
          Ouvrir Google Meet <ExternalLink className="size-3.5" />
        </button>
        {auth && <AccountLine name={auth.firstName ?? auth.email ?? ""} onSignOut={() => send({ type: "signOut" })} />}
      </Center>
    );
  }

  if (step === "consent") {
    return (
      <div className="sc-in flex flex-1 flex-col gap-4 p-4">
        <button className="inline-flex w-fit items-center gap-1 text-[12.5px] font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)]" onClick={() => setStep("setup")}>
          <ArrowLeft className="size-3.5" /> Retour
        </button>
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--brand-50)] text-[var(--brand-600)]">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <h2 className="text-[16px] font-extrabold tracking-tight">Avant de démarrer</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted-foreground)]">
              {mode === "live"
                ? "SwayCall va transcrire ta voix (micro) et celle de tes interlocuteurs (audio de l'onglet) pendant ce rendez-vous. Aucun audio n'est enregistré : seule la transcription est sauvegardée dans ton espace."
                : "Mode démonstration : rien n'est capté. Une conversation simulée te montre le fonctionnement du copilote."}
            </p>
          </div>
        </div>
        {mode === "live" && (
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border bg-white p-3.5 text-[13px] leading-relaxed">
            <input type="checkbox" className="mt-0.5 size-4 accent-[var(--brand-600)]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>
              <strong>J&apos;ai informé tous les participants</strong> que la conversation est transcrite par un assistant et ils ont donné leur accord explicite.
            </span>
          </label>
        )}
        {mode === "live" && state.micPermission !== "granted" && (
          <div className="flex items-start gap-2 rounded-xl bg-[var(--secondary)] p-3 text-[12.5px] text-[var(--secondary-foreground)]">
            <Mic className="mt-0.5 size-4 shrink-0" />
            <span>
              Pour transcrire ta voix, Chrome doit autoriser le micro pour SwayCall.{" "}
              <button className="font-semibold text-[var(--brand-700)] underline" onClick={() => send({ type: "openMicPermission" })}>
                Autoriser le micro
              </button>
            </span>
          </div>
        )}
        <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-[var(--muted-foreground)]">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          Écran provisoire pendant la bêta. Il ne constitue pas une garantie de conformité juridique : tu restes responsable d&apos;obtenir le consentement des participants.
        </p>
        <div className="mt-auto">
          <button
            className="sc-btn-primary w-full"
            disabled={mode === "live" && !agreed}
            onClick={() => startWith({ mode, prep, copilot, offer, prospect })}
          >
            {mode === "live" ? "Démarrer l'écoute" : "Lancer la démonstration"} <ArrowRight className="size-4" />
          </button>
          {surface === "overlay" && mode === "live" && (
            <p className="mt-2 text-center text-[11.5px] text-[var(--muted-foreground)]">Si Chrome bloque la capture, démarre depuis l&apos;icône SwayCall ou avec Alt+Maj+S.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="sc-in flex flex-1 flex-col gap-3.5 p-4">
      <div className="flex items-center gap-3">
        <Orb size={34} />
        <div className="min-w-0">
          <h2 className="text-[16px] font-extrabold tracking-tight">Prêt pour ton rendez-vous{auth?.firstName ? `, ${auth.firstName}` : ""} ?</h2>
          <p className="text-[12.5px] text-[var(--muted-foreground)]">Tout est facultatif : choisis ce qui t&apos;aide.</p>
        </div>
      </div>
      <button className="sc-quick sc-in" onClick={quickStart} title={quick.mode === "live" ? "Passe directement à l'écran de consentement" : "Lance la démonstration tout de suite"}>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-white">
          <Zap className="size-4" />
        </span>
        <span className="min-w-0 flex-1 text-left">
          <span className="block text-[13.5px] font-bold">Démarrage rapide</span>
          <span className="block truncate text-[12px] text-[var(--muted-foreground)]">{quickLabel}</span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-[var(--brand-700)]" />
      </button>
      {errorMessage && (
        <p className="flex items-start gap-2 rounded-xl bg-[#fdecee] p-3 text-[12.5px] text-[var(--destructive)]">
          <CircleAlert className="mt-0.5 size-4 shrink-0" /> {errorMessage}
        </p>
      )}
      <Field label="Préparation d'appel">
        <select className="sc-select" value={prep} onChange={(e) => setPrep(e.target.value)}>
          <option value="">Aucune</option>
          {ctx?.preparations.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title || [p.prospect_name, p.prospect_company].filter(Boolean).join(" · ") || "Préparation sans titre"}
            </option>
          ))}
        </select>
      </Field>
      {!prep && (
        <Field label="Prospect (facultatif)">
          <input className="sc-select" placeholder="Nom ou entreprise du prospect" maxLength={160} value={prospect} onChange={(e) => setProspect(e.target.value)} />
        </Field>
      )}
      <Field label="Profil de copilote">
        <select className="sc-select" value={copilot} onChange={(e) => setCopilot(e.target.value)}>
          <option value="">{ctx?.copilots.length ? "Aucun" : "Aucun profil créé"}</option>
          {ctx?.copilots.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.is_default ? " (par défaut)" : ""}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Offre présentée">
        <select className="sc-select" value={offer} onChange={(e) => setOffer(e.target.value)}>
          <option value="">Aucune</option>
          {ctx?.offers.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-1 rounded-full bg-[var(--secondary)] p-1">
        <ModeButton active={mode === "live"} disabled={!realAvailable} onClick={() => setMode("live")}>
          Écoute réelle
        </ModeButton>
        <ModeButton active={mode === "demo"} onClick={() => setMode("demo")}>
          Démonstration
        </ModeButton>
      </div>
      {!realAvailable && (
        <p className="text-[11.5px] leading-relaxed text-[var(--muted-foreground)]">
          La transcription réelle n&apos;est pas encore configurée sur ce serveur (aucun service de transcription). Le mode démonstration simule une conversation.
        </p>
      )}
      <div className="mt-auto flex items-center gap-2">
        <button className="sc-btn-primary flex-1" onClick={() => setStep("consent")}>
          Continuer <ArrowRight className="size-4" />
        </button>
      </div>
      {auth && <AccountLine name={auth.firstName ?? auth.email ?? ""} onSignOut={() => send({ type: "signOut" })} />}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[12px] font-semibold text-[var(--secondary-foreground)]">{label}</span>
      {children}
    </label>
  );
}

function ModeButton({ active, disabled, onClick, children }: { active: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={cn("h-8 rounded-full text-[12.5px] font-semibold transition-colors", active ? "bg-white text-[var(--foreground)] shadow-sm" : "text-[var(--muted-foreground)]")}
    >
      {children}
    </button>
  );
}

function AccountLine({ name, onSignOut }: { name: string; onSignOut: () => void }) {
  return (
    <div className="mt-2 flex items-center justify-between gap-2 border-t pt-3 text-[12px] text-[var(--muted-foreground)]">
      <span className="truncate">Connecté : {name}</span>
      <button className="inline-flex items-center gap-1 font-semibold hover:text-[var(--foreground)]" onClick={onSignOut}>
        <LogOut className="size-3.5" /> Déconnecter
      </button>
    </div>
  );
}

// -----------------------------------------------------------------------------------------
// Appel en cours : espace de consultation (suggestions et transcription), sans centre de commande.
// Les actions vivent dans la barre du prompteur et dans le menu à trois points.
// -----------------------------------------------------------------------------------------
type LiveSuggestion = AppState["suggestions"][number];

function LiveView({ state, send }: { surface: Surface; state: AppState; send: (cmd: UiCommand) => void }) {
  const call = state.call!;
  const [tab, setTab] = useState<"suggestions" | "transcript">("suggestions");
  // Nombre de suggestions arrivées pendant la lecture de la transcription : la seule fois où un compteur aide.
  const [seenCount, setSeenCount] = useState(state.suggestions.length);
  useEffect(() => {
    if (tab === "suggestions") setSeenCount(state.suggestions.length);
  }, [tab, state.suggestions.length]);
  const unseen = Math.max(0, state.suggestions.length - seenCount);
  const status = copilotStatus(state);
  const [dismissedIssue, setDismissedIssue] = useState<string | null>(null);
  const issue = status && (status.tone === "error" || status.action) ? (status.tone === "error" ? (call.error ?? status.tip) : status.tip) : call.notice;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="sc-tabs" role="tablist" aria-label="Contenu de l'appel">
        <button className="sc-tab" role="tab" aria-selected={tab === "suggestions"} onClick={() => setTab("suggestions")}>
          Suggestions
          {unseen > 0 && (
            <span className="sc-badge" aria-label={`${unseen} nouvelle${unseen > 1 ? "s" : ""}`}>
              {unseen}
            </span>
          )}
        </button>
        <button className="sc-tab" role="tab" aria-selected={tab === "transcript"} onClick={() => setTab("transcript")}>
          Transcription
        </button>
      </div>
      {issue && dismissedIssue !== issue && (
        <div className="mx-3 mt-3 flex items-start gap-2 rounded-xl bg-[var(--secondary)] p-2.5 text-[12.5px] leading-relaxed text-[var(--secondary-foreground)]" role="alert">
          <CircleAlert className={cn("mt-0.5 size-3.5 shrink-0", status?.tone === "error" && "text-[var(--destructive)]")} />
          <span className="min-w-0 flex-1">
            {issue}{" "}
            {status?.action === "micPermission" && (
              <button className="font-semibold text-[var(--brand-700)] underline" onClick={() => send({ type: "openMicPermission" })}>
                Autoriser le micro
              </button>
            )}
          </span>
          <button className="sc-icon-btn !size-6" onClick={() => setDismissedIssue(issue)} aria-label="Masquer ce message">
            <X className="size-3.5" />
          </button>
        </div>
      )}
      {tab === "suggestions" ? <SuggestionsTab state={state} send={send} /> : <Transcript segments={state.segments} />}
    </div>
  );
}

function SuggestionsTab({ state, send }: { state: AppState; send: (cmd: UiCommand) => void }) {
  const call = state.call!;
  const cue = useFreshCue(call.phase === "live" && !call.paused ? state.cue : null);
  const latest = state.suggestions.at(-1);
  const pinned = useMemo(() => state.suggestions.filter((s) => s.pinned && s.clientId !== latest?.clientId).reverse(), [state.suggestions, latest?.clientId]);
  const older = useMemo(() => state.suggestions.filter((s) => !s.pinned && s.clientId !== latest?.clientId).reverse(), [state.suggestions, latest?.clientId]);
  const [open, setOpen] = useState<string | null>(null);
  const pin = (s: LiveSuggestion) => (v: boolean) => send({ type: "pin", clientId: s.clientId, pinned: v });

  return (
    <div className="sc-scroll min-h-0 flex-1 overflow-y-auto px-3 py-3">
      {/* Le repère n'est plus utile une fois la suggestion correspondante arrivée. */}
      {cue && cue.label !== latest?.title && <CueBadge label={cue.label} className="mb-2.5" />}
      {state.helpPending && (
        <div className="mb-2.5 flex items-center gap-2.5 rounded-xl bg-[var(--secondary)] px-3 py-2.5 text-[12.5px] font-semibold text-[var(--secondary-foreground)]" role="status">
          <span className="sc-shimmer !w-16" aria-hidden="true" /> Je prépare une réponse…
        </div>
      )}
      {!latest ? (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <p className="text-[13px] font-semibold">{call.paused ? "Écoute en pause" : "Rien à signaler pour l'instant"}</p>
          <p className="mt-1 max-w-[260px] text-[12.5px] leading-relaxed text-[var(--muted-foreground)]">
            {call.paused ? "Reprends l'écoute pour recevoir des suggestions." : "Les suggestions apparaissent ici quand elles peuvent t'aider."}
          </p>
          {call.paused && (
            <button className="sc-btn-ghost mt-4 !h-8" onClick={() => send({ type: "pause", paused: false })}>
              <Play className="size-3.5" /> Reprendre
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="sc-section-label">Suggestion actuelle</p>
          <NowCard key={latest.clientId} s={latest} onPin={pin(latest)} onFeedback={(value) => send({ type: "feedback", clientId: latest.clientId, value })} />
          {pinned.length > 0 && (
            <>
              <p className="sc-section-label flex items-center gap-1.5">
                <Pin className="size-3" /> Épinglées
              </p>
              {pinned.map((s) => (
                <SuggestionRow key={s.clientId} s={s} open={open === s.clientId} onToggle={() => setOpen(open === s.clientId ? null : s.clientId)} onPin={pin(s)} />
              ))}
            </>
          )}
          {older.length > 0 && (
            <>
              <p className="sc-section-label">Précédentes</p>
              {older.map((s) => (
                <SuggestionRow key={s.clientId} s={s} open={open === s.clientId} onToggle={() => setOpen(open === s.clientId ? null : s.clientId)} onPin={pin(s)} />
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}

function KindLabel({ s }: { s: LiveSuggestion }) {
  const short = SUGGESTION_KINDS[s.kind].short;
  return (
    <span className="flex min-w-0 items-center gap-2 text-[12px] text-[var(--muted-foreground)]">
      <span className="sc-kind" style={{ ["--kind" as string]: KIND_STYLE[s.kind].color }}>
        <span className="sc-kind-dot" aria-hidden="true" />
        {short}
      </span>
      {s.title.trim().toLowerCase() !== short.toLowerCase() && <span className="truncate">{s.title}</span>}
    </span>
  );
}

function SuggestionBody({ s }: { s: LiveSuggestion }) {
  return (
    <>
      {s.say ? (
        <p className="sc-pquote">
          <span className="sc-qmark" aria-hidden="true">
            «
          </span>
          <Rich text={s.say} />
          <span className="sc-qmark" aria-hidden="true">
            »
          </span>
        </p>
      ) : (
        <p className="sc-pquote">
          <Rich text={s.body} />
        </p>
      )}
      {(s.say || s.triggerText) && (
        <div className="mt-2 grid gap-1 text-[12.5px] leading-relaxed text-[var(--secondary-foreground)]">
          {s.say && (
            <p>
              <Rich text={s.body} />
            </p>
          )}
          {s.triggerText && (
            <p className="text-[var(--muted-foreground)]">
              <span className="font-semibold">Ton prospect :</span> « {s.triggerText} »
            </p>
          )}
        </div>
      )}
    </>
  );
}

function NowCard({ s, onPin, onFeedback }: { s: LiveSuggestion; onPin: (v: boolean) => void; onFeedback: (v: "useful" | "not_useful") => void }) {
  return (
    <article className="sc-now" data-fresh="true" aria-live="polite">
      <KindLabel s={s} />
      <SuggestionBody s={s} />
      <div className="mt-2 -mb-1 flex items-center gap-0.5 text-[var(--muted-foreground)]">
        <button
          className={cn("sc-icon-btn", s.feedback === "useful" && "!bg-[var(--brand-50)] !text-[var(--brand-700)]")}
          onClick={() => onFeedback("useful")}
          aria-pressed={s.feedback === "useful"}
          aria-label="Suggestion utile"
          data-tip="Utile"
          data-tip-align="start"
        >
          <ThumbsUp className="size-3.5" />
        </button>
        <button
          className={cn("sc-icon-btn", s.feedback === "not_useful" && "!bg-[var(--secondary)] !text-[var(--foreground)]")}
          onClick={() => onFeedback("not_useful")}
          aria-pressed={s.feedback === "not_useful"}
          aria-label="Suggestion pas utile"
          data-tip="Pas utile"
          data-tip-align="start"
        >
          <ThumbsDown className="size-3.5" />
        </button>
        <span className="ml-auto">
          <PinButton pinned={s.pinned} onPin={onPin} />
        </span>
      </div>
    </article>
  );
}

function SuggestionRow({ s, open, onToggle, onPin }: { s: LiveSuggestion; open: boolean; onToggle: () => void; onPin: (v: boolean) => void }) {
  const preview = (s.say ?? s.body).replace(/\*\*/g, "");
  return (
    <div className="mb-0.5">
      <button className="sc-row" onClick={onToggle} aria-expanded={open}>
        <span className="min-w-0 flex-1">
          <KindLabel s={s} />
          {!open && <span className="mt-0.5 block truncate text-[13px] text-[var(--foreground)]">{preview}</span>}
        </span>
        <ChevronDown className={cn("mt-0.5 size-4 shrink-0 text-[var(--muted-foreground)] transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="sc-row-detail sc-fade !pl-3">
          <div className="[&_.sc-pquote]:!mt-0 [&_.sc-pquote]:[--q-size:14.5px]">
            <SuggestionBody s={s} />
          </div>
          <div className="mt-1 flex justify-end">
            <PinButton pinned={s.pinned} onPin={onPin} />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Transcription : lignes compactes regroupées par interlocuteur. Le défilement suit la conversation
 * tant que tu es en bas ; si tu remontes lire, il ne te ramène pas en bas (un bouton le propose).
 */
function Transcript({ segments }: { segments: AppState["segments"] }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const stick = useRef(true);
  const [behind, setBehind] = useState(false);
  const turns = useMemo(() => {
    const out: { id: string; source: UiSegment["source"]; parts: UiSegment[] }[] = [];
    for (const s of segments) {
      const last = out.at(-1);
      if (last && last.source === s.source) last.parts.push(s);
      else out.push({ id: s.id, source: s.source, parts: [s] });
    }
    return out;
  }, [segments]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (stick.current) el.scrollTop = el.scrollHeight;
    else setBehind(true);
  }, [segments]);
  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    if (stick.current) setBehind(false);
  };
  const toBottom = () => {
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    stick.current = true;
    setBehind(false);
  };

  return (
    <div ref={ref} onScroll={onScroll} className="sc-scroll relative min-h-0 flex-1 overflow-y-auto px-4 py-3">
      {segments.length === 0 ? (
        <p className="py-12 text-center text-[12.5px] text-[var(--muted-foreground)]">La transcription s&apos;affiche ici en direct.</p>
      ) : (
        <div className="grid gap-1.5">
          {turns.map((t) => (
            <div key={t.id} className="sc-turn" data-source={t.source}>
              <span className="sc-turn-who">{AUDIO_SOURCE_LABELS[t.source]}</span>
              <p>
                {t.parts.map((p, i) => (
                  <span key={p.id} className={cn(!p.final && "text-[var(--muted-foreground)]")}>
                    {i > 0 && " "}
                    {p.text}
                  </span>
                ))}
              </p>
            </div>
          ))}
        </div>
      )}
      {behind && (
        <button className="sc-jump" onClick={toBottom}>
          <ArrowDown className="size-3.5" /> Derniers échanges
        </button>
      )}
    </div>
  );
}
