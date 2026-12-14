import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CopilotOrb } from "@/components/brand/copilot-orb";

export default function NotFound() {
  return (
    <div className="flex min-h-[70svh] flex-col items-center justify-center gap-5 px-6 text-center">
      <CopilotOrb size={72} state="idle" />
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Page introuvable</h1>
        <p className="mt-1.5 text-muted-foreground">Cette page n&apos;existe pas, ou tu n&apos;y as pas accès.</p>
      </div>
      <Button asChild>
        <Link href="/accueil">Retour à l&apos;accueil</Link>
      </Button>
    </div>
  );
}
