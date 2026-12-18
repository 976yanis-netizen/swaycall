import Image from "next/image";
import type { MarketingPath } from "@swaycall/shared/marketing";
import { Check, Mail, Mic, AudioLines } from "lucide-react";
import { PORTRAITS, type PortraitKey } from "../landing/scene-bits";
import styles from "./tools.module.css";

export function Portrait({ face }: { face: PortraitKey }) {
  return <Image alt="" width={40} height={40} src={PORTRAITS[face] + "-avatar.webp"} className="shrink-0 rounded-full bg-secondary" />;
}

export function MessageDraft({ email }: { email?: string }) {
  return (
    <div className={styles.sheet}>
      <div className="flex items-center gap-2 border-b pb-2 text-muted-foreground">
        <Mail size={16} /> Brouillon
      </div>
      <div className="my-2 flex gap-2 border-b pb-2">
        <span className="text-muted-foreground">À</span> <b>{email ?? "Clara"}</b>
      </div>
      <strong>{email ? "Partenariat SwayCall" : "Suite à notre échange"}</strong>
      <div className="mt-1 text-[var(--mk-muted)]">
        {email ? "Bonjour SwayCall, je souhaite en savoir plus sur le programme partenaire…" : "On compare vos devis jeudi à 14 h ?"}
      </div>
    </div>
  );
}

// Le même aperçu sert de miniature et illustre la consigne du formulaire.
function Scene({ path }: { path: MarketingPath }) {
  switch (path) {
    case "/outils/preparation-rendez-vous":
      return (
        <div className={styles.sheet}>
          <div className="flex items-center gap-3 border-b pb-3">
            <Portrait face="provider" />
            <span>
              <b>Clara · Atelier Nord</b>
              <br />
              <span className="text-muted-foreground">Jeudi à 14 h</span>
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2 font-semibold text-brand-800">
            <Check size={16} /> Refonte du site
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="size-4 rounded border border-input" /> Valider le calendrier
          </div>
        </div>
      );
    case "/outils/generateur-questions-decouverte":
      return (
        <div className="grid gap-2">
          <div className={styles.question}>01　Situation actuelle</div>
          <div className={styles.sheet}>
            <strong className="text-brand-700">02　Dernier incident</strong>
            <div className="mt-2 text-pretty">Quand avez-vous dû faire appel à votre développeur pour la dernière fois ?</div>
          </div>
          <div className={styles.question}>03　Impact</div>
        </div>
      );
    case "/outils/generateur-script-vente":
      return (
        <div className={styles.sheet}>
          <div className="flex items-center justify-between font-semibold">
            Découverte <span className="text-brand-700">02 / 06</span>
          </div>
          <div className="my-3 grid grid-cols-6 gap-1">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={"h-1 rounded-full " + (i < 2 ? "bg-brand-500" : "bg-muted")} />
            ))}
          </div>
          <div className="text-pretty">« Comment faites-vous aujourd’hui pour publier vos projets ? »</div>
          <div className="mt-3 border-t pt-2 text-muted-foreground">À suivre · Qualification</div>
        </div>
      );
    case "/outils/generateur-reponses-objections":
      return (
        <div className="grid gap-3">
          <div className="flex items-end gap-2 pr-[6%]">
            <Portrait face="freelance" />
            <div className="rounded-2xl rounded-bl-sm border bg-white px-4 py-3 shadow-sm">Je dois en parler à mon associé.</div>
          </div>
          <div className="ml-[12%] text-balance rounded-2xl rounded-br-sm bg-brand-900 px-4 py-3 font-semibold text-white shadow-md">
            Quels points votre associé voudra‑t‑il valider ?
          </div>
        </div>
      );
    case "/outils/simulateur-vente":
      return (
        <div className="relative flex items-end justify-center">
          <Image
            alt=""
            src={PORTRAITS.founder + ".webp"}
            width={180}
            height={220}
            className="absolute bottom-0 h-[12em] w-auto object-contain [mask-image:linear-gradient(black_72%,transparent)]"
          />
          <div className="relative mt-[7em] flex items-center gap-3 rounded-xl bg-[#0a201aec] px-4 py-3 font-semibold text-white shadow-md">
            <AudioLines size={20} className="shrink-0 text-brand-300" /> Vous pouvez me chiffrer une campagne ?
          </div>
        </div>
      );
    case "/outils/evaluateur-pitch":
      return (
        <div className={styles.sheet}>
          <div className="flex items-center gap-2 font-semibold">
            <Mic size={16} /> Ton pitch <span className="ml-auto">01:00</span>
          </div>
          <svg viewBox="0 0 196 40" className="my-3 w-full stroke-brand-600" aria-hidden="true">
            {[
              2, 5, 4, 6, 13, 9, 15, 12, 8, 7, 3, 4, 2, 6, 15, 18, 8, 6, 10, 9, 4, 5, 2, 4, 8, 12, 6, 15, 10, 9, 5, 4, 1, 3, 8, 4, 7, 12,
              16, 10, 12, 5, 8, 5, 4, 6, 4, 2,
            ].map((h, i) => (
              <path key={i} strokeWidth="2" strokeLinecap="round" d={"M" + (4 * i + 4) + " " + (20 - h) + "v" + 2 * h} />
            ))}
          </svg>
          <div className="flex justify-between border-t pt-2 text-muted-foreground">
            130 mots <span>4 critères</span>
          </div>
        </div>
      );
    case "/outils/generateur-relance":
      return <MessageDraft />;
    case "/outils/analyseur-appel":
      return (
        <div className={styles.sheet}>
          <b className="text-muted-foreground">Prospect</b>
          <div>
            Le <mark className="bg-[#ffecce] text-amber-900">budget</mark> me semble élevé.
          </div>
          <div className="mt-3 border-t pt-2">
            <b className="text-brand-800">Toi</b>
          </div>
          <div>
            On compare les options <mark className="bg-brand-100 text-brand-900">jeudi</mark> ?
          </div>
        </div>
      );
    case "/outils/calculateur-taux-closing":
      return (
        <div className={styles.sheet}>
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 40 40" className="w-[30%] shrink-0 -rotate-90 fill-none stroke-4" aria-hidden="true">
              <circle cx="20" cy="20" r="17" className="stroke-muted" />
              <circle cx="20" cy="20" r="17" className="stroke-brand-500" pathLength="100" strokeDasharray="37.5 100" />
            </svg>
            <div>
              <b className="text-[1.65em] tracking-tight">37,5 %</b>
              <br />
              de closing
            </div>
          </div>
          <div className="mt-3 border-t pt-3">3 ventes sur 8 rendez-vous</div>
        </div>
      );
    case "/outils/calculateur-ca-potentiel":
      return (
        <div className={styles.sheet}>
          <div className="mb-3 border-b pb-2 font-bold">CA mensuel estimé</div>
          <div className="flex justify-between">
            À 10 % <b>2 000 €</b>
          </div>
          <div className="mb-3 mt-1.5 h-2 w-2/3 rounded-full bg-[#9cafab]" />
          <div className="flex justify-between text-brand-800">
            À 15 % <b>3 000 €</b>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-brand-500" />
        </div>
      );
  }
}

export function ToolPreview({ path, compact = false }: { path: MarketingPath; compact?: boolean }) {
  return (
    <div className={styles.preview} data-compact={compact || undefined} aria-hidden={compact || undefined}>
      <div className={styles.scene}>
        <Scene path={path} />
      </div>
    </div>
  );
}
