import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CalendarCheck, CalendarDays, CalendarPlus, CircleCheck, Clock3, ExternalLink, Phone, Plus } from "lucide-react";
import { Topbar } from "@/components/app/topbar";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { ACTIVITY_PERIODS, type HomeView } from "./dashboard-data";
import {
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
  type Identity,
  type SetupView,
} from "./home-rules";
import { Countdown } from "./countdown";
import { OutcomePicker } from "./outcome-picker";
import { MeetingsTabs, PeriodSelect } from "./home-client";
import styles from "./home.module.css";

/*
 * Accueil (maquette « Tableau de bord SwayCall premium ») : salutation, carte sombre du prochain appel avec le
 * personnage, « Ton copilote », « Tes rendez-vous » (à venir / passés) puis « Ton activité ».
 * Tailles de texte proportionnées à la barre latérale (14 px). Toutes les valeurs viennent des données réelles.
 */
export function HomeDashboard({ view }: { view: HomeView }) {
  const now = new Date(view.now);
  const { focus } = view;

  return (
    <main id="contenu" className={styles.page}>
      <Topbar title="Accueil" extension={view.extension} unread={view.unreadNotifications} />

      <div className={styles.inner}>
        <div className={styles.hello}>
          <p className={styles.date}>
            <time dateTime={view.now}>{formatLongDate(now)}</time>
          </p>
          <h1>
            {view.greeting.replace(/\.$/, "")}
            <span className={styles.dot}>.</span>
          </h1>
        </div>

        <div className={styles.row}>
          {focus.kind === "outcome" ? (
            <OutcomeCard call={focus.call} now={now} />
          ) : focus.kind === "imminent" || focus.kind === "next" ? (
            <MeetingCard item={focus.item} imminent={focus.kind === "imminent"} now={now} />
          ) : (
            <PlanCard agendaError={view.agenda.state === "error"} />
          )}
          <CopilotCard setup={view.setup} />
        </div>

        <section id="rendez-vous" aria-labelledby="rdv-titre" className={styles.block}>
          <MeetingsTabs
            initialTab={view.agenda.state === "ok" && view.agenda.items.length === 0 && view.calls.state === "ok" && view.calls.rows.length > 0 ? "past" : "upcoming"}
            action={
              <Link href="/preparation/nouvelle" className={styles.newButton}>
                <Plus size={17} aria-hidden="true" /> Nouveau rendez-vous
              </Link>
            }
            upcoming={<Upcoming view={view} now={now} />}
            past={<Past view={view} now={now} />}
          />
        </section>

        <section aria-labelledby="activite-titre" className={styles.block}>
          <div className={styles.blockHead}>
            <h2 id="activite-titre">Ton activité</h2>
            <PeriodSelect value={view.activityDays} periods={ACTIVITY_PERIODS} />
          </div>
          <Activity view={view} />
        </section>
      </div>
    </main>
  );
}

/* ---------- Carte principale (sombre) ---------- */

/** Lien vers la préparation du rendez-vous (créée à partir de l'événement d'agenda si besoin). */
const prepHref = (item: AgendaItem) =>
  item.preparationId ? `/preparation/${item.preparationId}` : item.eventId ? `/preparation/nouvelle?evenement=${item.eventId}` : "/preparation/nouvelle";

const PREP_STATUS = { none: "À préparer", started: "Préparation commencée", ready: "Prêt" } as const;

/** Titre du rendez-vous en grand, la personne en dessous (« Rendez-vous découverte » / « Marie Laurent »). */
function titleAndPerson(identity: Identity) {
  return identity.subtitle ? { title: identity.subtitle, person: identity.name } : { title: identity.name, person: null };
}

function Character() {
  return (
    <div className={styles.character} aria-hidden="true">
      <Image src="/accueil/personnage-casque.webp" alt="" fill sizes="320px" priority />
    </div>
  );
}

