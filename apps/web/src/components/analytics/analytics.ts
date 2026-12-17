"use client";

import type { PostHog } from "posthog-js";

/*
 * Envoi des événements d'audience à PostHog (région UE), uniquement depuis les pages publiques.
 * Mode sans cookie : rien n'est écrit dans le navigateur (ni cookie, ni stockage local), PostHog
 * reconnaît un visiteur sur la journée par une empreinte anonyme calculée sur ses serveurs.
 * Pas de capture automatique, pas d'enregistrement de session : on n'envoie que ce qu'on appelle ici.
 */

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY ?? "";
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com";

let client: Promise<PostHog | null> | null = null;

/** Charge PostHog à la demande : la bibliothèque n'est téléchargée que sur les pages publiques. */
function load(): Promise<PostHog | null> {
  if (!KEY || typeof window === "undefined") return Promise.resolve(null);
  client ??= import("posthog-js")
    .then(({ default: posthog }) => {
      posthog.init(KEY, {
        api_host: HOST,
        ui_host: "https://eu.posthog.com",
        cookieless_mode: "always",
        persistence: "memory",
        person_profiles: "never",
        autocapture: false,
        capture_pageview: false,
        capture_pageleave: false,
        rageclick: false,
        capture_dead_clicks: false,
        capture_heatmaps: false,
        capture_exceptions: false,
        capture_performance: false,
        disable_session_recording: true,
        disable_surveys: true,
        disable_product_tours: true,
        disable_conversations: true,
        disable_web_experiments: true,
        disable_external_dependency_loading: true,
        advanced_disable_flags: true,
        mask_personal_data_properties: true,
        // « Ne pas me suivre » du navigateur respecté : c'est le moyen simple de refuser la mesure.
        respect_dnt: true,
      });
      return posthog;
    })
    .catch(() => null);
  return client;
}

/** Envoie un événement (sans effet si la clé n'est pas configurée ou si le chargement échoue). */
export function track(event: string, props?: Record<string, string>) {
  void load().then((ph) => ph?.capture(event, props));
}
