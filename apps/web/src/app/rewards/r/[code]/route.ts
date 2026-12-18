import { NextResponse } from "next/server";
import { REWARDS_REFERRAL_COOKIE, referralCodeSchema } from "@swaycall/shared/rewards";
import { publicEnv } from "@/lib/env";

/** Lien de parrainage : mémorise le code 30 jours puis ouvre la page du programme. */
export async function GET(request: Request, ctx: RouteContext<"/rewards/r/[code]">) {
  const { code } = await ctx.params;
  const parsed = referralCodeSchema.safeParse(code);
  const url = new URL("/rewards", request.url);
  if (!parsed.success) return NextResponse.redirect(url);
  url.searchParams.set("ref", parsed.data);
  url.hash = "rejoindre";
  const res = NextResponse.redirect(url);
  res.cookies.set(REWARDS_REFERRAL_COOKIE, parsed.data, {
    httpOnly: true,
    secure: publicEnv.appUrl.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 3600,
  });
  return res;
}
