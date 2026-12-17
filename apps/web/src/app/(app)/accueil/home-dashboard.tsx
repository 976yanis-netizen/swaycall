import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  CircleDashed,
  CirclePlay,
  Clock3,
  ExternalLink,
  Globe,
  MessageSquareQuote,
  Package,
  PhoneCall,
  Puzzle,
  ShieldQuestion,
  Tag,
  UserRound,
  Users,
  Video,
} from "lucide-react";
import type { HomeView } from "./dashboard-data";
import {
  PLATFORM_LABELS,
  formatCountdown,
  formatDayLabel,
  formatEuros,
  formatLongDate,
  formatMinutes,
  formatPercent,
  formatSlot,
  formatTime,
  type AgendaItem,
  type CallInput,
  type Identity,
  type SetupStep,
  type SetupStepKey,
  type SetupView,
} from "./home-rules";
import { meetingIdentity } from "./home-rules";
import { Countdown } from "./countdown";
import { OutcomePicker } from "./outcome-picker";
import { DismissChecklistButton, ShowChecklistButton } from "./dismiss-checklist";
import styles from "./accueil.module.css";

/*
 * Accueil : une seule action principale (la carte « focus »), puis le contexte utile.
 * Colonne principale : ce qu'il faut faire maintenant et l'historique.
 * Colonne latérale : configuration, résultats et activité, ordonnés selon la maturité du compte.
 */
export function HomeDashboard({ view }: { view: HomeView }) {
  const now = new Date(view.now);
  const { focus } = view;
  const agenda = view.agenda.state === "ok" ? view.agenda.items : [];
  const focusKey = focus.kind === "imminent" || focus.kind === "next" ? focus.item.key : null;
  const upcoming = agenda.filter((i) => i.key !== focusKey);
  const setupInSide = view.setup && focus.kind !== "setup";
  const experienced = view.maturity === "experienced";

  const side = [
    // Sans rendez-vous à mettre en avant, l'agenda vide se place dans la colonne latérale.
    focus.kind === "setup" && <AgendaEmpty key="agenda" />,
    experienced && <SalesCard key="sales" view={view} />,
    setupInSide && <SetupCard key="setup" setup={view.setup!} mode="side" />,
    !experienced && <SalesCard key="sales" view={view} />,
    <ActivityCard key="activity" view={view} />,
    view.progress && <ProgressCard key="progress" progress={view.progress} />,
  ].filter(Boolean);

  return (
    <main id="contenu" className={styles.page}>
      <div className={styles.inner}>
        <header className={styles.head}>
          <div>
            <h1>{view.greeting}</h1>
            <p>{view.sentence}</p>
          </div>
          <p className={styles.today}>
            <CalendarDays size={15} aria-hidden="true" />
            <time dateTime={view.now}>{formatLongDate(now)}</time>
          </p>
        </header>

        <div className={styles.work} data-single={side.length === 0 || undefined}>
          <div className={styles.stack}>
            {focus.kind === "setup" && view.setup ? (
              <SetupCard setup={view.setup} mode="focus" />
            ) : focus.kind === "outcome" ? (
              <OutcomeFocus call={focus.call} now={now} />
            ) : focus.kind === "imminent" || focus.kind === "next" ? (
              <MeetingFocus item={focus.item} imminent={focus.kind === "imminent"} now={now} />
            ) : (
              <PlanFocus />
            )}
            {view.agenda.state === "error" ? (
              <Panel title="À venir">
                <Notice icon={<CalendarDays size={17} aria-hidden="true" />} title="Agenda indisponible" text="Tes rendez-vous planifiés n'ont pas pu être chargés. Recharge la page dans un instant." />
              </Panel>
            ) : (
              upcoming.length > 0 && <UpcomingList items={upcoming.slice(0, 4)} total={upcoming.length} now={now} />
            )}
            <RecentCalls view={view} now={now} />
          </div>
          {side.length > 0 && <aside className={styles.stack} aria-label="Ton copilote et tes résultats">{side}</aside>}
        </div>
      </div>
    </main>
  );
}

