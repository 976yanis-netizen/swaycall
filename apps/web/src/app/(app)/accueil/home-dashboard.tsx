import Link from "next/link";
import { ArrowRight, Bell, BookOpen, CalendarDays, CalendarPlus, ChevronRight, CircleCheck, Clock3, ExternalLink, Phone, Plus, Tag, Video } from "lucide-react";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { ACTIVITY_PERIODS, type HomeView } from "./dashboard-data";
import {
  PLATFORM_LABELS,
  capitalize,
  formatCountdown,
  formatDayLabel,
  formatLongDate,
  formatMinutes,
  formatTime,
  meetingIdentity,
  type AgendaItem,
  type CallInput,
  type CallRow,
  type SetupView,
} from "./home-rules";
import { Countdown } from "./countdown";
import { OutcomePicker } from "./outcome-picker";
import { AskAssistantRow, PeriodSelect } from "./home-client";
import styles from "./home.module.css";

/*
 * Accueil (maquette « Tableau de bord ») : barre du haut, salutation, carte principale (prochain rendez-vous,
 * résultat à renseigner ou planification) à côté de « Ton copilote », puis activité, derniers appels et accès rapides.
 * Toutes les valeurs viennent des données réelles de l'espace ; rien n'est inventé.
 */
export function HomeDashboard({ view }: { view: HomeView }) {
  const now = new Date(view.now);
  const { focus } = view;
  const agenda = view.agenda.state === "ok" ? view.agenda.items : [];
  const shownKey = focus.kind === "imminent" || focus.kind === "next" ? focus.item.key : null;
  const othersUpcoming = agenda.filter((i) => i.key !== shownKey).length;

  return (
    <main id="contenu" className={styles.page}>
      <header className={styles.topbar}>
        <p className={styles.crumb}>Accueil</p>
        <div className={styles.topActions}>
          <ExtensionStatus connected={view.extension} />
          <Link href="/notifications" className={styles.bell} aria-label={view.unreadNotifications > 0 ? `Notifications, ${view.unreadNotifications} non lues` : "Notifications"}>
            <Bell size={18} aria-hidden="true" />
            {view.unreadNotifications > 0 && <span className={styles.bellDot} aria-hidden="true" />}
          </Link>
        </div>
      </header>

      <div className={styles.inner}>
        <div className={styles.hello}>
          <div>
            <p className={styles.date}>
              <time dateTime={view.now}>{formatLongDate(now)}</time>
            </p>
            <h1>
              {view.greeting.replace(/\.$/, "")}
              <span className={styles.dot}>.</span>
            </h1>
            <p className={styles.sentence}>{view.sentence}</p>
          </div>
          <Link href="/preparation/nouvelle" className={styles.primary}>
            <Plus size={18} aria-hidden="true" /> Nouveau rendez-vous
          </Link>
        </div>

        <div className={styles.row} data-split="wide">
          {focus.kind === "outcome" ? (
            <OutcomeCard call={focus.call} now={now} />
          ) : focus.kind === "imminent" || focus.kind === "next" ? (
            <MeetingCard item={focus.item} imminent={focus.kind === "imminent"} now={now} others={othersUpcoming} />
          ) : (
            <PlanCard agendaError={view.agenda.state === "error"} />
          )}
          <CopilotCard setup={view.setup} />
        </div>

        <section aria-labelledby="activite-titre" className={styles.block}>
          <div className={styles.blockHead}>
            <h2 id="activite-titre">Ton activité</h2>
            <PeriodSelect value={view.activityDays} periods={ACTIVITY_PERIODS} />
          </div>
          <Activity view={view} />
        </section>

        <div className={styles.row} data-split="wide">
          <RecentCalls view={view} now={now} />
          <section className={styles.card} aria-labelledby="acces-titre">
            <h2 id="acces-titre" className={styles.cardTitle}>
              Accès rapides
            </h2>
            <ul className={styles.rows}>
              <li>
                <QuickLink href="/offres/nouvelle" icon={<Tag size={19} aria-hidden="true" />} title="Ajouter une offre" text="Ce que tu proposes à tes clients" />
              </li>
              <li>
                <QuickLink href="/connaissances" icon={<BookOpen size={19} aria-hidden="true" />} title="Enrichir mes connaissances" text="Scripts, arguments, documents" />
              </li>
              <li>
                <AskAssistantRow />
              </li>
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}

/* ---------- Barre du haut ---------- */

function ExtensionStatus({ connected }: { connected: boolean | null }) {
  if (connected === null) return null;
  if (connected)
    return (
      <p className={styles.extension} data-on="true">
        <span aria-hidden="true" /> Extension connectée
      </p>
    );
  return (
    <Link href="/extension" className={styles.extension}>
      <span aria-hidden="true" /> Connecter l&apos;extension
    </Link>
  );
}

/* ---------- Carte principale ---------- */

const tileFmt = {
  weekday: new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "Europe/Paris" }),
  day: new Intl.DateTimeFormat("fr-FR", { day: "numeric", timeZone: "Europe/Paris" }),
  month: new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "Europe/Paris" }),
};