function MeetingCard({ item, imminent, now }: { item: AgendaItem; imminent: boolean; now: Date }) {
  const live = formatCountdown(item.startsAt, item.endsAt, now) === "En cours";
  const join = imminent && item.meetingUrl;
  const { title, person } = titleAndPerson(item.identity);
  return (
    <section className={styles.hero} aria-labelledby="focus-titre">
      <div className={styles.heroBody}>
        <p className={styles.heroLabel}>
          <CalendarPlus size={20} aria-hidden="true" /> {live ? "Ton appel en cours" : "Ton prochain appel"}
        </p>
        <h2 id="focus-titre" className={styles.heroTitle}>
          {title}
        </h2>
        <div className={styles.who}>
          <span className={styles.initials} aria-hidden="true">
            {item.identity.initials ?? <CalendarDays size={20} />}
          </span>
          <div className={styles.whoText}>
            <p>
              {person && <strong>{person}</strong>}
              {person && <span className={styles.sep}> · </span>}
              {imminent ? (
                <Countdown start={item.startsAt} end={item.endsAt} initial={formatCountdown(item.startsAt, item.endsAt, now)} />
              ) : (
                <span className={styles.when}>
                  {capitalize(formatDayLabel(item.startsAt, now))} à <time dateTime={item.startsAt}>{formatTime(item.startsAt)}</time>
                </span>
              )}
            </p>
            <span className={styles.heroStatus} data-prep={item.prep}>
              <span aria-hidden="true" /> {PREP_STATUS[item.prep]}
            </span>
          </div>
        </div>
        <div className={styles.heroActions}>
          {join ? (
            <a href={item.meetingUrl!} target="_blank" rel="noopener noreferrer" className={styles.mint}>
              Rejoindre l&apos;appel <ExternalLink size={16} aria-hidden="true" />
            </a>
          ) : (
            <Link href={prepHref(item)} className={styles.mint}>
              {item.prep === "ready" ? "Revoir la préparation" : item.prep === "started" ? "Reprendre la préparation" : "Préparer l'appel"}{" "}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          )}
          {join ? (
            <Link href={prepHref(item)} className={styles.heroLink}>
              Voir la préparation
            </Link>
          ) : (
            <a href="#rendez-vous" className={styles.heroLink}>
              Voir mes rendez-vous
            </a>
          )}
        </div>
      </div>
      <Character />
    </section>
  );
}

function OutcomeCard({ call, now }: { call: CallInput; now: Date }) {
  const identity = meetingIdentity({ prospectName: call.prospect_name, company: call.prospect_company, title: call.title, meetingType: call.meeting_type });
  const { title, person } = titleAndPerson(identity);
  return (
    <section className={styles.hero} aria-labelledby="focus-titre">
      <div className={styles.heroBody}>
        <p className={styles.heroLabel}>
          <CircleCheck size={20} aria-hidden="true" /> Ton dernier appel
        </p>
        <h2 id="focus-titre" className={styles.heroTitle}>
          {title}
        </h2>
        <p className={styles.heroText}>
          {person && <strong>{person} · </strong>}
          {capitalize(formatDayLabel(call.started_at, now))} à {formatTime(call.started_at)}
          {call.duration_seconds ? ` · ${formatMinutes(call.duration_seconds)}` : ""}. Comment s&apos;est-il terminé ?
        </p>
        <div className={styles.outcomeWrap}>
          <OutcomePicker callId={call.id} initial={call.outcome} initialAmount={call.outcome_amount} />
        </div>
        <Link href={`/appels/${call.id}`} className={styles.heroLink}>
          Revoir la transcription <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <Character />
    </section>
  );
}

function PlanCard({ agendaError }: { agendaError: boolean }) {
  return (
    <section className={styles.hero} aria-labelledby="focus-titre">
      <div className={styles.heroBody}>
        <p className={styles.heroLabel}>
          <CalendarPlus size={20} aria-hidden="true" /> Ton prochain appel
        </p>
        <h2 id="focus-titre" className={styles.heroTitle} data-oneline="">
          {agendaError ? "Ton agenda n'a pas pu être chargé." : "Aucun rendez-vous planifié."}
        </h2>
        <p className={styles.heroText}>
          {agendaError
            ? "Recharge la page dans un instant."
            : "Planifie ton prochain rendez-vous pour le préparer : le copilote retrouvera ton objectif et ton contexte dans Google Meet."}
        </p>
        <div className={styles.heroActions}>
          <Link href="/preparation/nouvelle" className={styles.mint}>
            Planifier un rendez-vous <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <p className={styles.soon}>Synchronisation Google Agenda · Bientôt disponible</p>
      </div>
      <Character />
    </section>
  );
}

/* ---------- Ton copilote ---------- */

