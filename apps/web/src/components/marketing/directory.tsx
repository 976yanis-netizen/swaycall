"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { marketingPages, type MarketingPath } from "@swaycall/shared/marketing";
import { toolGroups } from "./config";
import { ToolPreview } from "./tool-preview";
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