/* ---------- Éléments communs ---------- */

function Panel({ title, sub, link, children, labelId }: { title: string; sub?: string; link?: React.ReactNode; children: React.ReactNode; labelId?: string }) {
  const id = labelId ?? `titre-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <section className={styles.panel} aria-labelledby={id}>
      <div className={styles.sectionHead}>
        <div>
          <h2 id={id}>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        {link}
      </div>
      {children}
    </section>
  );
}

function Notice({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className={styles.notice}>
      <span className={styles.noticeIcon}>{icon}</span>
      <div>
        <p className={styles.noticeTitle}>{title}</p>
        <p>{text}</p>
        {children && <div className={styles.noticeActions}>{children}</div>}
      </div>
    </div>
  );
}

const TINTS = ["green", "violet", "sand", "blue"] as const;
function tintOf(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}

/** Initiales du prospect quand il est connu, sinon un avatar neutre (aucune photo n'est disponible aujourd'hui). */
function Avatar({ identity, size = "md" }: { identity: Identity; size?: "md" | "lg" }) {
  return (
    <span className={styles.avatar} data-size={size} data-tint={identity.initials ? tintOf(identity.name) : "neutral"} aria-hidden="true">
      {identity.initials ?? (identity.identified ? <PhoneCall size={size === "lg" ? 21 : 16} /> : <UserRound size={size === "lg" ? 22 : 17} />)}
    </span>
  );
}

function PlatformTag({ platform }: { platform: AgendaItem["platform"] }) {
  if (!platform) return null;
  return (
    <li>
      {platform === "google_meet" ? (
        <Image src="/landing/logos/google-meet.png" alt="" width={16} height={16} className={styles.platformLogo} />
      ) : (
        <Video size={15} aria-hidden="true" />
      )}
      {PLATFORM_LABELS[platform]}
    </li>
  );
}

const PREP_LABELS = { none: "Préparation à faire", started: "Préparation commencée", ready: "Rendez-vous préparé" } as const;

function PrepTag({ state }: { state: AgendaItem["prep"] }) {
  return (
    <li data-prep={state}>
      {state === "ready" ? <Check size={15} aria-hidden="true" /> : state === "started" ? <CircleDashed size={15} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
      {PREP_LABELS[state]}
    </li>
  );
}

/** Lien vers la préparation du rendez-vous (créée à partir de l'événement d'agenda si besoin). */
const prepHref = (item: AgendaItem) =>
  item.preparationId ? `/preparation/${item.preparationId}` : item.eventId ? `/preparation/nouvelle?evenement=${item.eventId}` : "/preparation/nouvelle";

/* ---------- Focus : rendez-vous ---------- */

function MeetingFocus({ item, imminent, now }: { item: AgendaItem; imminent: boolean; now: Date }) {
  const who = item.prospectFirstName;
  const countdown = formatCountdown(item.startsAt, item.endsAt, now);
  const live = countdown === "En cours";

  let title: string;
  let text: string;
  let cta: React.ReactNode;
  let secondary: React.ReactNode = null;
  if (imminent) {
    title = live ? "Ton rendez-vous a commencé" : "Ton rendez-vous commence bientôt";
    text = "Une fois dans la visio, lance SwayCall depuis l'extension et sélectionne ta préparation.";
    cta = item.meetingUrl ? (
      <a href={item.meetingUrl} target="_blank" rel="noopener noreferrer" className={styles.primary}>
        Rejoindre le rendez-vous <ExternalLink size={15} aria-hidden="true" />
      </a>
    ) : (
      <Link href={prepHref(item)} className={styles.primary}>
        Ouvrir ma préparation <ArrowRight size={16} aria-hidden="true" />
      </Link>
    );
    if (item.meetingUrl)
      secondary = (
        <Link href={prepHref(item)} className={styles.secondary}>
          {item.prep === "none" ? "Préparer en 2 minutes" : "Revoir ma préparation"}
        </Link>
      );
  } else if (item.prep === "ready") {
    title = "Ton rendez-vous est préparé";
    text = "Ton objectif et ton contexte sont prêts : le copilote s'en servira pendant l'appel.";
    cta = (
      <Link href={prepHref(item)} className={styles.secondary}>
        Revoir ma préparation
      </Link>
    );
  } else if (item.prep === "started") {
    title = "Ta préparation est commencée";
    text = "Ajoute ton objectif et ce que tu sais du prospect pour des suggestions plus justes.";
    cta = (
      <Link href={prepHref(item)} className={styles.primary}>
        Reprendre ma préparation <ArrowRight size={16} aria-hidden="true" />
      </Link>
    );
  } else {
    title = who ? `Prêt à convaincre ${who} ?` : "Prêt pour ce rendez-vous ?";
    text = "Fixe ton objectif et les objections à anticiper : le copilote s'appuiera dessus pendant l'appel.";
    cta = (
      <Link href={prepHref(item)} className={styles.primary}>
        {who ? `Préparer mon rendez-vous avec ${who}` : "Préparer ce rendez-vous"} <ArrowRight size={16} aria-hidden="true" />
      </Link>
    );
  }

  return (
    <section className={`${styles.card} ${styles.focus}`} aria-labelledby="focus-titre">
      <div className={styles.focusTop}>
        <p className={styles.eyebrow}>{live ? "Rendez-vous en cours" : "Prochain rendez-vous"}</p>
        <span className={styles.pill} data-tone={imminent ? "strong" : "soft"}>
          <Countdown start={item.startsAt} end={item.endsAt} initial={countdown} />
        </span>
      </div>
      <div className={styles.person}>
        <Avatar identity={item.identity} size="lg" />
        <div>
          <h2 id="focus-titre">{item.identity.name}</h2>
          {item.identity.subtitle && <p>{item.identity.subtitle}</p>}
        </div>
      </div>
      <ul className={styles.facts}>
        <li>
          <Clock3 size={15} aria-hidden="true" />
          <time dateTime={item.startsAt}>{formatSlot(item, now)}</time>
        </li>
        <PlatformTag platform={item.platform} />
        <PrepTag state={item.prep} />
      </ul>
      <div className={styles.focusAction}>
        <div>
          <p className={styles.actionTitle}>{title}</p>
          <p>{text}</p>
        </div>
        <div className={styles.actions}>
          {cta}
          {secondary}
        </div>
      </div>
    </section>
  );
}

/* ---------- Focus : résultat d'un rendez-vous terminé ---------- */

function OutcomeFocus({ call, now }: { call: CallInput; now: Date }) {
  const identity = meetingIdentity({ prospectName: call.prospect_name, company: call.prospect_company, title: call.title, meetingType: call.meeting_type });
  const first = call.prospect_name?.trim().split(/\s+/)[0];
  return (
    <section className={`${styles.card} ${styles.focus}`} aria-labelledby="focus-titre">
      <div className={styles.focusTop}>
        <p className={styles.eyebrow}>Rendez-vous terminé</p>
        <span className={styles.pill} data-tone="soft">
          {formatDayLabel(call.started_at, now)} · {formatTime(call.started_at)}
        </span>
      </div>
      <div className={styles.person}>
        <Avatar identity={identity} size="lg" />
        <div>
          <h2 id="focus-titre">{identity.name}</h2>
          {(identity.subtitle || call.duration_seconds) && (
            <p>{[identity.subtitle, call.duration_seconds ? formatMinutes(call.duration_seconds) : null].filter(Boolean).join(" · ")}</p>
          )}
        </div>
      </div>
      <div className={styles.focusAction} data-stacked="true">
        <div>
          <p className={styles.actionTitle}>{first ? `Quel a été le résultat de ton rendez-vous avec ${first} ?` : "Quel a été le résultat de ce rendez-vous ?"}</p>
          <p>Il alimente ton taux de closing et ton chiffre d&apos;affaires signé.</p>
        </div>
        <OutcomePicker callId={call.id} initial={call.outcome} initialAmount={call.outcome_amount} />
        <Link href={`/appels/${call.id}`} className={styles.link}>
          Revoir la transcription et les suggestions <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

/* ---------- Focus : aucun rendez-vous planifié ---------- */

function PlanFocus() {
  return (
    <section className={`${styles.card} ${styles.focus}`} aria-labelledby="focus-titre">
      <p className={styles.eyebrow}>Prochains rendez-vous</p>
      <div className={styles.emptyFocus}>
        <span className={styles.emptyIcon}>
          <CalendarPlus size={20} aria-hidden="true" />
        </span>
        <div>
          <h2 id="focus-titre">Tes prochains rendez-vous apparaîtront ici.</h2>
          <p>Planifie ton prochain rendez-vous pour le préparer : le copilote retrouvera ton objectif et ton contexte dans Google Meet.</p>
        </div>
      </div>
      <div className={styles.actions}>
        <Link href="/preparation/nouvelle" className={styles.primary}>
          Planifier un rendez-vous <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <CalendarSoon />
      </div>
    </section>
  );
}

function CalendarSoon() {
  return (
    <p className={styles.soon}>
      Synchronisation Google Agenda et Calendly <span>Bientôt disponible</span>
    </p>
  );
}

function AgendaEmpty() {
  return (
    <Panel title="Prochains rendez-vous">
      <Notice icon={<CalendarPlus size={17} aria-hidden="true" />} title="Tes prochains rendez-vous apparaîtront ici." text="Planifie un rendez-vous pour le préparer à l'avance.">
        <Link href="/preparation/nouvelle" className={styles.link}>
          Planifier un rendez-vous <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </Notice>
      <div className={styles.panelFoot}>
        <CalendarSoon />
      </div>
    </Panel>
  );
}

/* ---------- À venir ---------- */

function UpcomingList({ items, total, now }: { items: AgendaItem[]; total: number; now: Date }) {
  return (
    <Panel
      title="À venir"
      sub={total > items.length ? `${total} rendez-vous planifiés` : undefined}
      link={
        <Link href="/preparation/nouvelle" className={styles.headingLink}>
          Planifier <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      }
    >
      <ul className={styles.list}>
        {items.map((i) => (
          <li key={i.key}>
            <Link href={prepHref(i)} className={styles.agendaRow}>
              <span className={styles.when}>
                <strong>{formatDayLabel(i.startsAt, now)}</strong>
                <span>{formatTime(i.startsAt)}</span>
              </span>
              <Avatar identity={i.identity} />
              <span className={styles.rowBody}>
                <strong>{i.identity.name}</strong>
                <span>{[i.identity.subtitle, i.durationMinutes ? `${i.durationMinutes} min` : null].filter(Boolean).join(" · ") || "Rendez-vous"}</span>
              </span>
              <span className={styles.chip} data-tone={i.prep === "ready" ? "won" : i.prep === "started" ? "open" : "todo"}>
                {i.prep === "ready" ? "Préparé" : i.prep === "started" ? "Commencé" : "À préparer"}
              </span>
              <ChevronRight size={15} className={styles.rowChevron} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ---------- Derniers rendez-vous ---------- */

function RecentCalls({ view, now }: { view: HomeView; now: Date }) {
  const calls = view.calls;
  if (calls.state === "error") {
    return (
      <Panel title="Derniers rendez-vous">
        <Notice icon={<PhoneCall size={17} aria-hidden="true" />} title="Historique indisponible" text="Ton historique n'a pas pu être chargé. Recharge la page dans un instant.">
          <Link href="/appels" className={styles.link}>
            Mes appels <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </Notice>
      </Panel>
    );
  }
  if (calls.rows.length === 0) {
    return (
      <Panel title="Derniers rendez-vous">
        <Notice
          icon={<CirclePlay size={17} aria-hidden="true" />}
          title="Retrouve ici chacun de tes rendez-vous."
          text="Transcription, suggestions reçues et résultat commercial : tout est rangé après l'appel. Teste le copilote en simulation pour voir à quoi ça ressemble."
        >
          <Link href="/extension" className={styles.link}>
            {view.extension === true ? "Lancer une simulation" : "Installer l'extension et tester"} <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </Notice>
      </Panel>
    );
  }
  return (
    <Panel
      title="Derniers rendez-vous"
      link={
        <Link href="/appels" className={styles.headingLink}>
          Tous les appels <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      }
    >
      <ul className={styles.list}>
        {calls.rows.map((c) => (
          <li key={c.id}>
            <Link href={c.href} className={styles.callRow}>
              <Avatar identity={c.identity} />
              <span className={styles.rowBody}>
                <strong>{c.identity.name}</strong>
                {c.identity.subtitle && <span>{c.identity.subtitle}</span>}
                <span className={styles.callMeta}>
                  <span>
                    <time dateTime={c.startedAt}>{formatDayLabel(c.startedAt, now)}</time>
                    {c.duration && ` · ${c.duration}`}
                  </span>
                  {c.chip && (
                    <span className={styles.chip} data-tone={c.chip.tone}>
                      {c.chip.label}
                    </span>
                  )}
                  {!c.identity.identified && (
                    <span className={styles.rename}>
                      Renommer
                    </span>
                  )}
                </span>
              </span>
              <ChevronRight size={15} className={styles.rowChevron} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ---------- Configuration du copilote ---------- */

const STEP_ICONS: Record<SetupStepKey, typeof Building2> = {
  activite: Building2,
  clients: Users,
  offre: Package,
  arguments: MessageSquareQuote,
  extension: Puzzle,
  tarifs: Tag,
  objections: ShieldQuestion,
  connaissances: BookOpen,
  essai: CirclePlay,
};

function SetupCard({ setup, mode }: { setup: NonNullable<HomeView["setup"]>; mode: "focus" | "side" }) {
  // Une fois l'essentiel terminé, la configuration devient une ligne discrète (et peut être masquée).
  if (setup.essentialsComplete) {
    if (setup.hidden) {
      return (
        <section className={styles.panel} aria-labelledby="configuration-titre">
          <div className={styles.compact}>
            <p>
              <strong id="configuration-titre">Enrichir mon copilote</strong> · {setup.optionalLeft} étape{setup.optionalLeft > 1 ? "s" : ""} facultative
              {setup.optionalLeft > 1 ? "s" : ""}
            </p>
            <ShowChecklistButton />
          </div>
        </section>
      );
    }
    return (
      <section className={styles.panel} aria-labelledby="configuration-titre">
        <div className={styles.compact}>
          <span className={styles.compactCheck}>
            <Check size={15} aria-hidden="true" />
          </span>
          <div>
            <p>
              <strong id="configuration-titre">Copilote configuré</strong>
            </p>
            <p>
              {setup.optionalLeft} étape{setup.optionalLeft > 1 ? "s" : ""} facultative{setup.optionalLeft > 1 ? "s" : ""} pour l&apos;enrichir.
            </p>
          </div>
          <DismissChecklistButton />
        </div>
        {setup.next && <NextStep step={setup.next} />}
        <StepsDetails setup={setup} />
      </section>
    );
  }

  const focus = mode === "focus";
  return (
    <section className={`${styles.card} ${styles.setup}`} data-mode={mode} aria-labelledby="configuration-titre">
      <div className={styles.setupHead}>
        <div>
          <p className={styles.eyebrow}>{setup.fresh ? "Personnalise ton copilote" : "Configuration du copilote"}</p>
          <h2 id="configuration-titre">{focus ? "Apprends à SwayCall comment tu vends." : "Personnalise ton copilote"}</h2>
          {focus && <p>Plus il connaît ton activité, tes offres et tes arguments, plus ses suggestions sont adaptées à tes rendez-vous.</p>}
        </div>
      </div>
      {setup.determinate ? (
        <div className={styles.progressBlock}>
          <p id="configuration-avancement">
            <strong>{setup.essentialsDone}</strong> sur {setup.essentialsTotal} étapes essentielles
          </p>
          <div
            className={styles.segments}
            role="progressbar"
            aria-labelledby="configuration-avancement"
            aria-valuemin={0}
            aria-valuemax={setup.essentialsTotal}
            aria-valuenow={setup.essentialsDone}
          >
            {setup.steps
              .filter((s) => s.essential)
              .map((s) => (
                <span key={s.key} data-done={s.done === true || undefined} />
              ))}
          </div>
        </div>
      ) : (
        <p className={styles.setupNote}>Avancement indisponible pour le moment : certaines informations n&apos;ont pas pu être chargées.</p>
      )}
      {setup.next && (
        <div className={styles.nextBox}>
          <StepIcon stepKey={setup.next.key} />
          <div>
            <p className={styles.nextLabel}>Prochaine étape</p>
            <p className={styles.nextTitle}>{setup.next.label}</p>
            <p className={styles.nextBenefit}>{setup.next.benefit}</p>
          </div>
        </div>
      )}
      <div className={styles.actions}>
        <Link href={setup.next?.href ?? "/copilote/activite"} className={focus ? styles.primary : styles.secondary}>
          {setup.fresh ? "Personnaliser mon copilote" : "Continuer ma configuration"} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <StepsDetails setup={setup} />
    </section>
  );
}

function StepIcon({ stepKey }: { stepKey: SetupStepKey }) {
  const Icon = STEP_ICONS[stepKey];
  return (
    <span className={styles.stepIcon}>
      <Icon size={17} aria-hidden="true" />
    </span>
  );
}

function NextStep({ step }: { step: SetupStep }) {
  return (
    <Link href={step.href} className={styles.nextStep}>
      <StepIcon stepKey={step.key} />
      <span>
        <span className="sr-only">Prochaine étape : </span>
        <strong>{step.label}</strong>
        <span>{step.benefit}</span>
      </span>
      <ChevronRight size={15} aria-hidden="true" />
    </Link>
  );
}

function StepsDetails({ setup }: { setup: SetupView }) {
  const group = (essential: boolean) => setup.steps.filter((s) => s.essential === essential);
  return (
    <details className={styles.details}>
      <summary>
        Voir toutes les étapes
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <p className={styles.groupLabel}>Essentielles</p>
      <StepList steps={group(true)} />
      <p className={styles.groupLabel}>Pour aller plus loin</p>
      <StepList steps={group(false)} />
      <p className={styles.groupLabel}>Bientôt disponible</p>
      <ul className={styles.stepList}>
        <li data-soon="true">
          <CalendarDays size={14} aria-hidden="true" />
          <span>Connecter Google Agenda ou Calendly</span>
        </li>
        <li data-soon="true">
          <Globe size={14} aria-hidden="true" />
          <span>Pré-remplir ta configuration depuis ton site internet</span>
        </li>
      </ul>
    </details>
  );
}

function StepList({ steps }: { steps: SetupStep[] }) {
  return (
    <ul className={styles.stepList}>
      {steps.map((s) => (
        <li key={s.key} data-done={s.done === true || undefined}>
          {s.done === true ? <Check size={14} aria-hidden="true" /> : <Circle size={13} aria-hidden="true" />}
          {s.done === true ? (
            <span>
              {s.label}
              <span className="sr-only"> (terminée)</span>
            </span>
          ) : (
            <Link href={s.href}>
              {s.label}
              <span className="sr-only">{s.done === null ? " (état inconnu)" : " (à faire)"}</span>
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

/* ---------- Résultats commerciaux ---------- */

function SalesCard({ view }: { view: HomeView }) {
  const sales = view.sales;
  if (!sales) return null;
  const link = (
    <Link href="/performances" className={styles.headingLink}>
      Performances <ArrowUpRight size={13} aria-hidden="true" />
    </Link>
  );
  if (sales.state === "error") {
    return (
      <Panel title="Résultats commerciaux" link={link}>
        <Notice icon={<Tag size={17} aria-hidden="true" />} title="Résultats indisponibles" text="Ils n'ont pas pu être chargés. Recharge la page dans un instant." />
      </Panel>
    );
  }
  const { stats, pending } = sales;
  const pendingLink = pending.firstId && (
    <Link href={`/appels/${pending.firstId}`} className={styles.link}>
      Renseigner {pending.count > 1 ? `${pending.count} résultats` : "le résultat"} <ArrowRight size={13} aria-hidden="true" />
    </Link>
  );
  // Sur l'accueil, les indicateurs n'apparaissent qu'à partir d'une première opportunité conclue (signée ou perdue).
  if (stats.won + stats.lost === 0) {
    const open = stats.open > 0 ? ` Tu as déjà ${stats.open} opportunité${stats.open > 1 ? "s" : ""} en cours.` : "";
    return (
      <Panel title="Résultats commerciaux" link={link}>
        <Notice
          icon={<Tag size={17} aria-hidden="true" />}
          title="Suis tes performances commerciales"
          text={`Renseigne le résultat de tes rendez-vous : chiffre d'affaires signé, contrats et taux de closing se calculeront automatiquement.${open}`}
        >
          {pendingLink}
        </Notice>
      </Panel>
    );
  }
  const decided = stats.won + stats.lost;
  const notes: string[] = [];
  if (stats.closingRate !== null) notes.push(`Closing calculé sur ${decided} opportunité${decided > 1 ? "s" : ""} conclue${decided > 1 ? "s" : ""}.`);
  if (stats.open > 0) notes.push(`${stats.open} en cours, non comptée${stats.open > 1 ? "s" : ""}.`);
  if (stats.wonWithoutAmount > 0) notes.push(`${stats.wonWithoutAmount} contrat${stats.wonWithoutAmount > 1 ? "s" : ""} sans montant.`);
  return (
    <Panel title="Résultats commerciaux" sub="90 derniers jours" link={link}>
      <dl className={styles.metrics}>
        <div>
          <dt>CA signé</dt>
          <dd>{formatEuros(stats.amount)}</dd>
        </div>
        <div>
          <dt>Contrats signés</dt>
          <dd>{stats.won}</dd>
        </div>
        <div>
          <dt>Taux de closing</dt>
          <dd>{stats.closingRate === null ? <span className={styles.metricPending}>Aucune opportunité conclue</span> : formatPercent(stats.closingRate)}</dd>
        </div>
      </dl>
      <div className={styles.panelFoot}>
        {notes.length > 0 && <p className={styles.footNote}>{notes.join(" ")}</p>}
        {pending.count > 0 && pendingLink}
      </div>
    </Panel>
  );
}

