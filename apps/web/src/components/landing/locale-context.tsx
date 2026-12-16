"use client";

import { createContext, useContext } from "react";
import { tr, type Locale, type T } from "./i18n";

/** Langue du site public, transmise aux composants interactifs (aperçus, menus). */
const LocaleContext = createContext<Locale>("fr");

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => useContext(LocaleContext);

export function useT(): T {
  return tr(useContext(LocaleContext));
}
