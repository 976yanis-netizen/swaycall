import type { Metadata } from "next";
import { requireAppContext } from "@/lib/server/session";
import { PageContainer } from "@/components/app/page";
import { ConnectExtension } from "./connect-extension";

export const metadata: Metadata = { title: "Connecter l'extension" };

export default async function ConnectExtensionPage({ searchParams }: PageProps<"/extension/connecter">) {
  const sp = await searchParams;
  const { user, profile } = await requireAppContext();
  return (
    <PageContainer width="narrow" className="pt-16">
      <ConnectExtension
        challenge={typeof sp.challenge === "string" ? sp.challenge : ""}
        state={typeof sp.state === "string" ? sp.state : ""}
        extensionId={typeof sp.ext === "string" ? sp.ext : ""}
        account={{ email: user.email ?? "", firstName: profile.first_name }}
      />
    </PageContainer>
  );
}
