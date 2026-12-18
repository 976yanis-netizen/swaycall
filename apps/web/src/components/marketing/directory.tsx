"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, ArrowRight, Search } from "lucide-react";
import { marketingPages, type MarketingPath } from "@swaycall/shared/marketing";
import { toolGroups } from "./config";
import { MessageDraft, ToolPreview } from "./tool-preview";
import styles from "./tools.module.css";

const synonyms: Partial<Record<MarketingPath, string>> = {
  "/outils/generateur-reponses-objections": "tarif budget devis prix",
  "/outils/generateur-relance": "devis mail email suivi",
  "/outils/calculateur-ca-potentiel": "CA revenus chiffre affaires",
  "/outils/calculateur-taux-closing": "taux conversion",
  "/outils/simulateur-vente": "entrainement simulation objections",
  "/outils/preparation-rendez-vous": "préparation appel",
};
const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
export function Directory({ intros }: { intros: Partial<Record<MarketingPath, string>> }) {
  const [query, search] = useState("");
  const groups = toolGroups
    .map((group) => ({
      ...group,
      paths: group.paths.filter((path) =>
        normalize(marketingPages[path] + " " + intros[path] + " " + (synonyms[path] ?? "")).includes(normalize(query)),
      ),
    }))
    .filter((group) => group.paths.length);
  const count = groups.reduce((n, group) => n + group.paths.length, 0);
  return (
    <section className={styles.directory} aria-label="Outils gratuits">
      <div className={styles.search}>
        <label>
          <Search size={20} aria-hidden="true" />
          <input
            className="mk-find"
            type="search"
            aria-label="Rechercher un outil"
            placeholder="Rechercher un outil"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <span role="status">
          {count} outil{count > 1 ? "s" : ""}
        </span>
      </div>
      {groups.map((group) => (
        <div key={group.name} className={styles.group}>
          <h2>{group.name}</h2>
          <div className={styles.catalog}>
            {group.paths.map((path) => (
              <Link key={path} href={path} aria-label={marketingPages[path]}>
                <ToolPreview path={path} compact />
                <h3>
                  {marketingPages[path]}
                  <ArrowUpRight size={20} aria-hidden="true" />
                </h3>
                <p>{intros[path]}</p>
              </Link>
            ))}
          </div>
        </div>
      ))}
      {!groups.length && (
        <p role="status" className="mt-8 text-center">
          Aucun outil trouvé.{" "}
          <button className="underline" onClick={() => search("")}>
            Afficher tous les outils
          </button>
        </p>
      )}
    </section>
  );
}

export function Partner({ email }: { email: string }) {
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const channel = e.currentTarget.querySelector("input")!.value.trim();
    const idea = e.currentTarget.querySelector("textarea")!.value.trim();
    if (!idea) {
      const field = e.currentTarget.querySelector("textarea")!;
      field.setCustomValidity("Décris ton projet en quelques mots.");
      field.reportValidity();
      return;
    }
    const text =
      "Bonjour SwayCall,\n\nJe souhaite en savoir plus sur le programme partenaire.\nMon public et mon canal de diffusion sont les suivants.\n" +
      channel +
      "\n\nMon idée de présentation\n" +
      idea;
    window.location.href = "mailto:" + email + "?subject=Partenariat%20SwayCall&body=" + encodeURIComponent(text);
  }
  return (
    <div className={"mk-workbench " + styles.workbench}>
      <form onSubmit={submit} data-zone="Intérêt partenaire">
        <h2>Présente ton projet</h2>
        <label>
          Ton audience et ton canal
          <input required pattern=".*\S.*" maxLength={140} placeholder="Une newsletter pour freelances" />
        </label>
        <label>
          Comment présenterais-tu SwayCall ?
          <textarea
            onInput={(e) => e.currentTarget.setCustomValidity("")}
            required
            minLength={5}
            maxLength={450}
            rows={4}
            placeholder="Je voudrais montrer comment défendre un devis en direct…"
          />
        </label>
        <button className="mk-button">
          Préparer mon e-mail <ArrowRight size={16} />
        </button>
      </form>
      <div className={"mk-result " + styles.result}>
        <div className="mx-auto w-full max-w-sm text-sm">
          <MessageDraft email={email} />
        </div>
        <h2 className="mt-6">Et ensuite ?</h2>
        <p>
          Vérifie le message dans ta messagerie et envoie-le à{" "}
          <a className="underline underline-offset-2" href={"mailto:" + email}>
            {email}
          </a>
          . Si rien ne s’ouvre, écris-nous directement.
        </p>
        <p>Cet envoi exprime ton intérêt. Les modalités de sélection, les commissions et les avantages restent à définir.</p>
      </div>
    </div>
  );
}
