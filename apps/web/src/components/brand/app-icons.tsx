import { cn } from "@/lib/utils";

/**
 * Icônes maison SwayCall (traits arrondis). Les PNG de public/icons servent de masque :
 * la couleur suit `currentColor`, comme une icône Lucide, ce qui permet de les teinter selon l'état.
 */
export type AppIconName =
  | "accueil"
  | "aide"
  | "appels"
  | "coaching"
  | "copilote"
  | "document"
  | "parametres"
  | "performances";

export type IconComponent = React.ComponentType<{ className?: string }>;

function makeIcon(name: AppIconName): IconComponent {
  function AppIcon({ className }: { className?: string }) {
    const mask = `url(/icons/${name}.png) center / contain no-repeat`;
    return (
      <span
        aria-hidden="true"
        className={cn("inline-block size-5 shrink-0 bg-current", className)}
        style={{ mask, WebkitMask: mask }}
      />
    );
  }
  AppIcon.displayName = `AppIcon(${name})`;
  return AppIcon;
}

export const AccueilIcon = makeIcon("accueil");
export const AideIcon = makeIcon("aide");
export const AppelsIcon = makeIcon("appels");
export const CoachingIcon = makeIcon("coaching");
export const CopiloteIcon = makeIcon("copilote");
export const DocumentIcon = makeIcon("document");
export const ParametresIcon = makeIcon("parametres");
export const PerformancesIcon = makeIcon("performances");
