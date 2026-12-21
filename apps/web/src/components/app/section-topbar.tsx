"use client";

import { usePathname } from "next/navigation";
import { Topbar } from "./topbar";

const SECTIONS: Record<string, string> = {
  appels: "Mes appels",
  preparation: "Préparation d'appel",
  copilote: "Mon copilote",
  offres: "Mes offres",
  connaissances: "Base de connaissances",
  performances: "Performances",
  coaching: "Coaching",
  extension: "Extension Chrome",
  notifications: "Notifications",
  aide: "Aide et feedback",
  parametres: "Paramètres",
  audience: "Audience",
};

/** Barre des pages intérieures. L'accueil affiche la sienne, avec ses données relues à chaque visite. */
export function SectionTopbar(props: { extension: boolean | null; unread: number }) {
  const title = SECTIONS[usePathname().split("/")[1] ?? ""];
  return title ? <Topbar title={title} {...props} /> : null;
}
