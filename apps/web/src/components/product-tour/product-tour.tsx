"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { toast } from "sonner";
import { Logo } from "@/components/brand/logo";
import { AfterScene, LiveScene, PrepareScene, WelcomeScene } from "./scenes";
import { clampStep, nextAction, tourSteps, type TourSceneKey } from "./tour-steps";
import styles from "./product-tour.module.css";

const SCENES: Record<TourSceneKey, React.ComponentType> = {
  welcome: WelcomeScene,
  prepare: PrepareScene,
  live: LiveScene,
  after: AfterScene,
};

/** Durée du fondu entre deux écrans (voir `.scene[data-leaving]`). */
const LEAVE_MS = 420;

/** « rendez-vous » ne se coupe pas au trait d'union en fin de ligne. */
const keepTogether = (text: string) =>
  text.split(/(rendez-vous)/).map((part, i) => (part === "rendez-vous" ? <span key={i} className="whitespace-nowrap">{part}</span> : part));

/**
 * Visite guidée de SwayCall : une fenêtre posée sur le vrai tableau de bord, quatre écrans animés.
 * Purement visuelle : données d'exemple locales, aucune capture, aucune requête, aucune écriture dans le compte.
 */
export function ProductTour({
  open,
  onClose,
  firstName,
  extension,
}: {
  open: boolean;
  onClose: () => void;
  firstName: string | null;
  extension: boolean | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const steps = useMemo(() => tourSteps(firstName), [firstName]);
  const [{ index, leaving, direction }, setView] = useState<{ index: number; leaving: number | null; direction: 1 | -1 }>({
    index: 0,
    leaving: null,
    direction: 1,
  });
  const [finished, setFinished] = useState(false);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const step = steps[index]!;
  const last = index === steps.length - 1;
  const suggestion = last ? nextAction(extension) : null;

  const go = (target: number) =>
    setView((v) => {
      const next = clampStep(target, steps.length);
      return next === v.index ? v : { index: next, leaving: v.index, direction: next > v.index ? 1 : -1 };
    });

  // Le bouton retour disparaît sur le premier écran : le focus passe sur l'action principale.
  const back = () => {
    if (index === 1) primaryRef.current?.focus();
    go(index - 1);
  };

  useEffect(() => {
    if (leaving === null) return;
    const timer = setTimeout(() => setView((v) => ({ ...v, leaving: null })), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving, index]);

  const skip = () => {
    onClose();
    toast("Visite fermée", { description: "Tu peux la revoir à tout moment depuis « Aide et feedback »." });
  };
  const complete = () => {
    setFinished(true);
    onClose();
  };
  const finish = () => {
    complete();
    if (pathname !== "/accueil") router.push("/accueil");
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight" && !last) go(index + 1);
    if (e.key === "ArrowLeft") go(index - 1);
  };

  // Profondeur : les plans de la scène suivent légèrement le pointeur (écrit en CSS, sans nouveau rendu).
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--px", ((e.clientX - box.left) / box.width - 0.5).toFixed(3));
    e.currentTarget.style.setProperty("--py", ((e.clientY - box.top) / box.height - 0.5).toFixed(3));
  };
  const onPointerLeave = () => {
    stageRef.current?.style.setProperty("--px", "0");
    stageRef.current?.style.setProperty("--py", "0");
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && skip()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={styles.overlay} />
        <DialogPrimitive.Content
          className={styles.window}
          data-finished={finished || undefined}
          onKeyDown={onKeyDown}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            primaryRef.current?.focus({ preventScroll: true });
          }}
          // Un clic à côté ne ferme pas la visite par erreur : « Passer » et Échap sont là pour ça.
          onInteractOutside={(e) => e.preventDefault()}
        >
          <div ref={stageRef} className={styles.stage} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
            {steps.map((s, i) => {
              if (i !== index && i !== leaving) return null;
              const Scene = SCENES[s.key];
              return (
                <div key={s.key} className={styles.scene} data-leaving={i !== index || undefined} style={{ ["--dir" as string]: direction }} inert={i !== index}>
                  <Scene />
                </div>
              );
            })}
          </div>

          <div className={styles.panel}>
            <div className={styles.panelTop}>
              <Logo className="h-[22px]" />
            </div>

            <div className={styles.copy} aria-live="polite">
              <div key={step.key} className={styles.copyIn} style={{ ["--dir" as string]: direction }}>
                {step.moment && <p className={styles.moment}>{step.moment}</p>}
                <DialogPrimitive.Title className={styles.title}>{keepTogether(step.title)}</DialogPrimitive.Title>
                <DialogPrimitive.Description className={styles.description}>{step.description}</DialogPrimitive.Description>
                {suggestion && (
                  <Link href={suggestion.href} className={styles.suggestion} onClick={complete}>
                    {suggestion.label} <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>

            <div className={styles.footer}>
              <div className={styles.actions}>
                {index > 0 && (
                  <button type="button" className={styles.back} onClick={back} aria-label="Étape précédente">
                    <ArrowLeft size={18} aria-hidden="true" />
                  </button>
                )}
                <button ref={primaryRef} type="button" className={styles.primary} onClick={() => (last ? finish() : go(index + 1))}>
                  {step.action}
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
              <ol className={styles.dots} aria-label="Étapes de la visite">
                {steps.map((s, i) => (
                  <li key={s.key}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-label={`Étape ${i + 1} sur ${steps.length} : ${s.label}`}
                      aria-current={i === index ? "step" : undefined}
                      data-done={i < index || undefined}
                    >
                      <span />
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <button type="button" className={styles.skip} onClick={skip}>
            Passer <X size={15} aria-hidden="true" />
          </button>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
