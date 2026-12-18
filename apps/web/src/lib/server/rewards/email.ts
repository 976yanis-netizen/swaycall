import "server-only";
import { serverEnv } from "@/lib/server/env";
import { logError } from "@/lib/server/log";

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** E-mail du lien de connexion Rewards, aux couleurs du site. */
function loginEmail(url: string, welcome: boolean) {
  const title = welcome ? "Active ton espace Rewards" : "Ton lien de connexion Rewards";
  const intro = welcome
    ? "Bienvenue dans SwayCall Rewards. Confirme ton adresse pour activer ton espace, récupérer tes premiers points et ton lien de parrainage."
    : "Voici ton lien pour ouvrir ton espace Rewards.";
  const link = escape(url);
  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#f3f6f4;font-family:Manrope,Segoe UI,Helvetica,Arial,sans-serif;color:#0d1f17">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e1ebe5">
<tr><td style="background:#06100c;padding:28px 32px;color:#ffffff">
<div style="font-size:13px;letter-spacing:.04em;color:#80f4c6;font-weight:700">SWAYCALL REWARDS</div>
<div style="font-size:24px;font-weight:800;letter-spacing:-.02em;margin-top:8px">${title}</div>
</td></tr>
<tr><td style="padding:28px 32px">
<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#3b5248">${intro}</p>
<a href="${link}" style="display:inline-block;background:#102a20;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 24px;border-radius:999px">${welcome ? "Activer mon espace" : "Ouvrir mon espace"}</a>
<p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#5d7368">Ce lien est valable 15 minutes et ne fonctionne qu'une fois. Si tu n'as rien demandé, ignore cet e-mail : aucun compte ne sera activé.</p>
</td></tr></table>
<p style="font-size:12px;color:#7d9188;margin-top:16px">SwayCall · swaycall.fr</p>
</td></tr></table></body></html>`;
  const text = `${title}\n\n${intro}\n\n${url}\n\nCe lien est valable 15 minutes et ne fonctionne qu'une fois. Si tu n'as rien demandé, ignore cet e-mail.`;
  return { subject: title, html, text };
}

/** Envoie le lien. Renvoie false si l'envoi a échoué (l'appelant garde un message générique). */
export async function sendLoginEmail(to: string, url: string, welcome: boolean): Promise<boolean> {
  const key = serverEnv.resendApiKey;
  if (!key) {
    if (process.env.NODE_ENV !== "production") {
      // Développement local sans Resend : le lien est lisible dans la console du serveur.
      console.info(`[swaycall:rewards] lien de connexion pour ${to} : ${url}`);
      return true;
    }
    logError("rewards-email", new Error("RESEND_API_KEY manquante"));
    return false;
  }
  try {
    const mail = loginEmail(url, welcome);
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: serverEnv.rewardsEmailFrom, to: [to], ...mail }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}`);
    return true;
  } catch (e) {
    logError("rewards-email", e);
    return false;
  }
}
