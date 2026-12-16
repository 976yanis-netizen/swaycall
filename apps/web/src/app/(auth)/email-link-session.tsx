"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { FormAlert } from "@/components/forms/form-bits";

/**
 * Liens d'email au format par défaut de Supabase : la session arrive dans le fragment
 * de l'URL (#access_token=…), invisible pour le serveur. On l'enregistre dans les cookies
 * pour que le formulaire de mot de passe fonctionne, puis on nettoie l'adresse.
 */
export function EmailLinkSession() {
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    // Mise à jour différée : la lecture du fragment n'est possible qu'après le montage.
    if (hash.get("error_code") || hash.get("error")) {
      void Promise.resolve().then(() => setExpired(true));
    }
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");
    if (accessToken && refreshToken) {
      void createClient()
        .auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        .then(({ error }) => {
          if (error) setExpired(true);
        });
    }
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  if (!expired) return null;
  return (
    <div className="mb-4">
      <FormAlert>Ce lien a expiré ou a déjà servi. Demande-en un nouveau.</FormAlert>
    </div>
  );
}
