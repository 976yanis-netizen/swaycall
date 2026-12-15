import { cn } from "@/lib/utils";
import styles from "./bento-grid.module.css";

/* Bento « Au quotidien » : scènes illustrées pré-rendues (données d'exemple, fil Camille). */
type BentoItem = {
  key: "offres" | "connaissances" | "aide" | "reponse" | "activite";
  src: string;
  width: number;
  height: number;
  /* Version recadrée pour les écrans < 1120 px (cartes larges seulement). */
  narrow?: string;
  alt: string;
  title: string;
  text: string;
};

const ITEMS: BentoItem[] = [
  {
    key: "offres",
    src: "/landing/bento/01-offres.webp",
    width: 808,
    height: 528,
    alt: "Exemple d’offre de refonte. À l’objection « J’ai reçu un devis moins cher », la réponse préparée invite à comparer le suivi.",
    title: "Des offres prêtes à défendre",
    text: "Ajoute tes arguments et tes réponses aux objections une fois. Ton copilote les ressort au bon moment.",
  },
  {
    key: "connaissances",
    src: "/landing/bento/02-connaissances.webp",
    width: 808,
    height: 528,
    alt: "Scripts, objections, présentations, témoignages, études de cas, notes, liens et fichiers reliés au copilote SwayCall.",
    title: "Une base de connaissances qui travaille pour toi",
    text: "Scripts, études de cas, témoignages, présentations : importe-les, ton copilote s’en nourrit.",
  },
  {
    key: "aide",
    src: "/landing/bento/03-aide.webp",
    width: 808,
    height: 528,
    alt: "Le bouton Aide affiche la suggestion « Qu’est-ce qui compte le plus pour toi dans cette refonte ? »",
    title: "Bloqué ? Un clic.",
    text: "Un blanc, une question piège : appuie sur « Aide » et une réplique s’affiche. Rien à taper.",
  },
  {
    key: "reponse",
    src: "/landing/bento/04-reponse-en-direct.webp",
    narrow: "/landing/bento/04-reponse-en-direct-mobile.webp",
    width: 1230,
    height: 488,
    alt: "À « J’ai reçu un devis moins cher », le copilote suggère « Qu’est-ce que cet autre devis inclut pour le suivi après la mise en ligne ? »",
    title: "Les bonnes réponses, au bon moment",
    text: "Face à une objection, ton copilote te souffle une réponse en direct.",
  },
  {
    key: "activite",
    src: "/landing/bento/05-activite.webp",
    narrow: "/landing/bento/05-activite-mobile.webp",
    width: 1230,
    height: 488,
    alt: "Exemple sur sept jours : 18 appels, 9 heures en rendez-vous, 64 suggestions. Le pic d’activité est le samedi, avec 5 appels.",
    title: "Ton activité, en un coup d’œil",
    text: "Appels, temps en rendez-vous, suggestions reçues : suis ton rythme semaine après semaine.",
  },
];

export function BentoGrid() {
  return (
    <div className={styles.bento}>
      {ITEMS.map((item) => (
        <article key={item.key} className={cn(styles.card, styles[item.key])}>
          <picture className={styles.scene}>
            {item.narrow && (
              <source media="(max-width: 1119px)" srcSet={item.narrow} width={720} height={440} />
            )}
            <img
              src={item.src}
              width={item.width}
              height={item.height}
              alt={item.alt}
              loading="lazy"
              decoding="async"
            />
          </picture>
          <div className={styles.copy}>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
