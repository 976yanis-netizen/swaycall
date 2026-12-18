import { siteEventSchema } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp } from "@/lib/server/rate-limit";
import { logError } from "@/lib/server/log";
import { deviceOf, isMeasurableRequest } from "@/lib/server/measure";

const done = () => new Response(null, { status: 204 });

/** Mesure d'audience du site public, sans cookie. Répond toujours 204 : rien à apprendre de la réponse. */
export async function POST(request: Request) {
  const agent = request.headers.get("user-agent") ?? "";
  if (!isMeasurableRequest(request, agent)) return done();

  try {
    const raw = await request.text();
    if (raw.length > 2000) return done();
    const parsed = siteEventSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return done();
    const { kind, path, label, zone, source } = parsed.data;
    const { error } = await createAdminClient().rpc("record_site_event", {
      p_kind: kind,
      p_path: path,
      p_ip: await clientIp(),
      p_agent: agent,
      p_label: label,
      p_zone: zone,
      p_source: source,
      p_device: deviceOf(agent),
    });
    if (error) throw error;
  } catch (e) {
    if (!(e instanceof SyntaxError)) logError("mesure", e);
  }
  return done();
}
