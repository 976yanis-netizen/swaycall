// Adaptateur OpenNext pour Cloudflare Workers.
// Pas de cache incrémental (R2) : l'application est rendue à chaque requête
// (cacheComponents désactivé), donc rien à mettre en cache côté serveur.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});
