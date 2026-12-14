import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/supabase/proxy";

/** Retour OAuth (Google) : échange du code contre une session. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next")) ?? "/accueil";
  const providerError = searchParams.get("error_description") ?? searchParams.get("error");

  if (providerError) {
    // Le hook "Before User Created" refuse les adresses non invitées.
    const notInvited = /b[êe]ta priv[ée]e|invit/i.test(providerError);
    return NextResponse.redirect(`${origin}/connexion?erreur=${notInvited ? "not_invited" : "oauth"}`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/connexion?erreur=oauth`);
}
