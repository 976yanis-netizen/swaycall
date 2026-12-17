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
            Appels : la transcription, seulement quand tu lances le copilote, pour te proposer des réponses et ton historique.
            SwayCall ne conserve pas d&apos;enregistrement audio.
          </li>
        </ul>
        <p className="mt-2">
          Mesure d&apos;audience : sur les pages publiques du site (accueil, liste d&apos;attente, pages légales), on compte les
          pages vues et les clics sur les boutons, avec la page d&apos;origine, le type d&apos;appareil et le pays approximatif,
          pour savoir ce qui intéresse les visiteurs. Rien n&apos;est mesuré dans ton espace connecté ni pendant tes appels, et
          ton adresse email n&apos;est jamais transmise. Si ton navigateur envoie le signal « Ne pas me suivre », rien n&apos;est
          compté.
        </p>
        <p className="mt-2">On ne vend pas tes données et on ne les utilise pas pour de la publicité.</p>
      </section>
      <section id="extension">
        <h2>Extension Chrome</h2>
        <ul className="list-disc pl-5">
          <li>
            Elle ne fonctionne que sur Google Meet et sur app.swaycall.fr. Elle ne lit pas ton historique de navigation ni les autres
            sites que tu visites.
          </li>
          <li>
            Elle ne capte l&apos;audio de la réunion et de ton micro que lorsque tu démarres le copilote, après l&apos;écran
            d&apos;information. L&apos;audio est envoyé à ElevenLabs pour être transcrit en direct (ou à OpenAI,
            selon la configuration du service). Par défaut, ElevenLabs conserve l&apos;audio et le texte des transcriptions
            selon sa <a href="https://elevenlabs.io/privacy-policy">politique de confidentialité</a> ; le mode sans conservation
            est réservé à ses offres entreprise. Les journaux de surveillance des abus d&apos;OpenAI peuvent contenir des données
            traitées et être conservés jusqu&apos;à 30 jours, sauf exception décrite dans la{" "}
            <a href="https://developers.openai.com/api/docs/guides/your-data">documentation d&apos;OpenAI</a>. Les suggestions et
            le résumé de l&apos;appel en cours sont produits par OpenAI.
          </li>
          <li>
            Elle enregistre dans ton espace SwayCall la transcription et les suggestions de l&apos;appel. Dans le navigateur, elle garde les jetons de connexion et tes préférences d&apos;affichage. Pour rétablir l&apos;affichage
            si l&apos;extension redémarre, elle garde temporairement des extraits de transcription et des suggestions dans la session du navigateur.
          </li>
          <li>
            Les données obtenues par l&apos;extension servent seulement à te fournir le copilote. Elles ne sont ni vendues, ni
            transmises à des tiers en dehors des prestataires ci-dessous, ni utilisées pour de la publicité ou pour évaluer ta
            solvabilité, conformément au Règlement des développeurs du Chrome Web Store, exigences d&apos;utilisation limitée
            comprises.
          </li>
          <li>Tu peux la déconnecter à tout moment depuis l&apos;extension ou dans tes paramètres (section Extension Chrome).</li>
        </ul>
      </section>
      <section>
        <h2>Prestataires</h2>
        <p>
          Supabase (base de données, Paris), Cloudflare (hébergement du site), Resend (envoi des emails), PostHog (mesure d&apos;audience, hébergement dans l&apos;Union européenne), ElevenLabs (transcription
          en direct) et OpenAI (suggestions, résumé de l&apos;appel et transcription de secours), uniquement quand tu les utilises. Certains sont situés aux États-Unis : les transferts sont encadrés par les garanties prévues par le RGPD
          (Data Privacy Framework ou clauses contractuelles types, selon le prestataire).
        </p>
      </section>
      <section>
        <h2>Combien de temps</h2>
        <p>
          Liste d&apos;attente : jusqu&apos;à ce que tu demandes sa suppression. Compte et transcriptions : tant que ton compte
          existe, ou selon la durée de conservation que tu choisis dans tes paramètres. Mesure d&apos;audience : statistiques
          conservées au plus 13 mois.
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
        <p>
          Uniquement les cookies nécessaires à ta connexion. Aucun cookie publicitaire ni de mesure d&apos;audience : la mesure
          décrite plus haut n&apos;écrit rien dans ton navigateur (ni cookie, ni stockage local). Elle reconnaît une visite sur
          une journée grâce à une empreinte anonyme, calculée par PostHog et renouvelée chaque jour.
        </p>
      </section>
    </LegalPage>
  );
}
