/** Variables d'environnement publiques (exposées au navigateur). */
export const publicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  /** Lien Chrome Web Store, vide tant que l'extension n'est pas publiée. */
  extensionStoreUrl: process.env.NEXT_PUBLIC_EXTENSION_STORE_URL ?? "",
  googleAuthEnabled: process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED !== "false",
};
