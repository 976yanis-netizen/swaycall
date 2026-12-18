import type { MetadataRoute } from "next";
import { marketingPaths } from "@swaycall/shared/marketing";
import { publicEnv } from "@/lib/env";
import { ENGLISH_ENABLED } from "@/components/landing/i18n";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...(ENGLISH_ENABLED ? ["/en"] : []), "/liste-attente", ...marketingPaths].map((path) => ({ url: new URL(path, publicEnv.appUrl).href }));
}
