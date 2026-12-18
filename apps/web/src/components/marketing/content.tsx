import { Conversation } from "./conversation";
import Image from "next/image";
import { marketingPaths, type MarketingPath } from "@swaycall/shared/marketing";
import { LEGAL } from "../legal/legal-page";
import { PORTRAITS } from "../landing/scene-bits";
import { featureGroups, plans, toolGroups, type Primary } from "./config";
import { features } from "./product";
import { stories } from "./stories";
import { audiences } from "./audiences";
import { guides } from "./guides";
import { tools } from "./tools";
import { describe } from "./catalog";
import { Demo, Objections } from "./demo";
import { Partner, Directory } from "./directory";
import { Workbench, Training } from "./workbench";
import { ProductView, Meet } from "./product-view";
import { FAQ, Rows, Related, More, Pricing, Results } from "./blocks";

const toolStory: Partial<Record<MarketingPath,number>> = {
 "/outils/generateur-questions-decouverte":1,
 "/outils/preparation-rendez-vous":1,
 "/outils/calculateur-ca-potentiel":2,
 "/outils/generateur-script-vente":3,
 "/outils/evaluateur-pitch":3,
 "/outils/calculateur-taux-closing":4,
 "/outils/generateur-relance":4,
 "/outils/analyseur-appel":5,
 "/outils/simulateur-vente":5,
};
const family = (prefix: string) => marketingPaths.filter((path) => path.startsWith(prefix + "/"));
const timeline = [
  [
    "Disponible en bêta",
    "",
    "Préparation, aide en direct et suivi",
    "Prépare tes offres et tes rendez-vous, utilise la transcription et le prompteur puis renseigne le résultat de la vente.",
    "/fonctionnalites",
  ],
  [
    "En cours",
    "",
    "Ajustements du copilote",
    "Les retours de la bêta servent à ajuster la lisibilité des suggestions pendant la conversation.",
    "/nouveautes",
  ],
  [
    "Prévu, sans date",
    "",
    "Relecture après l’appel",
    "L’objectif est de retrouver les objections et les décisions dans un compte rendu. Les exemples disponibles sont rédigés à la main.",
    "/fonctionnalites/compte-rendu",
  ],
  [
    "En réflexion",
    "",
    "Coaching et entraînement",
    "Comment repérer une habitude sur plusieurs rendez-vous et trouver un exercice adapté ? Voici une première piste à tester soi-même.",
    "/fonctionnalites/coaching",
  ],
] as const;
const changes = [
  [
    "17 décembre 2026",
    "Espace web",
    "Le suivi des ventes sur 90 jours",
    "Retrouve les dossiers gagnés, perdus et en attente et calcule ton taux de closing sur les décisions renseignées.",
    "/fonctionnalites/performances",
  ],
  [
    "17 décembre 2026",
    "Extension",
    "Un prompteur plus lisible",
    "La présentation des répliques a été ajustée pour faciliter leur lecture au-dessus de la réunion.",
    "/fonctionnalites/copilote",
  ],
  [
    "16 décembre 2026",
    "Direct",
    "Une suggestion à la demande",
    "Le bouton Aide utilise les derniers échanges transcrits pour te proposer une réplique pendant ton Google Meet.",
    "/extension-chrome",
  ],
] as const;

