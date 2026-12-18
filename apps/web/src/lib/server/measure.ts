const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|facebookexternalhit|whatsapp/i;

/** Mesure acceptée seulement depuis nos propres pages et pour un vrai navigateur. */
export function isMeasurableRequest(request: Request, agent: string) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  return Boolean(agent) && !BOTS.test(agent);
}

export const deviceOf = (agent: string) => (/mobile|android|iphone|ipad/i.test(agent) ? "mobile" : "ordinateur");