/* ---------- Activité ---------- */

function ActivityCard({ view }: { view: HomeView }) {
  const a = view.activity;
  if (!a) return null;
  if (a.state === "error") {
    return (
      <Panel title="Ton activité">
        <Notice icon={<PhoneCall size={17} aria-hidden="true" />} title="Activité indisponible" text="Elle n'a pas pu être chargée. Recharge la page dans un instant." />
      </Panel>
    );
  }
  const value = (n: number | null, render: (n: number) => string) => (n === null ? <span className={styles.metricPending}>Non chargé</span> : render(n));
  return (
    <Panel title="Ton activité" sub="30 derniers jours · appels réels">
      <dl className={styles.metrics} data-cols="2">
        <div>
          <dt>Rendez-vous accompagnés</dt>
          <dd>{a.calls}</dd>
        </div>
        <div>
          <dt>Temps en rendez-vous</dt>
          <dd>{a.seconds > 0 ? formatMinutes(a.seconds) : "0 min"}</dd>
        </div>
        <div>
          <dt>Suggestions reçues</dt>
          <dd>{value(a.suggestions, String)}</dd>
        </div>
        <div>
          <dt>Préparations</dt>
          <dd>{value(a.preparations, String)}</dd>
        </div>
      </dl>
    </Panel>
  );
}

/* ---------- Progression ---------- */

function ProgressCard({ progress }: { progress: NonNullable<HomeView["progress"]> }) {
  return (
    <Panel title="Progression" sub="Suggestions évaluées · 30 derniers jours">
      <p className={styles.progressValue}>
        <strong>
          {progress.useful} sur {progress.rated}
        </strong>{" "}
        jugées utiles
      </p>
    </Panel>
  );
}