export function Content({ path, primary }: { path: MarketingPath; primary: Primary }) {
  const feature = features[path],
    audience = audiences[path],
    guide = guides[path],
    story = stories.find((item) => item.path === path),
    tool = tools[path];
  if (feature) return <ProductView path={path} feature={feature} />;
  if (audience)
    return (
      <>
        <section className="mk-portrait">
          <Image
            loading="eager"
            sizes="(max-width:767px) 210px, 430px"
            alt=""
            width={480}
            height={780}
            src={PORTRAITS[audience.portrait] + ".webp"}
          />
          <div className="mk-brief">
            <b>Ton prospect · exemple</b>
            <blockquote>« {audience.issue} »</blockquote>
            <b>Une réponse possible</b>
            <aside>{audience.reply}</aside>
          </div>
        </section>
        <section className="mk-block">
          <h2>À essayer au prochain appel</h2>
          <p className="mb-8 max-w-2xl">{audience.action}</p>
          <Demo story={stories.find((s) => s.path === audience.example)} />
        </section>
        <Related paths={audience.links} />
      </>
    );
  if (guide)
    return (
      <>
        <article className="mk-panel mk-article">
          <span className="mk-kicker">
            {guide.category} · Par {guide.author} ·{" "}
            <time dateTime={guide.date}>{new Date(guide.date).toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "UTC" })}</time>
          </span>
          {guide.download && (
            <a href={guide.download.href} className="mk-text" download>
              {guide.download.label}
            </a>
          )}
          {guide.sections.map(([title, text, quote]) => (
            <section key={title}>
              <h2>{title}</h2>
              <p>{text}</p>
              <blockquote>{quote}</blockquote>
            </section>
          ))}
        </article>
        <section className="mk-block">
          <span className="mk-kicker">Exercice guidé · {guide.category}</span>
          <Demo story={stories.find((s) => guide.links.includes(s.path))} initial={1} />
        </section>
        <Related paths={guide.links} />
      </>
    );
  if (story || path === "/demo")
    return (
      <>
        <Demo story={story} />
        {story ? (
          <section className="mk-block mk-pair">
            <div>
              <span className="mk-kicker">Ton objectif</span>
              <h2>{story.goal}</h2>
            </div>
            <div>
              <h3 className="text-xl font-bold">Après l’échange</h3>
              <p>{story.tip}</p>
              <More href="/outils/generateur-relance">Préparer une relance</More>
            </div>
          </section>
        ) : null}
        <Related
          paths={
            story ? ["/exemples", "/fonctionnalites/copilote", "/outils/simulateur-vente", "/bibliotheque-objections"] : family("/exemples")
          }
        />
      </>
    );
  if (tool || path === "/outils/simulateur-vente")
    return (
      <>
        {tool ? <Workbench path={path} /> : <Training />}
        <section className="mk-block mk-editorial">
          <div>
            <span className="mk-kicker">Pendant ton prochain appel</span>
            <h2>Et si le prospect change de sujet ?</h2>
            <p>Dans Google Meet, le copilote s’appuie sur les derniers échanges pour te proposer une question ou une réponse.</p>
            <div className="flex flex-wrap gap-x-6">
             <More href={tool?.related ?? "/fonctionnalites/copilote"}>Découvrir SwayCall en situation</More>
             <More href="/demo">Essayer le prompteur</More>
            </div>
          </div>
          <Conversation story={stories[toolStory[path] ?? 0]} />
        </section>
        <Related paths={["/outils", "/guides"]} />
      </>
    );
  switch (path) {
    case "/outils":
      return <Directory intros={Object.fromEntries(toolGroups.flatMap((g) => g.paths.map((p) => [p, describe(p).intro])))} />;
    case "/fonctionnalites":
      return (
        <>
          <Demo initial={3} />
          {featureGroups.map((group) => (
            <section key={group.name} className="mk-block">
              <h2 className="mb-4">{group.name}</h2>
              <Rows paths={group.paths} preview />
            </section>
          ))}
          <Related paths={["/extension-chrome", "/integrations/google-meet"]} />
        </>
      );
    case "/integrations":
      return (
        <>
          <Meet />
          <Related paths={["/integrations/google-meet", "/fonctionnalites/copilote", "/securite", "/demo"]} />
        </>
      );
    case "/solutions":
    case "/exemples":
    case "/guides":
      return (
        <>
          <section className="mk-panel">
            <Rows paths={family(path)} preview />
          </section>
          <Related paths={["/demo", "/bibliotheque-objections", "/outils", "/fonctionnalites"]} />
        </>
      );
    case "/bibliotheque-objections":
      return (
        <>
          <div className="mk-panel">
            <Objections />
          </div>
          <Related
            paths={["/outils/generateur-reponses-objections", "/guides/defendre-son-devis", "/fonctionnalites/objections", "/exemples"]}
          />
        </>
      );
    case "/tarifs":
      return (
        <>
          <Pricing primary={primary} />
          <FAQ
            items={
              plans.length
                ? [
                    ["Où comparer les limites ?", "Le tableau indique les usages inclus dans chaque offre."],
                    ["Comment poser une question sur mon usage ?", "Décris tes rendez-vous sur la page Contact."],
                  ]
                : [
                    [
                      "Quand pourrai-je me connecter ?",
                      "Les invitations sont progressives. L’inscription sur la liste ne crée pas immédiatement un compte.",
                    ],
                    [
                      "Combien coûtera SwayCall ?",
                      "Aucun prix public n’est annoncé. La liste d’attente ne demande pas de carte bancaire et ne déclenche aucun achat.",
                    ],
                    [
                      "Puis-je essayer avant de m’inscrire ?",
                      "Oui. La démonstration et les dix outils gratuits sont utilisables sans invitation.",
                    ],
                  ]
            }
          />
          <Related paths={["/demo", "/outils", "/contact", "/roadmap"]} />
        </>
      );
    case "/affiliation":
      return (
        <>
          <Partner email={LEGAL.email} />
          <section className="mk-block">
            <h2>À qui s’adresse le programme ?</h2>
            <p className="max-w-2xl">
              Tu formes des indépendants, accompagnes une équipe commerciale ou publies des contenus sur la vente ? Pour illustrer un
              atelier, tu peux déjà partager ces ressources publiques.
            </p>
            <Rows paths={["/demo", "/guides", "/exemples", "/outils"]} />
          </section>
          <FAQ
            items={[
              [
                "Puis-je déjà obtenir un lien affilié ?",
                "Le programme n’est pas ouvert. Les liens publics servent uniquement à faire découvrir le produit.",
              ],
              ["Quelle rémunération est prévue ?", "Les conditions restent à définir. Aucun revenu ni avantage n’est garanti."],
            ]}
          />
        </>
      );
    case "/roadmap":
    case "/nouveautes":
      return (
        <>
          <div className="mk-panel mk-timeline">
            {(path === "/roadmap" ? timeline : changes).map(([date, category, title, description, href]) => (
              <article key={title}>
                <div>
                  <time>{date}</time>
                  <span className="mk-kicker">{category}</span>
                </div>
                <div>
                  <h2>{title}</h2>
                  <p>{description}</p>
                  {path === "/nouveautes" &&
                    (href.endsWith("performances") ? (
                      <Results />
                    ) : (
                      <div className="mk-brief">
                        <b>Exemple · {href === "/extension-chrome" ? "Aide" : "Prompteur"}</b>
                        <aside>{stories[href === "/extension-chrome" ? 1 : 0].reply}</aside>
                      </div>
                    ))}
                  <More href={href}>En savoir plus</More>
                </div>
              </article>
            ))}
          </div>
          <Related paths={[path === "/roadmap" ? "/nouveautes" : "/roadmap", "/contact"]} />
        </>
      );
    case "/contact":
      return (
        <>
          <section className="mk-panel">
            <h2>Écrire à SwayCall</h2>
            <p>
              Indique ton navigateur, l’étape concernée et le résultat attendu. Évite d’envoyer des transcriptions, des coordonnées de
              prospects ou des mots de passe.
            </p>
            <a className="mk-text break-all" href={"mailto:" + LEGAL.email}>
              {LEGAL.email}
            </a>
          </section>
          <Related paths={["/tarifs", "/affiliation", "/securite", "/roadmap"]} />
        </>
      );
    case "/securite":
      return (
        <>
          <article className="mk-panel mk-article">
            <span className="mk-kicker">Avant de lancer l’écoute</span>
            <blockquote>
              « J’utilise SwayCall pour transcrire notre conversation et m’aider à suivre vos questions. Est-ce que vous êtes d’accord ? »
            </blockquote>
            <h2>Pendant l’appel</h2>
            <p>
              L’extension traite le son du micro et celui de l’onglet Meet. Sans accord, laisse l’écoute désactivée. Si une personne se
              ravise, arrête l’écoute. Pour une présentation, partage uniquement la fenêtre du document.
            </p>
            <h2>Après l’appel</h2>
            <p>
              SwayCall conserve la transcription et les suggestions dans ton espace, sans y enregistrer l’audio brut. Consulte les détails
              du traitement par les prestataires et les modalités d’exercice de tes droits.
            </p>
            <More href="/confidentialite">Lire la politique de confidentialité</More>
          </article>
          <Related paths={["/contact", "/extension-chrome"]} />
        </>
      );
    case "/a-propos":
      return (
        <>
          <section className="mk-panel mk-editorial">
            <div>
              <h2>Rester à l’écoute quand le prix entre en jeu.</h2>
              <p>
                On construit SwayCall pour les personnes qui vendent elles-mêmes leur expertise. Une question courte au bon moment peut
                aider un client à expliquer ce qui lui manque pour prendre sa décision.
              </p>
              <More href="/contact">Raconte-nous ton dernier rendez-vous</More>
              <div><More href={stories[2].path}>Découvrir la situation</More></div>
            </div>
            <Conversation story={stories[2]} />
          </section>
          <Related paths={["/roadmap", "/nouveautes", "/solutions", "/securite"]} />
        </>
      );
    default:
      throw new Error("Page marketing incomplète " + path);
  }
}
