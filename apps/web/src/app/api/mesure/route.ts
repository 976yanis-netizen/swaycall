import { siteEventSchema } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp } from "@/lib/server/rate-limit";
import { logError } from "@/lib/server/log";

const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|facebookexternalhit|whatsapp/i;
const done = () => new Response(null, { status: 204 });

/** Mesure d'audience du site public, sans cookie. Répond toujours 204 : rien à apprendre de la réponse. */
export async function POST(request: Request) {
  // Uniquement depuis nos propres pages.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return done();
  const agent = request.headers.get("user-agent") ?? "";
  if (!agent || BOTS.test(agent)) return done();

  try {
    const raw = await request.text();
    if (raw.length > 2000) return done();
    const parsed = siteEventSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return done();
    const { kind, path, label, zone, source } = parsed.data;
    const admin = createAdminClient();
    const ip = await clientIp();
    const device = /mobile|android|iphone|ipad/i.test(agent) ? "mobile" : "ordinateur";
    // Présence en direct : à l'arrivée (vue), puis à chaque signal ; effacée au départ.
    const presence =
      kind === "view" || kind === "ping" || kind === "leave"
        ? admin.rpc("ping_site_presence", { p_path: path, p_ip: ip, p_agent: agent, p_source: source, p_device: device, p_leave: kind === "leave" })
        : null;
    const event =
      kind === "ping" || kind === "leave"
        ? null
        : admin.rpc("record_site_event", { p_kind: kind, p_path: path, p_ip: ip, p_agent: agent, p_label: label, p_zone: zone, p_source: source, p_device: device });
    for (const res of await Promise.all([presence, event])) if (res?.error) throw res.error;
  } catch (e) {
    if (!(e instanceof SyntaxError)) logError("mesure", e);
  }
  return done();
}
