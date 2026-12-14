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

/** Icônes vectorielles maison (même trait que les précédentes), dessinées en `currentColor`. */
function makeSvgIcon(label: string, children: React.ReactNode): IconComponent {
  function SvgIcon({ className }: { className?: string }) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={cn("size-5 shrink-0", className)}
      >
        {children}
      </svg>
    );
  }
  SvgIcon.displayName = `AppIcon(${label})`;
  return SvgIcon;
}

export const ConnaissancesIcon = makeSvgIcon(
  "connaissances",
  <>
    <path d="M12 5.2C9.5 3.4 6.4 3 3.9 3.9A2 2 0 0 0 2.6 5.8v12a1.5 1.5 0 0 0 2 1.4c2.6-.8 5-.3 7.4 1.3 2.4-1.6 4.8-2.1 7.4-1.3a1.5 1.5 0 0 0 2-1.4v-12a2 2 0 0 0-1.3-1.9C17.6 3 14.5 3.4 12 5.2Z" />
    <path d="M12 5.2v15.3M6 8.5c1-.1 1.8.1 2.7.5M6 12.5c1-.1 1.8.1 2.7.5m6.6-4c.9-.4 1.7-.6 2.7-.5m-2.7 4.5c.9-.4 1.7-.6 2.7-.5" />
  </>,
);

export const ExtensionIcon = makeSvgIcon(
  "extension",
  <path
    d="M4 7a2 2 0 0 1 2-2h3a3 3 0 0 1 6 0h3a2 2 0 0 1 2 2v3a3 3 0 0 1 0 6v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a3 3 0 0 0 0-6Z"
    transform="translate(.8 .8) scale(.91)"
  />,
);

export const OffresIcon = makeSvgIcon(
  "offres",
  <>
    <path d="M3.3 11.1 11.2 3.2a2 2 0 0 1 1.4-.6h6a2.8 2.8 0 0 1 2.8 2.8v6a2 2 0 0 1-.6 1.4l-7.9 7.9a2.3 2.3 0 0 1-3.3 0l-6.3-6.3a2.3 2.3 0 0 1 0-3.3Z" />
    <circle cx="16.9" cy="7.1" r="1.15" />
  </>,
);

export const NotificationsIcon = makeSvgIcon(
  "notifications",
  <path d="M5.5 9.2a6.5 6.5 0 0 1 13 0c0 3.3.8 4.6 2.1 6.2a1.5 1.5 0 0 1-1.2 2.4H4.6a1.5 1.5 0 0 1-1.2-2.4c1.3-1.6 2.1-2.9 2.1-6.2ZM9.4 20a2.9 2.9 0 0 0 5.2 0M12 2.7V1.9" />,
);
