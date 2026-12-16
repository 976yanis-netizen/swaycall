import type { Metadata } from "next";
import { LEGAL, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Mentions légales" };

export default function MentionsLegalesPage() {
  return (
    <LegalPage title="Mentions légales">
      <section>
        <h2>Éditeur</h2>
        <p>
          {LEGAL.editor}
          <br />
          SIREN : {LEGAL.siren}
          <br />
          {LEGAL.address}
          <br />
          Contact : <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
        </p>
        <p className="mt-2">Directeur de la publication : Yanis Mhidini.</p>
      </section>
      <section>
        <h2>Hébergement</h2>
        <p>
          Site : Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, États-Unis, +1 888 993 5273.
          <br />
          Données : Supabase, Inc., serveurs situés à Paris (Union européenne).
        </p>
      </section>
      <section>
        <h2>Propriété intellectuelle</h2>
        <p>Le nom, le logo et les contenus de SwayCall ne peuvent pas être réutilisés sans accord écrit.</p>
      </section>
    </LegalPage>
  );
}
