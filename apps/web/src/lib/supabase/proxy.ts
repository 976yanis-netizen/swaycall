import { isMarketingPath } from "@swaycall/shared/marketing";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "@/lib/env";

const PUBLIC_PREFIXES = [
  "/connexion",
  "/inscription",
  "/liste-attente",
  "/mot-de-passe-oublie",
  // Pages ouvertes depuis un lien d'email : la session arrive dans le fragment de l'URL,
  // que le serveur ne voit pas. L'action setPassword revérifie l'utilisateur.
  "/reinitialiser-mot-de-passe",
  "/bienvenue/",
  "/auth/",
  "/api/extension/",
  // Mesure d'audience du site public, sans cookie.
  "/api/mesure",
  // Outils gratuits du site public (IA limitée par adresse IP).
  "/api/outils",
  // Programme Rewards du site vitrine : session propre (cookie), vérifiée par chaque page.
  "/rewards",
  "/confidentialite",
  "/mentions-legales",
  // Version anglaise du site public.
  "/en/",
];

const isPublic = (pathname: string) =>
  pathname === "/" || pathname === "/sitemap.xml" || pathname === "/robots.txt" || isMarketingPath(pathname) || PUBLIC_PREFIXES.some((p) => pathname === p.replace(/\/$/, "") || pathname.startsWith(p));

/** Rafraîchit la session Supabase et protège les routes privées. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Ne rien intercaler entre la création du client et getClaims().
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  if (!signedIn && !isPublic(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = "";
    url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }

  if (signedIn && (pathname === "/connexion" || pathname === "/inscription" || pathname === "/liste-attente")) {
    const url = request.nextUrl.clone();
    const next = request.nextUrl.searchParams.get("next");
    url.pathname = safeNext(next) ?? "/accueil";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

/** N'autorise que des redirections internes ("/..." mais pas "//..."). */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}
