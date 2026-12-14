import { Logo } from "@/components/brand/logo";
import { CopilotOrb } from "@/components/brand/copilot-orb";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <main className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-12">{children}</main>
        <p className="text-xs text-muted-foreground">© SwayCall — bêta privée</p>
      </div>
      <aside className="relative hidden overflow-hidden border-l bg-[radial-gradient(120%_80%_at_80%_0%,var(--brand-50),transparent_60%),radial-gradient(90%_70%_at_0%_100%,#eef9ff,transparent_60%)] lg:flex lg:flex-col lg:items-center lg:justify-center">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(16_24_40/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(16_24_40/0.035)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <div className="relative flex max-w-md flex-col items-center px-10 text-center">
          <CopilotOrb size={148} />
          <h2 className="mt-12 text-[28px] leading-[1.15] font-extrabold tracking-[-0.03em] text-balance">
            Ne perds plus une vente par manque de répartie.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground text-balance">
            Un copilote pendant tes appels. Un coach commercial après tes rendez-vous.
          </p>
          <div className="mt-10 w-full max-w-sm space-y-2.5 text-left">
            <MockCard tone="objection" label="Objection détectée" text="« C'est trop cher pour nous. »" />
            <MockCard tone="reply" label="Réponse suggérée" text="Demande-lui si son hésitation concerne le budget ou la valeur perçue." />
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">Illustration de l'interface</p>
        </div>
      </aside>
    </div>
  );
}

function MockCard({ tone, label, text }: { tone: "objection" | "reply"; label: string; text: string }) {
  return (
    <div className="rounded-xl border bg-white/80 p-3.5 shadow-sm backdrop-blur">
      <div className="flex items-center gap-2 text-[11px] font-bold tracking-wide uppercase" style={{ color: `var(--sg-${tone})` }}>
        <span className="size-1.5 rounded-full" style={{ background: `var(--sg-${tone})` }} />
        {label}
      </div>
      <p className="mt-1.5 text-[13.5px] leading-snug font-medium text-foreground/90">{text}</p>
    </div>
  );
}
