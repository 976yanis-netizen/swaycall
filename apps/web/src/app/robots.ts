import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/", "/admin/"] },
    sitemap: new URL("/sitemap.xml", publicEnv.appUrl).href,
  };
}
