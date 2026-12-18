import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Application entièrement authentifiée et dynamique : on garde le modèle de rendu par requête.
  cacheComponents: false,
  transpilePackages: ["@swaycall/shared"],
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    // L'ancienne page Affiliation est remplacée par le programme Rewards.
    return [{ source: "/affiliation", destination: "/rewards", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
