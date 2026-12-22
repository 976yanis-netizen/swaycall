"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Ellipsis, LifeBuoy, RotateCcw } from "lucide-react";
import { AppelsIcon, ConnaissancesIcon, DocumentIcon, OffresIcon, PerformancesIcon } from "@/components/brand/app-icons";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { LogoMark } from "@/components/brand/logo";
import { WebcamScene } from "@/components/landing/call-scene";
import { DEMO_NAMES } from "@/components/landing/demo-call";
import { useReducedMotion } from "@/components/landing/use-reduced-motion";
import styles from "./product-tour.module.css";

/*
 * Scènes animées de la visite. Chaque scène se joue une fois à l'arrivée sur l'écran, puis reste sur son image finale
 * (pas de boucle). En mouvement réduit, l'image finale s'affiche directement.
 * Données fictives, écrites ici et nulle part ailleurs : rien n'est lu ni enregistré dans le compte.
 */

/** Retard d'apparition d'un élément (ms). */
const at = (ms: number) => ({ ["--at" as string]: `${ms}ms` });

/** Déroulé d'une scène : renvoie le nombre de repères déjà passés. Changer `run` rejoue la scène. */
function useBeats(marks: readonly number[], run = 0) {
  const reduced = useReducedMotion();
  const [state, setState] = useState({ run, beat: 0 });
  useEffect(() => {
    if (reduced) return;
    const timers = marks.map((ms, i) => setTimeout(() => setState({ run, beat: i + 1 }), ms));
    return () => timers.forEach(clearTimeout);
  }, [marks, run, reduced]);
  if (reduced) return marks.length;
  return state.run === run ? state.beat : 0;
}

/* ---------- 1. Bienvenue ---------- */

