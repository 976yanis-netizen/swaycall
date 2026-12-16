import type { Metadata } from "next";
import { LEGAL, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Politique de confidentialité" };

export default function ConfidentialitePage() {
  return (
    <LegalPage title="Politique de confidentialité">
      <section>
        <h2>Qui est responsable de tes données</h2>
        <p>
          {LEGAL.editor}, SIREN {LEGAL.siren}. Pour toute question : <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
        </p>
      </section>
      <section>
        <h2>Ce qu&apos;on collecte et pourquoi</h2>
        <ul className="list-disc pl-5">
          <li>Liste d&apos;attente : ton adresse email, pour te prévenir quand ton accès est prêt.</li>
          <li>Compte : ton email et les informations que tu renseignes (activité, offres, préparations), pour faire fonctionner le service.</li>
          <li>
            Appels : la transcription, seulement quand tu lances le copilote, pour te proposer des réponses et ton historique. Aucun
            enregistrement audio n&apos;est conservé.
          </li>
        </ul>
        <p className="mt-2">On ne vend pas tes données et on ne les utilise pas pour de la publicité.</p>
      </section>
      <section>
        <h2>Prestataires</h2>
        <p>
          Supabase (base de données, Paris), Cloudflare (hébergement du site), Resend (envoi des emails) et OpenAI (transcription et
          suggestions, uniquement quand tu l&apos;utilises). Certains sont situés aux États-Unis : les transferts sont encadrés par les garanties prévues par le RGPD
          (Data Privacy Framework ou clauses contractuelles types, selon le prestataire).
        </p>
      </section>
      <section>
        <h2>Combien de temps</h2>
        <p>
          Liste d&apos;attente : jusqu&apos;à ce que tu demandes sa suppression. Compte et transcriptions : tant que ton compte
          existe, ou selon la durée de conservation que tu choisis dans tes paramètres.
        </p>
      </section>
      <section>
        <h2>Tes droits</h2>
        <p>
          Tu peux accéder à tes données, les corriger, les supprimer ou t&apos;opposer à leur utilisation en écrivant à{" "}
          <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. Tu peux aussi saisir la CNIL (<a href="https://www.cnil.fr">cnil.fr</a>).
        </p>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>Uniquement les cookies nécessaires à ta connexion. Aucun cookie publicitaire ni de mesure d&apos;audience.</p>
      </section>
    </LegalPage>
  );
}
