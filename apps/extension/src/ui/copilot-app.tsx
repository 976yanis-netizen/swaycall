import { useEffect, useMemo, useState } from "react";
import { AUDIO_SOURCE_LABELS, type TranscriptionStatus } from "@swaycall/shared";
import { ArrowLeft, ArrowRight, CircleAlert, ExternalLink, Info, LifeBuoy, Link2, LogOut, Mic, MicOff, MonitorSpeaker, Pause, Pin, Play, ShieldCheck, Sparkles, Square, Video, Zap } from "lucide-react";
import type { UiCommand } from "@/lib/messages";
import { openSidePanelNow } from "@/lib/side-panel";
import { safeChrome } from "@/lib/ext-context";
import type { AppState, CaptureState } from "@/lib/state";
import { CueBadge, Orb, Pill, SuggestionCard, cn, useFreshCue } from "./components";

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
    // Vue par défaut : panneau latéral à droite + prompteur en haut de la réunion.
    openSidePanelNow(surface, tabId);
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
// Appel en cours
// -----------------------------------------------------------------------------------------
const STATUS_LABEL: Partial<Record<TranscriptionStatus, string>> = {
  connecting: "connexion…",
  reconnecting: "reconnexion…",
  error: "interrompue",
  stopped: "arrêtée",
};

function CaptureBadge({ label, icon: Icon, state, status }: { label: string; icon: typeof Mic; state: CaptureState; status: TranscriptionStatus }) {
  const on = state === "on";
  const bad = state === "denied" || state === "error";
  const extra = on && status !== "live" ? STATUS_LABEL[status] : null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
        on ? "bg-[#fdecee] text-[#c42b3f]" : bad ? "bg-[#fff6e5] text-[#9a5b00]" : "bg-[var(--secondary)] text-[var(--muted-foreground)]",
      )}
      title={on ? `${label} capté` : bad ? `${label} indisponible` : `${label} inactif`}
    >
      {on && <span className="sc-pulse size-1.5 rounded-full bg-[#e0334a]" />}
      {bad ? <MicOff className="size-3" /> : <Icon className="size-3" />}
      {label}
      {extra && <span className="font-medium opacity-80">· {extra}</span>}
    </span>
  );
}