export function WelcomeScene() {
  return (
    <div className={styles.welcome} aria-hidden="true">
      <div className={styles.halo} />
      <div className={styles.persona}>
        <Image src="/accueil/personnage-casque.webp" alt="" fill sizes="480px" priority />
      </div>

      <div className={`${styles.float} ${styles.floatPrep}`} style={{ ...at(550), ["--depth" as string]: "26px" }}>
        <div className={styles.tile}>
          <span className={styles.tileIcon}>
            <DocumentIcon className="size-[18px]" />
          </span>
          <span className={styles.tileText}>
            <strong>Rendez-vous découverte</strong>
            <span className={styles.ready}>Préparation prête</span>
          </span>
        </div>
      </div>

      <div className={`${styles.float} ${styles.floatCopilot}`} style={{ ...at(850), ["--depth" as string]: "-34px" }}>
        <div className={styles.tile}>
          <CopilotOrb size={34} state="ready" />
          <span className={styles.tileText}>
            <strong>Ton copilote</strong>
            <span>Prêt à t&apos;accompagner</span>
          </span>
        </div>
      </div>

      <div className={`${styles.float} ${styles.floatCall}`} style={{ ...at(1150), ["--depth" as string]: "44px" }}>
        <div className={styles.tile}>
          <span className={styles.tileIcon}>
            <AppelsIcon className="size-[18px]" />
          </span>
          <span className={styles.tileText}>
            <strong>{DEMO_NAMES.prospect}</strong>
            <span>Appel terminé, 32 min</span>
          </span>
          <span className={styles.won}>Contrat signé</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- 2. Avant l'appel ---------- */

const PREPARE_MARKS = [3300] as const;

export function PrepareScene() {
  const ready = useBeats(PREPARE_MARKS) >= 1;
  return (
    <div className={styles.light} aria-hidden="true">
      <article className={styles.sheet}>
        <header className={styles.sheetHead}>
          <span className={styles.date}>
            <strong>14</strong>
            <span>janv</span>
          </span>
          <span className={styles.tileText}>
            <strong>Rendez-vous découverte</strong>
            <span>
              {DEMO_NAMES.prospect} · {DEMO_NAMES.company}
            </span>
          </span>
          <span className={styles.status} data-ready={ready || undefined}>
            {ready ? "Prêt" : "À préparer"}
          </span>
        </header>

        <div className={styles.goal} style={at(700)}>
          <span className={styles.fieldLabel}>Objectif</span>
          <p>
            Valider le périmètre et <mark style={at(1100)}>fixer la prochaine étape</mark>
          </p>
        </div>

        <div className={styles.slot}>
          <div className={styles.dock} style={{ ...at(1300), ["--from-x" as string]: "46%", ["--from-y" as string]: "-70px", ["--tilt" as string]: "5deg" }}>
            <span className={styles.tileIcon}>
              <OffresIcon className="size-[18px]" />
            </span>
            <span className={styles.tileText}>
              <span>Mes offres</span>
              <strong>Refonte de site et suivi 3 mois</strong>
            </span>
            <Check className={styles.docked} size={17} strokeWidth={2.6} />
          </div>
        </div>

        <div className={styles.slot}>
          <div className={styles.dock} style={{ ...at(2100), ["--from-x" as string]: "-42%", ["--from-y" as string]: "80px", ["--tilt" as string]: "-5deg" }}>
            <span className={styles.tileIcon}>
              <ConnaissancesIcon className="size-[18px]" />
            </span>
            <span className={styles.tileText}>
              <span>Base de connaissances</span>
              <strong>Répondre à « j&apos;ai un devis moins cher »</strong>
            </span>
            <Check className={styles.docked} size={17} strokeWidth={2.6} />
          </div>
        </div>

        <footer className={styles.sheetFoot} data-ready={ready || undefined}>
          <CopilotOrb size={26} state={ready ? "live" : "idle"} />
          <span>{ready ? "Mon copilote a tout ce qu'il lui faut" : "Mon copilote prend connaissance du rendez-vous"}</span>
        </footer>
      </article>
      <p className={styles.sample}>Données d&apos;exemple</p>
    </div>
  );
}

/* ---------- 3. Pendant l'appel ---------- */

/** Barre, objection dite, réplique, relance du prospect, seconde réplique, fin. */
const LIVE_MARKS = [450, 1100, 2900, 7000, 8900, 12200] as const;

/** Texte révélé mot par mot, comme la lecture guidée du prompteur. `**` entoure les mots clés. */
function Words({ text, step = 45 }: { text: string; step?: number }) {
  const parts = text.split("**");
  const before = parts.map((_, i) => parts.slice(0, i).join(" ").split(/ +/).filter(Boolean).length);
  return parts.map((part, p) => {
    const words = part.split(/( +)/).map((w, i, all) =>
      /^ *$/.test(w) ? (
        w
      ) : (
        <span key={i} className={styles.word} style={at((before[p]! + all.slice(0, i).filter((x) => x.trim()).length) * step)}>
          {w}
        </span>
      ),
    );
    return p % 2 ? (
      <strong key={p} className={styles.key} style={at(before[p]! * step + 350)}>
        {words}
      </strong>
    ) : (
      <span key={p}>{words}</span>
    );
  });
}

const CUES = [
  {
    kind: "Objection",
    color: "var(--sg-objection)",
    title: "Devis concurrent",
    say: "Je comprends. Est-ce que ce devis inclut **le suivi après la mise en ligne**\u00a0?",
  },
  {
    kind: "Signal d'intérêt",
    color: "var(--sg-buying-signal)",
    title: "Suivi",
    say: "C'est justement compris chez nous : **3\u00a0mois de suivi**. On fixe la date de lancement\u00a0?",
  },
] as const;

export function LiveScene() {
  const [run, setRun] = useState(0);
  const beat = useBeats(LIVE_MARKS, run);
  const cueIndex = beat >= 5 ? 1 : beat >= 3 ? 0 : null;
  const cue = cueIndex === null ? null : CUES[cueIndex]!;
  const caption = beat >= 4 ? "Non, rien n'est prévu ensuite." : beat >= 2 ? "J'ai reçu un devis moins cher." : null;
  const speaking = beat === 2 || beat === 4;

  return (
    <div className={styles.live}>
      <div className={styles.liveVisual} aria-hidden="true">
        <WebcamScene className={styles.webcam} portraitClassName={styles.prospect}>
          {/* Reprise du prompteur de l'extension (apps/extension, .sc-pbar et .sc-pcard) en mode démonstration. */}
          <div className={styles.prompter}>
            {beat >= 1 && (
              <div className={styles.bar}>
                <span className={styles.barLogo}>
                  <LogoMark className="size-[17px]" />
                </span>
                <span className={styles.barStatus}>Démo</span>
                {cueIndex === 1 && (
                  <span className={styles.barNav}>
                    <ChevronLeft size={15} /> 2/2 <ChevronRight size={15} />
                  </span>
                )}
                <span className={styles.barSep} />
                <span className={styles.barHelp}>
                  <LifeBuoy size={14} /> Aide
                </span>
                <span className={styles.barMore}>
                  <Ellipsis size={16} />
                </span>
              </div>
            )}
            {cue && (
              <article key={`${run}-${cueIndex}`} className={styles.cue}>
                <p className={styles.cueHead}>
                  <span className={styles.cueKind} style={{ ["--kind" as string]: cue.color }}>
                    {cue.kind}
                  </span>
                  {cue.title}
                </p>
                <p className={styles.quote}>
                  <span className={styles.qmark}>«</span>&nbsp;
                <Words text={cue.say} />
                &nbsp;<span className={styles.qmark}>»</span>
                </p>
                <p className={styles.why}>
                  Pourquoi cette réponse ? <ChevronDown size={14} />
                </p>
              </article>
            )}
          </div>

          {caption && (
            <div key={caption} className={styles.caption} data-speaking={speaking || undefined}>
              <span className={styles.voice}>
                <i />
                <i />
                <i />
              </span>
              <span>
                <strong>{DEMO_NAMES.prospect}</strong>
                <Words text={caption} step={110} />
              </span>
            </div>
          )}
        </WebcamScene>
      </div>
      <span className={styles.demoTag}>Démonstration<span>, aucun son capté</span></span>
      {beat >= LIVE_MARKS.length && (
        <button type="button" className={styles.replay} onClick={() => setRun((r) => r + 1)}>
          <RotateCcw size={14} /> Revoir
        </button>
      )}
    </div>
  );
}

/* ---------- 4. Après l'appel ---------- */

const AFTER_MARKS = [1500, 2100] as const;

/** Nombre qui monte jusqu'à sa valeur ; part directement de la valeur finale en mouvement réduit. */
function CountUp({ from, to, active, format }: { from: number; to: number; active: boolean; format: (n: number) => string }) {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(from);
  useEffect(() => {
    if (!active || reduced) return;
    const started = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, now - started) / 900);
      setValue(from + (to - from) * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [active, from, to, reduced]);
  return <>{format(Math.round(reduced ? to : value))}</>;
}

const euros = (n: number) => `${n.toLocaleString("fr-FR")} €`;

export function AfterScene() {
  const beat = useBeats(AFTER_MARKS);
  const signed = beat >= 2;
  const rows = [
    { name: DEMO_NAMES.prospect, detail: `${DEMO_NAMES.company} · 32 min`, outcome: signed ? "Contrat signé" : "Résultat ?", tone: signed ? "won" : "todo" },
    { name: "Hugo Perrin", detail: "Studio Vega · 24 min", outcome: "Perdu", tone: "lost" },
    { name: "Lina Faure", detail: "Maison Olive · 41 min", outcome: "Contrat signé", tone: "won" },
  ];
  return (
    <div className={styles.light} aria-hidden="true">
      <div className={styles.after}>
        <section className={styles.history}>
          <h3>
            <AppelsIcon className="size-[17px]" /> Mes appels
          </h3>
          <ul>
            {rows.map((r, i) => (
              <li key={r.name} style={at(250 + i * 160)}>
                <span className={styles.avatar}>{r.name.split(" ").map((w) => w[0])}</span>
                <span className={styles.tileText}>
                  <strong>{r.name}</strong>
                  <span>{r.detail}</span>
                </span>
                <span key={r.outcome} className={styles.outcome} data-tone={r.tone} data-press={(i === 0 && beat === 1) || undefined} data-new={(i === 0 && signed) || undefined}>
                  {r.outcome}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.results} style={at(900)}>
          <h3>
            <PerformancesIcon className="size-[17px]" /> Performances
          </h3>
          <p className={styles.amount}>
            <CountUp from={1900} to={4800} active={signed} format={euros} />
          </p>
          <p className={styles.amountLabel}>CA signé</p>
          <dl>
            <div>
              <dt>Contrats signés</dt>
              <dd>{signed ? 2 : 1}</dd>
            </div>
            <div>
              <dt>Taux de closing</dt>
              <dd>
                <CountUp from={50} to={67} active={signed} format={(n) => `${n} %`} />
              </dd>
            </div>
          </dl>
          <span className={styles.gauge}>
            <span style={{ transform: `scaleX(${signed ? 0.67 : 0.5})` }} />
          </span>
        </section>
      </div>
      <p className={styles.sample}>
        Données d&apos;exemple. <span>Coaching : bientôt disponible.</span>
      </p>
    </div>
  );
}
