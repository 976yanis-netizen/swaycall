import { sitePresenceSchema } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp } from "@/lib/server/rate-limit";
import { logError } from "@/lib/server/log";
import { deviceOf, isMeasurableRequest } from "@/lib/server/measure";

const done = () => new Response(null, { status: 204 });

/** Présence en direct sur le site public, sans cookie. Mêmes garde-fous que /api/mesure. */
export async function POST(request: Request) {
  const agent = request.headers.get("user-agent") ?? "";
  if (!isMeasurableRequest(request, agent)) return done();
  try {
    const raw = await request.text();
    if (raw.length > 500) return done();
    const parsed = sitePresenceSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return done();
    const { present, path, source } = parsed.data;
    const { error } = await createAdminClient().rpc("touch_site_presence", {
      p_present: present,
      p_path: path,
      p_ip: await clientIp(),
      p_agent: agent,
      p_source: source,
      p_device: deviceOf(agent),
    });
    if (error) throw error;
  } catch (e) {
    if (!(e instanceof SyntaxError)) logError("mesure.presence", e);
  }
  return done();
}
