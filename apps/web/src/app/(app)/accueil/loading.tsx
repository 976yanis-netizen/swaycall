import { Skeleton } from "@/components/ui/skeleton";

/** Squelette de l'accueil : reprend la grille réelle pour éviter tout saut de mise en page. */
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1180px] px-[clamp(14px,4.1cqi,44px)] pt-[30px]" aria-busy="true" aria-label="Chargement de l'accueil">
      <Skeleton className="h-9 w-64 max-w-full" />
      <Skeleton className="mt-3 h-4 w-80 max-w-full" />
      <div className="mt-7 grid gap-5 @[900px]:grid-cols-[1.62fr_1fr]">
        <div className="grid gap-4">
          <Skeleton className="h-[290px] rounded-2xl" />
          <Skeleton className="h-[220px] rounded-2xl" />
        </div>
        <div className="grid content-start gap-4">
          <Skeleton className="h-[250px] rounded-2xl" />
          <Skeleton className="h-[150px] rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
