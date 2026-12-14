"use client";

import Link from "next/link";
import StarBorder from "@/components/reactbits/StarBorder";
import { cn } from "@/lib/utils";

/**
 * Bouton d'appel à l'action de la page d'accueil : surface vert très sombre, étoile verte qui fait le tour
 * de la bordure (StarBorder de React Bits). Couleurs lues dans les tokens de la marque.
 */
export function CtaButton({
  href,
  children,
  size = "md",
  variant = "dark",
  className,
}: {
  href: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg";
  /** `light` : bouton blanc, pour le hero sombre. */
  variant?: "dark" | "light";
  className?: string;
}) {
  return (
    <StarBorder
      as={Link}
      href={href}
      color="var(--brand-300)"
      trailColor="var(--brand-500)"
      backgroundColor={variant === "light" ? "#ffffff" : "var(--brand-900)"}
      textColor={variant === "light" ? "var(--brand-900)" : "#ffffff"}
      borderColor={variant === "light" ? "rgb(255 255 255 / 0.6)" : "rgb(255 255 255 / 0.14)"}
      radius={999}
      duration={size === "sm" ? 3.5 : 4.5}
      glow={0.7}
      thickness={size === "lg" ? 1.5 : 1}
      hover="lap"
      sparkle={size === "lg"}
      className={cn(
        "!font-semibold tracking-[-0.01em] whitespace-nowrap",
        size === "sm" && "!px-4 !py-2 text-[13.5px]",
        size === "md" && "!px-6 !py-3 text-[15px]",
        size === "lg" && "!px-7 !py-3.5 text-[16px]",
        className,
      )}
    >
      {children}
    </StarBorder>
  );
}
