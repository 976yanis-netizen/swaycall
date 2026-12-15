import { ArrowRight } from "lucide-react";
import { CopilotOrb } from "@/components/brand/copilot-orb";

/*
 * Composants visuels de la page d'accueil (serveur, sans JavaScript côté client).
 * Les données affichées sont des exemples, étiquetés comme tels, sur un seul fil :
 * un devis pour la refonte d'un site.
 */

const SWAPS = [
  { not: "Une extension Chrome", yes: "Une meilleure capacité à convaincre" },
  { not: "Une intelligence artificielle", yes: "Un avantage commercial" },
  { not: "Des suggestions en temps réel", yes: "Les bons mots au bon moment" },
  { not: "Des analyses de conversations", yes: "Une meilleure performance commerciale" },
  { not: "Un outil de transcription", yes: "Davantage de contrats signés" },
];

/**
 * Transformation : chaque ligne « ce qu'on ne vend pas » rejoint l'orbe du copilote au centre,
 * qui ressort « ce qu'on te donne ».
 */
export function PromiseTable() {
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-card ring-1 ring-border">
      <div className="grid grid-cols-2 border-b border-border bg-background text-[12px] font-bold tracking-[0.02em] text-muted-foreground md:grid-cols-[1fr_140px_1fr]">
        <span className="px-5 py-3.5 sm:px-8">Ce qu&apos;on ne vend pas</span>
        <span className="hidden md:block" />
        <span className="px-5 py-3.5 text-brand-700 sm:px-8">Ce qu&apos;on te donne</span>
      </div>

      <div className="relative">
        {/* Colonne centrale : un filet vertical et l'orbe (grand écran) */}
        <div aria-hidden="true" className="absolute inset-y-0 left-1/2 hidden w-[140px] -translate-x-1/2 md:block">
          <span className="absolute inset-y-4 left-1/2 w-px -translate-x-1/2 bg-[linear-gradient(to_bottom,transparent,var(--brand-300),transparent)]" />
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-card p-2 ring-1 ring-border">
            <CopilotOrb size={64} state="ready" />
          </span>
        </div>

        <ul>
          {SWAPS.map((s) => (
            <li key={s.not} className="group grid grid-cols-2 items-center border-b border-border last:border-b-0 md:grid-cols-[1fr_140px_1fr]">
              <span className="px-5 py-4 text-[14px] text-muted-foreground line-through decoration-foreground/20 sm:px-8 sm:text-[15px]">{s.not}</span>
              {/* Filets qui entrent dans l'orbe puis en ressortent */}
              <span aria-hidden="true" className="relative hidden h-px md:block">
                <span className="absolute top-0 left-0 h-px w-[38%] bg-[linear-gradient(to_right,var(--border),var(--brand-300))]" />
                <span className="absolute top-0 right-0 h-px w-[38%] bg-[linear-gradient(to_right,var(--brand-300),var(--brand-500))]" />
              </span>
              <span className="flex items-center gap-2.5 px-5 py-4 text-[14.5px] font-bold tracking-[-0.01em] transition-colors group-hover:text-brand-700 sm:px-8 sm:text-[17px]">
                <ArrowRight className="hidden size-4 shrink-0 text-brand-500 transition-transform group-hover:translate-x-0.5 sm:block md:hidden" />
                {s.yes}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
