import type { Metadata } from "next";
import Link from "next/link";
import { requireAppContext } from "@/lib/server/session";
import { isAppAdmin } from "@/lib/server/admin";
import { PageContainer, PageHeader } from "@/components/app/page";
import { cn } from "@/lib/utils";
import { AccountSection, DataSection, DevOnboardingSection, ExtensionSessionsSection, PreferencesSection, ProfileSection } from "./sections";

export const metadata: Metadata = { title: "Paramètres" };

const SECTIONS = [
  { key: "profil", label: "Profil" },
  { key: "compte", label: "Compte et connexion" },
  { key: "preferences", label: "Préférences" },
  { key: "donnees", label: "Données et confidentialité" },
  { key: "extension", label: "Extension Chrome" },
] as const;

export default async function SettingsPage({ searchParams }: PageProps<"/parametres">) {
  const sp = await searchParams;
  const section = SECTIONS.find((s) => s.key === sp.section)?.key ?? "profil";
  const { supabase, user, profile, workspaceName } = await requireAppContext();

  const [prefs, copilots, sessions, admin] = await Promise.all([
    supabase.from("user_preferences").select("*").eq("user_id", user.id).single(),
    supabase.from("copilot_profiles").select("id, name, is_default").order("name"),
    supabase
      .from("extension_sessions")
      .select("id, label, created_at, last_used_at, revoked_at, refresh_expires_at")
      .order("created_at", { ascending: false })
      .limit(20),
    isAppAdmin(user.id),
  ]);

  const providers = (user.identities ?? []).map((i) => i.provider);

  return (
    <PageContainer>
      <PageHeader title="Paramètres" description="Gère ton profil, ta connexion, tes préférences et tes données." />
      <div className="grid gap-8 @2xl:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Sections des paramètres" className="md:sticky md:top-8 md:self-start">
          <ul className="flex gap-1 overflow-x-auto md:flex-col">
            {SECTIONS.map((s) => (
              <li key={s.key}>
                <Link
                  href={`/parametres?section=${s.key}`}
                  aria-current={section === s.key ? "page" : undefined}
                  className={cn(
                    "block rounded-lg px-3 py-2 text-[13.5px] font-semibold whitespace-nowrap transition-colors",
                    section === s.key ? "bg-card text-foreground shadow-xs ring-1 ring-border" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  {s.label}
                </Link>
              </li>
            ))}
            {admin && (
              <li>
                <Link
                  href="/audience"
                  className="block rounded-lg px-3 py-2 text-[13.5px] font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  Audience du site
                </Link>
              </li>
            )}
          </ul>
        </nav>
        <div className="grid min-w-0 gap-6">
          {section === "profil" && (
            <ProfileSection
              email={user.email ?? ""}
              initial={{ first_name: profile.first_name ?? "", last_name: profile.last_name ?? "", workspace_name: workspaceName }}
            />
          )}
          {section === "compte" && <AccountSection email={user.email ?? ""} providers={providers} />}
          {section === "preferences" && prefs.data && (
            <PreferencesSection prefs={prefs.data} copilots={copilots.data ?? []} />
          )}
          {section === "preferences" && process.env.NODE_ENV !== "production" && <DevOnboardingSection />}
          {section === "donnees" && prefs.data && <DataSection retention={prefs.data.transcript_retention_days} />}
          {section === "extension" && <ExtensionSessionsSection sessions={sessions.data ?? []} />}
        </div>
      </div>
    </PageContainer>
  );
}
