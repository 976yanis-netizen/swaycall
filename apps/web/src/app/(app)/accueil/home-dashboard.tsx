import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  ClipboardList,
  MessageSquareCheck,
  Minus,
  PhoneCall,
} from "lucide-react";
import { CALL_STATUS_LABELS } from "@swaycall/shared";
import { LogoMark } from "@/components/brand/logo";
import { DismissChecklistButton, ShowChecklistButton } from "./dismiss-checklist";
import { PeriodSelect } from "./period-select";
import { formatCallDate, type HomeView, type Metric } from "./home-rules";
import styles from "./accueil.module.css";

export function HomeDashboard({ view }: { view: HomeView }) {
  const now = new Date(view.now);
  return (
    <main id="contenu" className={styles.page}>
      <div className={styles.inner}>
        <ActivityBanner view={view} />

        <header className={styles.welcome}>
          <span className={styles.mark}>
            <LogoMark className={styles.markSymbol} />
          </span>
          <h1>{view.greeting}</h1>
          <p>{view.sentence}</p>
          <Link href={view.action.href} className={styles.primary}>
            {view.action.label}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </header>

        <div className={styles.work}>
          <div className={styles.stack}>
            <PreparationsSection view={view} />
            <CallsSection view={view} now={now} />
          </div>
          {(view.progress || view.setup) && (
            <div className={styles.stack}>
              {view.progress && <ProgressSection progress={view.progress} />}
              {view.setup && <SetupSection setup={view.setup} />}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

/* ---------- Performances commerciales ---------- */

function ActivityBanner({ view }: { view: HomeView }) {
  return (
    <section className={styles.activity} aria-labelledby="performances-titre">
      <h2 id="performances-titre" className="sr-only">
        Performances commerciales
      </h2>
      <div className={styles.activityHead}>
        <PeriodSelect value={view.period} />
        <Link href="/performances" className={styles.activityLink}>
          Voir les performances <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <dl className={styles.metrics}>
        {view.metrics.map((m) => (
          <MetricItem key={m.key} metric={m} />
        ))}
      </dl>
      {view.reportNote && <p className={styles.reportNote}>{view.reportNote}</p>}
    </section>
  );
}

function MetricItem({ metric }: { metric: Metric }) {
  return (
    <div className={styles.metric}>
      <dt>{metric.label}</dt>
      <dd>
        {metric.state === "unavailable" ? (
          <span className={styles.metricValue}>
            <span aria-hidden="true">—</span>
            <span className="sr-only">Indisponible</span>
          </span>
        ) : (
          <>
            <span className={styles.metricValue}>{metric.display}</span>
            {metric.trend && (
              <span className={styles.metricTrend} data-direction={metric.trend.direction}>
                {metric.trend.direction === "up" ? (
                  <ArrowUpRight size={14} aria-hidden="true" />
                ) : metric.trend.direction === "down" ? (
                  <ArrowDownRight size={14} aria-hidden="true" />
                ) : (
                  <Minus size={14} aria-hidden="true" />
                )}
                <span>
                  <span className="sr-only">
                    {metric.trend.direction === "up" ? "Hausse : " : metric.trend.direction === "down" ? "Baisse : " : "Variation : "}
                  </span>
                  {metric.trend.label}
                </span>
              </span>
            )}
          </>
        )}
      </dd>
    </div>
  );
}

/* ---------- Préparations ---------- */

function PreparationsSection({ view }: { view: HomeView }) {
  const prep = view.preparations;
  const hasRows = prep.state === "ok" && prep.rows.length > 0;
  return (
    <section className={styles.panel} aria-labelledby="preparations-titre">
      <div className={styles.sectionHead}>
        <div>
          <h2 id="preparations-titre">Préparations d&apos;appel</h2>
          {hasRows && <p>À retrouver dans l&apos;extension au moment de l&apos;appel.</p>}
        </div>
        {hasRows && (
          <Link href="/preparation" className={styles.headingLink}>
            Toutes les préparations <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        )}
      </div>
      {prep.state === "error" ? (
        <Hint icon={<ClipboardList size={17} aria-hidden="true" />} title="Préparations indisponibles" text="Elles n'ont pas pu être chargées pour le moment.">
          <Link href="/preparation" className={styles.link}>
            Ouvrir mes préparations <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </Hint>
      ) : prep.rows.length === 0 ? (
        <Hint
          icon={<ClipboardList size={17} aria-hidden="true" />}
          title="Aucune préparation enregistrée"
          text="Renseigne ton prospect, le contexte et l'objectif de l'appel pour les retrouver dans Google Meet."
        >
          {view.action.href !== "/preparation/nouvelle" && (
            <Link href="/preparation/nouvelle" className={styles.link}>
              Préparer un rendez-vous <ArrowRight size={13} aria-hidden="true" />
            </Link>
          )}
        </Hint>
      ) : (
        <ul className={styles.list}>
          {prep.rows.map((p) => (
            <li key={p.id}>
              <Link href={`/preparation/${p.id}`} className={styles.row}>
                <span className={styles.rowIcon}>
                  <ClipboardList size={17} aria-hidden="true" />
                </span>
                <span className={styles.rowBody}>
                  <strong>{p.name}</strong>
                  {p.meta && <span>{p.meta}</span>}
                  {p.objective && <span className={styles.rowObjective}>{p.objective}</span>}
                </span>
                <span className={styles.rowState} data-state={p.ready ? "ready" : "todo"}>
                  {p.ready && <Check size={13} aria-hidden="true" />}
                  {p.ready ? "Prête" : "À compléter"}
                </span>
                <ChevronRight size={15} className={styles.rowChevron} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------- Derniers rendez-vous ---------- */

function CallsSection({ view, now }: { view: HomeView; now: Date }) {
  const calls = view.calls;
  const hasRows = calls.state === "ok" && calls.rows.length > 0;
  const emptyText =
    view.extensionSession === true
      ? "Lance le copilote depuis l'extension dans Google Meet pour enregistrer ton premier appel."
      : view.extensionSession === false
        ? "Après la connexion de l'extension, lance le copilote dans Google Meet pour enregistrer ton premier appel."
        : "Lance le copilote depuis l'extension dans Google Meet : tes rendez-vous s'afficheront ici.";
  return (
    <section className={styles.panel} aria-labelledby="appels-titre">
      <div className={styles.sectionHead}>
        <div>
          <h2 id="appels-titre">Derniers rendez-vous</h2>
        </div>
        {hasRows && (
          <Link href="/appels" className={styles.headingLink}>
            Tous les appels <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        )}
      </div>
      {calls.state === "error" ? (
        <Hint icon={<PhoneCall size={17} aria-hidden="true" />} title="Historique indisponible" text="Ton historique n'a pas pu être chargé pour le moment.">
          <Link href="/appels" className={styles.link}>
            Mes appels <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </Hint>
      ) : calls.rows.length === 0 ? (
        <Hint icon={<PhoneCall size={17} aria-hidden="true" />} title="Tes appels apparaîtront ici" text={emptyText} />
      ) : (
        <ul className={`${styles.list} ${styles.callList}`}>
          {calls.rows.map((c) => (
            <li key={c.id}>
              <Link href={`/appels/${c.id}`} className={styles.row}>
                <span className={styles.rowIcon}>
                  {c.initial ? (
                    <span className={styles.initials} aria-hidden="true">
                      {c.initial}
                    </span>
                  ) : (
                    <PhoneCall size={16} aria-hidden="true" />
                  )}
                </span>
                <span className={styles.rowBody}>
                  <strong>{c.name}</strong>
                  {c.meta && <span>{c.meta}</span>}
                </span>
                <span className={styles.callTime}>
                  {c.status && <span>{CALL_STATUS_LABELS[c.status] ?? c.status}</span>}
                  <time dateTime={c.startedAt}>{formatCallDate(c.startedAt, now)}</time>
                </span>
                <ChevronRight size={15} className={styles.rowChevron} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------- Progression ---------- */

function ProgressSection({ progress }: { progress: NonNullable<HomeView["progress"]> }) {
  return (
    <section className={styles.panel} aria-labelledby="progression-titre">
      <div className={styles.sectionHead}>
        <div>
          <h2 id="progression-titre">Progression</h2>
        </div>
      </div>
      <div className={styles.feedback}>
        <span className={styles.rowIcon}>
          <MessageSquareCheck size={17} aria-hidden="true" />
        </span>
        <div>
          {progress.state === "error" ? (
            <>
              <p className={styles.hintTitle}>Évaluations indisponibles</p>
              <p>Les retours sur tes suggestions n&apos;ont pas pu être chargés pour le moment.</p>
            </>
          ) : progress.rated > 0 ? (
            <>
              <p className={styles.feedbackValue}>
                <strong>
                  {progress.useful} sur {progress.rated}
                </strong>{" "}
                jugées utiles
              </p>
              <p>Suggestions évaluées · 30 derniers jours</p>
            </>
          ) : (
            <>
              <p className={styles.hintTitle}>Aucune suggestion évaluée sur 30 jours</p>
              <p>Après un rendez-vous, ouvre-le dans Mes appels et note ses suggestions dans l&apos;onglet Suggestions.</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- Configurer mon copilote ---------- */

function SetupSection({ setup }: { setup: NonNullable<HomeView["setup"]> }) {
  const total = setup.steps.length;
  if (setup.hidden) {
    return (
      <section className={styles.panel} aria-labelledby="configuration-titre">
        <div className={styles.reminder}>
          <p>
            <strong id="configuration-titre">Configurer mon copilote</strong>
            {setup.determinate && (
              <>
                {" · "}
                {stepsLabel(setup.doneCount, total)}
              </>
            )}
          </p>
          <ShowChecklistButton />
        </div>
      </section>
    );
  }
  return (
    <section className={`${styles.panel} ${styles.setup}`} aria-labelledby="configuration-titre">
      <div className={styles.sectionHead}>
        <div>
          <h2 id="configuration-titre">Configurer mon copilote</h2>
        </div>
        <DismissChecklistButton />
      </div>
      <div className={styles.setupBody}>
        {setup.determinate ? (
          <>
            <p className={styles.setupCaption} id="configuration-avancement">
              {stepsLabel(setup.doneCount, total)}
            </p>
            <progress max={total} value={setup.doneCount} aria-labelledby="configuration-avancement" />
          </>
        ) : (
          <p className={styles.setupCaption} style={{ marginBottom: 8 }}>
            Avancement indisponible pour le moment. Tu peux reprendre ta configuration depuis Mon copilote.
          </p>
        )}
        {setup.nextStep ? (
          <Link href={setup.nextStep.href} className={styles.nextStep}>
            <Circle size={13} aria-hidden="true" />
            <span>
              <span className="sr-only">Prochaine étape : </span>
              {setup.nextStep.label}
            </span>
            <ChevronRight size={14} aria-hidden="true" />
          </Link>
        ) : (
          !setup.determinate && (
            <Link href="/copilote" className={styles.nextStep}>
              <Circle size={13} aria-hidden="true" />
              <span>Ouvrir Mon copilote</span>
              <ChevronRight size={14} aria-hidden="true" />
            </Link>
          )
        )}
        <details className={styles.details}>
          <summary>
            Toutes les étapes
            <ChevronDown size={14} aria-hidden="true" />
          </summary>
          <ul>
            {setup.steps.map((s) => (
              <li key={s.key} data-done={s.done === true}>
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
        </details>
      </div>
    </section>
  );
}

const stepsLabel = (done: number, total: number) => `${done} étape${done > 1 ? "s" : ""} sur ${total}`;

/* ---------- Message d'état ---------- */

function Hint({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className={styles.hint}>
      <span className={styles.rowIcon}>{icon}</span>
      <div>
        <p className={styles.hintTitle}>{title}</p>
        <p>{text}</p>
        {children}
      </div>
    </div>
  );
}
