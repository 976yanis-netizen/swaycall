"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-[60svh] flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-xl font-extrabold">Oups, cette page n&apos;a pas pu se charger</h1>
      <p className="max-w-md text-muted-foreground">Une erreur inattendue est survenue. Réessaie, et si le problème persiste, signale-le depuis « Aide et feedback ».</p>
      <Button onClick={reset}>Réessayer</Button>
    </div>
  );
}
