#!/usr/bin/env node
/**
 * Gestion de la liste d'accès à la bêta privée.
 *
 *   pnpm invite ajouter prenom@exemple.fr "note facultative"
 *   pnpm invite retirer prenom@exemple.fr
 *   pnpm invite liste
 *   pnpm invite attente            (inscrits de la liste d'attente du site)
 *
 * Utilise la clé secrète Supabase (SUPABASE_SECRET_KEY), lue depuis apps/web/.env.local.
 * Une adresse ajoutée peut ensuite s'inscrire (Google ou e-mail) ; les autres sont refusées
 * côté serveur par le hook « before user created ».
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY sont requis (apps/web/.env.local).");
  process.exit(1);
}
const [command, rawEmail, note] = process.argv.slice(2);
const headers = { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" };
const base = `${url.replace(/\/$/, "")}/rest/v1`;
const rest = `${base}/beta_invitations`;
const email = rawEmail?.trim().toLowerCase();
const validEmail = (e) => typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

async function call(input, init) {
  const res = await fetch(input, { ...init, headers: { ...headers, ...(init?.headers ?? {}) } });
  if (!res.ok) {
    console.error(`Erreur ${res.status} : ${await res.text()}`);
    process.exit(1);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

switch (command) {
  case "ajouter":
  case "add": {
    if (!validEmail(email)) throw new Error("Adresse e-mail invalide.");
    await call(`${rest}?on_conflict=email`, {
      method: "POST",
      headers: { prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ email, note: note ?? null, revoked_at: null }),
    });
    // Si la personne venait de la liste d'attente, on la marque comme invitée.
    await call(`${base}/waitlist_entries?email=eq.${encodeURIComponent(email)}&invited_at=is.null`, {
      method: "PATCH",
      headers: { prefer: "return=minimal" },
      body: JSON.stringify({ invited_at: new Date().toISOString() }),
    });
    console.log(`✓ ${email} peut maintenant s'inscrire à la bêta.`);
    break;
  }
  case "retirer":
  case "remove": {
    if (!validEmail(email)) throw new Error("Adresse e-mail invalide.");
    await call(`${rest}?email=eq.${encodeURIComponent(email)}`, {
      method: "PATCH",
      headers: { prefer: "return=minimal" },
      body: JSON.stringify({ revoked_at: new Date().toISOString() }),
    });
    console.log(`✓ Invitation de ${email} retirée (un compte déjà créé n'est pas supprimé).`);
    break;
  }
  case "liste":
  case "list": {
    const rows = await call(`${rest}?select=email,note,created_at,accepted_at,revoked_at&order=created_at.desc`);
    if (rows.length === 0) console.log("Aucune invitation.");
    for (const r of rows) {
      const status = r.revoked_at ? "retirée" : r.accepted_at ? "inscrite" : "en attente";
      console.log(`${r.email.padEnd(36)} ${status.padEnd(11)} ${r.note ?? ""}`);
    }
    break;
  }
  case "attente":
  case "waitlist": {
    const rows = await call(`${base}/waitlist_entries?select=email,first_name,activity,created_at,invited_at&order=created_at.asc`);
    if (rows.length === 0) console.log("Personne sur la liste d'attente pour l'instant.");
    for (const r of rows) {
      const date = new Date(r.created_at).toLocaleDateString("fr-FR");
      const status = r.invited_at ? "invitée" : "en attente";
      console.log(`${r.email.padEnd(36)} ${status.padEnd(11)} ${date.padEnd(11)} ${(r.first_name ?? "").padEnd(16)} ${r.activity ?? ""}`);
    }
    console.log(`\n${rows.length} inscrit(s), dont ${rows.filter((r) => !r.invited_at).length} en attente. Pour inviter : pnpm invite ajouter <email>`);
    break;
  }
  default:
    console.log('Usage : pnpm invite ajouter <email> ["note"] | retirer <email> | liste | attente');
}