function CopilotCard({ setup }: { setup: (SetupView & { hidden: boolean }) | null }) {
  if (!setup || !setup.determinate) {
    return (
      <section className={styles.card} aria-labelledby="copilote-titre">
        <div className={styles.copilotHead}>
          <CopilotOrb size={52} state="idle" />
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
        <CopilotOrb size={52} state="ready" />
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
        {done} étape{done > 1 ? "s" : ""} sur {total} terminée{done > 1 ? "s" : ""}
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

/* ---------- Tes rendez-vous ---------- */

const tileFmt = {
  day: new Intl.DateTimeFormat("fr-FR", { day: "numeric", timeZone: "Europe/Paris" }),
  month: new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "Europe/Paris" }),
};

function DateTile({ iso, faded }: { iso: string; faded?: boolean }) {
  const d = new Date(iso);
  return (
    <span className={styles.dateTile} data-faded={faded || undefined}>
      <strong>{tileFmt.day.format(d)}</strong>
      <span>{tileFmt.month.format(d).replace(/\.$/, "")}</span>
    </span>
  );
}

const UPCOMING_SHOWN = 4;

function Upcoming({ view, now }: { view: HomeView; now: Date }) {
  if (view.agenda.state === "error") return <p className={styles.emptyRow}>Tes rendez-vous n&apos;ont pas pu être chargés. Recharge la page dans un instant.</p>;
  const items = view.agenda.items;
  if (items.length === 0) {
    return (
      <div className={styles.emptyRow}>
        <p>
          <strong>Aucun rendez-vous à venir.</strong> Planifie le prochain pour que ton copilote le prépare avec toi.
        </p>
        <Link href="/preparation/nouvelle" className={styles.rowAction}>
          Planifier <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    );
  }
  return (
    <>
      <ul className={styles.meetings}>
        {items.slice(0, UPCOMING_SHOWN).map((item, i) => {
          const { title, person } = titleAndPerson(item.identity);
          const time = item.durationMinutes ? `${formatTime(item.startsAt)} – ${formatTime(item.endsAt)}` : formatTime(item.startsAt);
          return (
            <li key={item.key} className={styles.meeting}>
              <span className={styles.bar} data-first={i === 0 || undefined} aria-hidden="true" />
              <DateTile iso={item.startsAt} />
              <span className={styles.rowIcon} aria-hidden="true">
                <CalendarDays size={19} />
              </span>
              <span className={styles.meetingText}>
                <strong>{title}</strong>
                <span>{person ?? capitalize(formatDayLabel(item.startsAt, now))}</span>
              </span>
              <span className={styles.meetingTime}>
                <span className={styles.clock} aria-hidden="true">
                  <Clock3 size={17} />
                </span>
                {time}
              </span>
              <span className={styles.rowStatus} data-prep={item.prep}>
                <span aria-hidden="true" /> {PREP_STATUS[item.prep]}
              </span>
              <Link href={prepHref(item)} className={styles.rowAction} aria-label={`${item.prep === "ready" ? "Voir" : "Préparer"} : ${title}`}>
                <span className={styles.actionText}>{item.prep === "ready" ? "Voir" : "Préparer"}</span> <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
      {items.length > UPCOMING_SHOWN && (
        <Link href="/preparation" className={styles.more}>
          Voir les {items.length} rendez-vous <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}
    </>
  );
}

function Past({ view, now }: { view: HomeView; now: Date }) {
  const calls = view.calls;
  if (calls.state === "error") return <p className={styles.emptyRow}>Ton historique n&apos;a pas pu être chargé. Recharge la page dans un instant.</p>;
  if (calls.rows.length === 0) {
    return (
      <div className={styles.emptyRow}>
        <p>
          <strong>Tes appels apparaîtront ici.</strong> Transcription, suggestions reçues et résultat : tout est rangé après chaque rendez-vous.
        </p>
        <Link href="/extension" className={styles.rowAction}>
          {view.extension === true ? "Simuler" : "Installer"} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    );
  }
  return (
    <>
      <ul className={styles.meetings}>
        {calls.rows.slice(0, UPCOMING_SHOWN).map((c) => (
          <PastLine key={c.id} call={c} now={now} />
        ))}
      </ul>
      <Link href="/appels" className={styles.more}>
        Tous mes appels <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </>
  );
}

function PastLine({ call: c, now }: { call: CallRow; now: Date }) {
  const { title, person } = titleAndPerson(c.identity);
  return (
    <li className={styles.meeting}>
      <span className={styles.bar} data-past aria-hidden="true" />
      <DateTile iso={c.startedAt} faded />
      <span className={styles.rowIcon} aria-hidden="true">
        <Phone size={18} />
      </span>
      <span className={styles.meetingText}>
        <strong>{title}</strong>
        <span>
          {person ?? capitalize(formatDayLabel(c.startedAt, now))}
          {!c.identity.identified && " · À renommer"}
        </span>
      </span>
      <span className={styles.meetingTime}>
        <span className={styles.clock} aria-hidden="true">
          <Clock3 size={17} />
        </span>
        {c.duration ?? "—"}
      </span>
      <span className={styles.rowStatus}>
        {c.chip ? (
          <span className={styles.chip} data-tone={c.chip.tone}>
            {c.chip.label}
          </span>
        ) : null}
      </span>
      <Link href={c.href} className={styles.rowAction} aria-label={`Voir : ${title}`}>
        <span className={styles.actionText}>Voir</span> <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </li>
  );
}

/* ---------- Ton activité ---------- */

function hoursMinutes(seconds: number) {
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

function Activity({ view }: { view: HomeView }) {
  const a = view.activity;
  if (a.state === "error") {
    return <p className={`${styles.card} ${styles.notice}`}>Ton activité n&apos;a pas pu être chargée. Recharge la page dans un instant.</p>;
  }
  return (
    <dl className={styles.stats}>
      <Stat icon={<Phone size={20} aria-hidden="true" />} label="Appels réalisés" value={String(a.calls)} />
      <Stat icon={<Clock3 size={20} aria-hidden="true" />} label="Temps en rendez-vous" value={hoursMinutes(a.seconds)} />
      <Stat icon={<CalendarCheck size={20} aria-hidden="true" />} label="Contrats signés" value={a.won === null ? "Non chargé" : String(a.won)} />
    </dl>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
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