function DateTile({ iso }: { iso: string }) {
  const d = new Date(iso);
  return (
    <span className={styles.dateTile} aria-hidden="true">
      <span>{tileFmt.weekday.format(d).replace(/\.$/, "")}.</span>
      <strong>{tileFmt.day.format(d)}</strong>
      <span>{tileFmt.month.format(d).replace(/\.$/, "")}.</span>
    </span>
  );
}

/** Lien vers la préparation du rendez-vous (créée à partir de l'événement d'agenda si besoin). */
const prepHref = (item: AgendaItem) =>
  item.preparationId ? `/preparation/${item.preparationId}` : item.eventId ? `/preparation/nouvelle?evenement=${item.eventId}` : "/preparation/nouvelle";

const PREP_STATUS = { none: "À préparer", started: "Préparation commencée", ready: "Préparé" } as const;

function MeetingCard({ item, imminent, now, others }: { item: AgendaItem; imminent: boolean; now: Date; others: number }) {
  const live = formatCountdown(item.startsAt, item.endsAt, now) === "En cours";
  const join = imminent && item.meetingUrl;
  return (
    <section className={styles.hero} aria-labelledby="focus-titre">
      <Arcs />
      <div className={styles.heroBody}>
        <p className={styles.heroLabel}>
          <CalendarDays size={19} aria-hidden="true" /> {live ? "Rendez-vous en cours" : "Prochain rendez-vous"}
        </p>
        <p className={styles.heroWhen}>
          {imminent ? (
            <Countdown start={item.startsAt} end={item.endsAt} initial={formatCountdown(item.startsAt, item.endsAt, now)} />
          ) : (
            <>
              {capitalize(formatDayLabel(item.startsAt, now))} · <time dateTime={item.startsAt}>{formatTime(item.startsAt)}</time>
            </>
          )}
        </p>
        <h2 id="focus-titre" className={styles.heroTitle}>
          {item.identity.name}
        </h2>
        <ul className={styles.heroFacts}>
          {item.identity.subtitle && <li>{item.identity.subtitle}</li>}
          {item.platform && (
            <li>
              <Video size={17} aria-hidden="true" /> {PLATFORM_LABELS[item.platform]}
            </li>
          )}
          {item.durationMinutes && (
            <li>
              <Clock3 size={16} aria-hidden="true" /> {item.durationMinutes} min
            </li>
          )}
        </ul>
        <div className={styles.heroActions}>
          {join ? (
            <a href={item.meetingUrl!} target="_blank" rel="noopener noreferrer" className={styles.primary}>
              Rejoindre le rendez-vous <ExternalLink size={16} aria-hidden="true" />
            </a>
          ) : (
            <Link href={prepHref(item)} className={styles.primary}>
              {item.prep === "ready" ? "Revoir la préparation" : item.prep === "started" ? "Reprendre la préparation" : "Préparer le rendez-vous"} <ArrowRight size={17} aria-hidden="true" />
            </Link>
          )}
          {join ? (
            <Link href={prepHref(item)} className={styles.heroLink}>
              {item.prep === "none" ? "Préparer en 2 minutes" : "Revoir ma préparation"}
            </Link>
          ) : (
            <span className={styles.status} data-prep={item.prep}>
              <span aria-hidden="true" /> {PREP_STATUS[item.prep]}
            </span>
          )}
        </div>
        {others > 0 && (
          <Link href="/preparation" className={styles.heroMore}>
            {others} autre{others > 1 ? "s" : ""} rendez-vous à venir <ChevronRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
      <DateTile iso={item.startsAt} />
    </section>
  );
}

function OutcomeCard({ call, now }: { call: CallInput; now: Date }) {
  const identity = meetingIdentity({ prospectName: call.prospect_name, company: call.prospect_company, title: call.title, meetingType: call.meeting_type });
  const first = call.prospect_name?.trim().split(/\s+/)[0];
  return (
    <section className={styles.hero} aria-labelledby="focus-titre">
      <Arcs />
      <div className={styles.heroBody}>
        <p className={styles.heroLabel}>
          <CircleCheck size={19} aria-hidden="true" /> Rendez-vous terminé
        </p>
        <p className={styles.heroWhen}>
          {capitalize(formatDayLabel(call.started_at, now))} · {formatTime(call.started_at)}
          {call.duration_seconds ? ` · ${formatMinutes(call.duration_seconds)}` : ""}
        </p>
        <h2 id="focus-titre" className={styles.heroTitle}>
          {identity.name}
        </h2>
        <p className={styles.heroText}>{first ? `Comment s'est terminé ton rendez-vous avec ${first} ?` : "Comment s'est terminé ce rendez-vous ?"} Le résultat alimente ton suivi commercial.</p>
        <div className={styles.outcomeWrap}>
          <OutcomePicker callId={call.id} initial={call.outcome} initialAmount={call.outcome_amount} />
        </div>
        <Link href={`/appels/${call.id}`} className={styles.heroLink}>
          Revoir la transcription et les suggestions <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <DateTile iso={call.started_at} />
    </section>
  );
}

function PlanCard({ agendaError }: { agendaError: boolean }) {
  return (
    <section className={styles.hero} aria-labelledby="focus-titre">
      <Arcs />
      <div className={styles.heroBody}>
        <p className={styles.heroLabel}>
          <CalendarPlus size={19} aria-hidden="true" /> Prochain rendez-vous
        </p>
        {/* Sans rendez-vous, le contenu se cale en bas : la carte garde la hauteur de « Ton copilote » sans vide sous le bouton. */}
        <div className={styles.heroBottom}>
          <h2 id="focus-titre" className={styles.heroTitle} data-size="sm">
            {agendaError ? "Ton agenda n'a pas pu être chargé." : "Aucun rendez-vous planifié."}
          </h2>
          <p className={styles.heroText}>
            {agendaError
              ? "Recharge la page dans un instant."
              : "Planifie ton prochain rendez-vous pour le préparer : le copilote retrouvera ton objectif et ton contexte dans Google Meet."}
          </p>
          <div className={styles.heroActions}>
            <Link href="/preparation/nouvelle" className={styles.primary}>
              Planifier un rendez-vous <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <span className={styles.soon}>Synchronisation Google Agenda · Bientôt disponible</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Arcs décoratifs du fond de la carte principale. */
function Arcs() {
  return (
    <svg className={styles.arcs} viewBox="0 0 400 260" aria-hidden="true" focusable="false">
      {[90, 130, 170, 210, 250].map((r) => (
        <circle key={r} cx="330" cy="300" r={r} />
      ))}
    </svg>
  );
}

/* ---------- Ton copilote ---------- */

function CopilotCard({ setup }: { setup: (SetupView & { hidden: boolean }) | null }) {
  if (!setup || !setup.determinate) {
    return (
      <section className={styles.card} aria-labelledby="copilote-titre">
        <div className={styles.copilotHead}>
          <CopilotOrb size={62} state="idle" />
          <div className={styles.copilotText}>
            <h2 id="copilote-titre">Ton copilote</h2>
            <p>Avancement indisponible pour le moment.</p>
          </div>
        </div>
        <Link href="/copilote/activite" className={styles.textLink}>
          Voir la configuration <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
    );
  }
  const { essentialsDone: done, essentialsTotal: total, essentialsComplete } = setup;
  const pct = Math.round((done / total) * 100);
  const next = setup.next;
  return (
    <section className={styles.card} aria-labelledby="copilote-titre">
      <div className={styles.copilotHead}>
        <CopilotOrb size={62} state="ready" />
        <div className={styles.copilotText}>
          <h2 id="copilote-titre">Ton copilote</h2>
          <p>{essentialsComplete ? "Configuré" : "Configuration en cours"}</p>
        </div>
        <p className={styles.pct}>{pct} %</p>
      </div>
      <div className={styles.segments} role="progressbar" aria-label="Configuration du copilote" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        {setup.steps
          .filter((s) => s.essential)
          .map((s) => (
            <span key={s.key} data-done={s.done === true || undefined} />
          ))}
      </div>
      <p className={styles.stepCount}>
        <strong>
          {done} étape{done > 1 ? "s" : ""} sur {total}
        </strong>{" "}
        terminée{done > 1 ? "s" : ""}
      </p>
      {next && (
        <Link href={next.href} className={styles.nextStep}>
          <span className={styles.nextIcon}>
            <span aria-hidden="true" />
          </span>
          <span>
            <strong>{next.label}</strong>
            <span>{next.benefit}</span>
          </span>
        </Link>
      )}
      <Link href={next?.href ?? "/copilote/activite"} className={styles.textLink}>
        {essentialsComplete ? (next ? "Enrichir mon copilote" : "Voir ma configuration") : "Continuer la configuration"} <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </section>
  );
}

/* ---------- Ton activité ---------- */

function hoursMinutes(seconds: number) {
  const m = Math.round(seconds / 60);
  if (m < 60) return { main: String(m), unit: "min" };
  return { main: `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`, unit: "min" };
}

function Activity({ view }: { view: HomeView }) {
  const a = view.activity;
  if (a.state === "error") {
    return <p className={`${styles.card} ${styles.notice}`}>Ton activité n&apos;a pas pu être chargée. Recharge la page dans un instant.</p>;
  }
  const time = hoursMinutes(a.seconds);
  return (
    <dl className={styles.stats}>
      <Stat icon={<Phone size={21} aria-hidden="true" />} label="Appels réalisés" value={<>{a.calls}</>} />
      <Stat
        icon={<Clock3 size={21} aria-hidden="true" />}
        label="Temps en rendez-vous"
        value={
          <>
            {time.main} <small>{time.unit}</small>
          </>
        }
      />
      <Stat
        icon={<CircleCheck size={21} aria-hidden="true" />}
        label="Contrats signés"
        value={a.won === null ? <small>Non chargé</small> : <>{a.won}</>}
      />
    </dl>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statIcon}>{icon}</span>
      <div>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </div>
    </div>
  );
}

/* ---------- Derniers appels ---------- */

const TINTS = ["green", "sand", "blue", "violet"] as const;
function tintOf(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}

function RecentCalls({ view, now }: { view: HomeView; now: Date }) {
  const calls = view.calls;
  const head = (
    <div className={styles.cardHead}>
      <h2 id="appels-titre" className={styles.cardTitle}>
        Derniers appels
      </h2>
      {calls.state === "ok" && calls.rows.length > 0 && (
        <Link href="/appels" className={styles.seeAll}>
          Tout voir <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
  return (
    <section className={styles.card} aria-labelledby="appels-titre">
      {head}
      {calls.state === "error" ? (
        <p className={styles.empty}>Ton historique n&apos;a pas pu être chargé. Recharge la page dans un instant.</p>
      ) : calls.rows.length === 0 ? (
        <div className={styles.empty}>
          <p>
            <strong>Tes appels apparaîtront ici.</strong> Transcription, suggestions reçues et résultat : tout est rangé après chaque rendez-vous.
          </p>
          <Link href="/extension" className={styles.textLink}>
            {view.extension === true ? "Lancer une simulation" : "Installer l'extension et tester"} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <ul className={styles.rows}>
          {calls.rows.slice(0, 3).map((c) => (
            <li key={c.id}>
              <CallLine call={c} now={now} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CallLine({ call: c, now }: { call: CallRow; now: Date }) {
  const letter = c.identity.identified ? c.identity.name.charAt(0).toLocaleUpperCase("fr-FR") : "?";
  return (
    <Link href={c.href} className={styles.callRow}>
      <span className={styles.letter} data-tint={c.identity.identified ? tintOf(c.identity.name) : "neutral"} aria-hidden="true">
        {letter}
      </span>
      <span className={styles.callText}>
        <strong>{c.identity.name}</strong>
        <span>
          {[c.identity.subtitle, formatDayLabel(c.startedAt, now)].filter(Boolean).join(" · ")}
          {!c.identity.identified && " · À renommer"}
        </span>
        {c.chip && (
          <span className={`${styles.chip} ${styles.chipInline}`} data-tone={c.chip.tone}>
            {c.chip.label}
          </span>
        )}
      </span>
      {c.duration && <span className={styles.duration}>{c.duration}</span>}
      {c.chip && (
        <span className={styles.chip} data-tone={c.chip.tone}>
          {c.chip.label}
        </span>
      )}
      <ChevronRight size={16} className={styles.chevron} aria-hidden="true" />
    </Link>
  );
}

/* ---------- Accès rapides ---------- */

function QuickLink({ href, icon, title, text }: { href: string; icon: React.ReactNode; title: string; text: string }) {
  return (
    <Link href={href} className={styles.quickRow}>
      <span className={styles.quickIcon}>{icon}</span>
      <span className={styles.quickText}>
        <strong>{title}</strong>
        <span>{text}</span>
      </span>
      <ChevronRight size={16} className={styles.chevron} aria-hidden="true" />
    </Link>
  );
}