function LiveView({ surface, state, send }: { surface: Surface; state: AppState; send: (cmd: UiCommand) => void }) {
  const call = state.call!;
  const [tab, setTab] = useState<"suggestions" | "transcript">("suggestions");
  const cue = useFreshCue(state.call?.phase === "live" && !state.call.paused ? state.cue : null);
  const suggestions = useMemo(() => [...state.suggestions].reverse(), [state.suggestions]);
  const pinned = useMemo(() => state.suggestions.filter((s) => s.pinned), [state.suggestions]);
  const latestId = suggestions[0]?.clientId;
  const isDemo = call.transcription === "demo";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-1.5 px-4 pt-3">
        {isDemo ? (
          <Pill tone="warn">Démonstration · rien n&apos;est capté</Pill>
        ) : (
          <>
            <CaptureBadge label="Micro" icon={Mic} state={call.capture.mic} status={call.transcriptionStatus.user} />
            <CaptureBadge label="Onglet" icon={MonitorSpeaker} state={call.capture.tab} status={call.transcriptionStatus.prospect} />
          </>
        )}
        {call.suggestions === "openai" && <Pill tone="brand">Suggestions IA (expérimental)</Pill>}
        {call.paused && <Pill tone="muted">En pause</Pill>}
      </div>
      {(call.copilotName || call.offerName) && (
        <p className="flex items-center gap-1.5 px-4 pt-2 text-[12px] text-[var(--muted-foreground)]">
          <Sparkles className="size-3.5 text-[var(--brand-600)]" />
          <span className="truncate">{[call.copilotName, call.offerName].filter(Boolean).join(" · ")}</span>
        </p>
      )}
      {(call.notice || call.error) && (
        <div className="px-4 pt-2.5">
          <p className={cn("flex items-start gap-2 rounded-xl p-2.5 text-[12px] leading-relaxed", call.error ? "bg-[#fdecee] text-[var(--destructive)]" : "bg-[var(--secondary)] text-[var(--secondary-foreground)]")}>
            <Info className="mt-0.5 size-3.5 shrink-0" />
            <span>
              {call.error ?? call.notice}
              {state.micPermission === "denied" && !call.error && (
                <>
                  {" "}
                  <button className="font-semibold underline" onClick={() => send({ type: "openMicPermission" })}>
                    Autoriser le micro
                  </button>
                </>
              )}
            </span>
          </p>
        </div>
      )}
      <div className="mx-4 mt-3 grid grid-cols-2 gap-1 rounded-full bg-[var(--secondary)] p-1">
        <ModeButton active={tab === "suggestions"} onClick={() => setTab("suggestions")}>
          Suggestions {state.suggestions.length > 0 && `(${state.suggestions.length})`}
        </ModeButton>
        <ModeButton active={tab === "transcript"} onClick={() => setTab("transcript")}>
          Transcription
        </ModeButton>
      </div>
      <div className="sc-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {tab === "suggestions" && cue && <CueBadge label={cue.label} className="mb-2.5" />}
        {tab === "suggestions" ? (
          suggestions.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-10 text-center">
              <Orb size={36} state="live" />
              <p className="mt-3 text-[13px] font-semibold">{call.paused ? "Assistance en pause" : "Ton copilote écoute"}</p>
              <p className="mt-1 text-[12.5px] text-[var(--muted-foreground)]">Les suggestions apparaîtront ici dès que ton interlocuteur s&apos;exprimera.</p>
            </div>
          ) : (
            <div className="grid gap-2.5">
              {pinned.length > 0 && (
                <section className="grid gap-2 rounded-2xl bg-[var(--brand-50)] p-2.5" aria-label="Informations épinglées">
                  <p className="flex items-center gap-1.5 px-1 text-[11.5px] font-bold tracking-wide text-[var(--brand-700)] uppercase">
                    <Pin className="size-3.5" /> Épinglé
                  </p>
                  {pinned.map((s) => (
                    <SuggestionCard key={`pin-${s.clientId}`} kind={s.kind} title={s.title} body={s.body} say={s.say} compact pinned onPin={(v) => send({ type: "pin", clientId: s.clientId, pinned: v })} />
                  ))}
                </section>
              )}
              {suggestions.map((s) => (
                <SuggestionCard
                  key={s.clientId}
                  kind={s.kind}
                  title={s.title}
                  body={s.body}
                  say={s.say}
                  fresh={s.clientId === latestId}
                  feedback={s.feedback}
                  onFeedback={(value) => send({ type: "feedback", clientId: s.clientId, value })}
                  pinned={s.pinned}
                  onPin={(v) => send({ type: "pin", clientId: s.clientId, pinned: v })}
                />
              ))}
            </div>
          )
        ) : (
          <Transcript segments={state.segments} />
        )}
      </div>
      <div className="grid gap-2 border-t bg-white/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            className="sc-btn-ghost"
            onClick={() => send({ type: "pause", paused: !call.paused })}
            title={call.paused ? "Reprendre l'assistance" : "Suspendre l'assistance"}
          >
            {call.paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
            {call.paused ? "Reprendre" : "Pause"}
          </button>
          <HelpButton state={state} send={send} />
          <button className="sc-btn-primary flex-1 !bg-[#c42b3f] hover:!bg-[#a92335]" onClick={() => send({ type: "stop" })}>
            <Square className="size-3.5 fill-current" /> Terminer
          </button>
        </div>
        {surface === "sidepanel" && (
          <div className="flex items-center gap-2">
            <button className="sc-btn-ghost flex-1" onClick={() => send({ type: "useOverlay" })} title="Afficher en overlay sur la réunion">
              Overlay
            </button>
            <button
              className="sc-btn-ghost flex-1"
              onClick={() => send({ type: "overlay", view: state.ui.overlay === "prompter" ? "hidden" : "prompter" })}
              title="Prompteur en haut de la réunion, à côté du panneau"
            >
              {state.ui.overlay === "prompter" ? "Masquer le prompteur" : "Prompteur"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Demande une suggestion tout de suite (pas de question libre : un clic, une piste). */
export function HelpButton({ state, send, className }: { state: AppState; send: (cmd: UiCommand) => void; className?: string }) {
  const call = state.call;
  const disabled = !call || call.phase !== "live" || call.paused || state.helpPending;
  return (
    <button
      className={className ?? "sc-btn-ghost"}
      disabled={disabled}
      onClick={() => send({ type: "help" })}
      title={call?.paused ? "Reprends l'assistance pour demander de l'aide" : "Obtenir une suggestion maintenant"}
      aria-label="Demander de l'aide maintenant"
    >
      <LifeBuoy className={cn("size-3.5", state.helpPending && "animate-spin")} />
      Aide
    </button>
  );
}

function Transcript({ segments }: { segments: AppState["segments"] }) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    el?.scrollIntoView({ block: "end" });
  }, [segments, el]);
  if (segments.length === 0) {
    return <p className="py-10 text-center text-[12.5px] text-[var(--muted-foreground)]">La transcription s&apos;affichera ici en direct.</p>;
  }
  return (
    <div className="grid gap-2.5">
      {segments.map((s) => (
        <div key={s.id} className={cn("max-w-[92%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed", s.source === "user" ? "ml-auto bg-[var(--brand-50)]" : "bg-white shadow-sm")}>
          <div className="mb-0.5 text-[11px] font-bold text-[var(--muted-foreground)]">{AUDIO_SOURCE_LABELS[s.source]}</div>
          <span className={cn(!s.final && "text-[var(--muted-foreground)] italic")}>{s.text}</span>
        </div>
      ))}
      <div ref={setEl} />
    </div>
  );
}
