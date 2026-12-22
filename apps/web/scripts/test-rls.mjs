#!/usr/bin/env node
/**
 * Vérifie l'isolation des données entre deux comptes (RLS) et la restriction bêta.
 * À lancer UNIQUEMENT sur la base locale :  pnpm test:rls
 * Crée deux comptes de test jetables, puis les supprime.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url?.includes("127.0.0.1") && !url?.includes("localhost")) {
  console.error("Ce test ne s'exécute que sur Supabase en local.");
  process.exit(1);
}
const admin = createClient(url, secret, { auth: { persistSession: false } });
const stamp = Date.now();
const users = [`rls-a-${stamp}@example.com`, `rls-b-${stamp}@example.com`];
const password = "MotDePasse123!";
let failures = 0;
const probes = [];
const uploaded = [];
const check = (label, ok) => {
  console.log(`${ok ? "✓" : "✗"} ${label}`);
  if (!ok) failures++;
};

async function signIn(email) {
  const c = createClient(url, publishable, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return c;
}

const created = [];
try {
  // Restriction bêta : une adresse non invitée est refusée par le hook.
  // (Le hook s'applique aux inscriptions publiques : e-mail, Google, invitations.)
  const visitor = createClient(url, publishable, { auth: { persistSession: false } });
  const refused = await visitor.auth.signUp({ email: `pas-invite-${stamp}@example.com`, password });
  check("une adresse non invitée ne peut pas s'inscrire", Boolean(refused.error));
  if (refused.error) console.log(`  message affiché : « ${refused.error.message} »`);
  const invitedProbe = `rls-probe-${stamp}@example.com`;
  await admin.from("beta_invitations").insert({ email: invitedProbe, note: "test RLS" });
  const accepted = await visitor.auth.signUp({ email: invitedProbe, password });
  check("une adresse invitée peut s'inscrire", !accepted.error);
  if (accepted.data?.user?.id) created.push(accepted.data.user.id);
  probes.push(invitedProbe);

  for (const email of users) {
    await admin.from("beta_invitations").insert({ email, note: "test RLS" });
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    created.push(data.user.id);
  }
  const a = await signIn(users[0]);
  const b = await signIn(users[1]);
  const userA = created.at(-2);
  const anon = createClient(url, publishable, { auth: { persistSession: false } });

  const { data: wsA } = await a.from("workspaces").select("id").single();
  const { data: wsB } = await b.from("workspaces").select("id").single();
  check("chaque compte a son propre espace", wsA?.id && wsB?.id && wsA.id !== wsB.id);

  const { data: offer, error: offerErr } = await a.from("offers").insert({ workspace_id: wsA.id, name: "Offre privée A" }).select("id").single();
  check("A peut créer une offre dans son espace", !offerErr && offer);
  const { data: prep } = await a.from("call_preparations").insert({ workspace_id: wsA.id, title: "Prépa A" }).select("id").single();
  const { data: ks } = await a.from("knowledge_sources").insert({ workspace_id: wsA.id, title: "Note A", kind: "text", content: "secret" }).select("id").single();

  for (const table of ["offers", "call_preparations", "knowledge_sources", "business_profiles", "profiles", "notifications", "calls"]) {
    const { data } = await b.from(table).select("*").eq(table === "profiles" ? "user_id" : "workspace_id", table === "profiles" ? userA : wsA.id);
    check(`B ne voit rien de A dans ${table}`, (data ?? []).length === 0);
  }
  // Liste d'attente : une inscription existe, mais personne ne peut la lire ni en écrire côté client.
  const waitProbe = `rls-attente-${stamp}@example.com`;
  await admin.from("waitlist_entries").insert({ email: waitProbe, first_name: "Test" });
  probes.push(waitProbe);
  const anonWait = await anon.from("waitlist_entries").insert({ email: `intrus-${stamp}@example.com` });
  check("un visiteur anonyme ne peut pas écrire directement dans la liste d'attente", Boolean(anonWait.error));
  const userWait = await a.from("waitlist_entries").select("*");
  check("la liste d'attente n'est pas lisible par les utilisateurs", (userWait.data ?? []).length === 0);

  // Audience du site : tables et fonctions réservées au serveur.
  for (const table of ["site_events", "site_salts", "app_admins", "site_presence"]) {
    const read = await a.from(table).select("*");
    check(`${table} n'est pas lisible par les utilisateurs`, Boolean(read.error) || (read.data ?? []).length === 0);
  }
  const selfAdmin = await a.from("app_admins").insert({ user_id: userA });
  check("un utilisateur ne peut pas se nommer administrateur", Boolean(selfAdmin.error));
  const stats = await a.rpc("site_stats", { p_days: 7 });
  check("un utilisateur ne peut pas appeler les statistiques du site", Boolean(stats.error));
  const live = await a.rpc("site_live");
  check("un utilisateur ne peut pas voir les visiteurs en direct", Boolean(live.error));
  const forgedPing = await anon.rpc("ping_site_presence", { p_path: "/", p_ip: "1.1.1.1", p_agent: "x" });
  check("un visiteur anonyme ne peut pas écrire directement une présence", Boolean(forgedPing.error));
  const forgedEvent = await anon.rpc("record_site_event", { p_kind: "view", p_path: "/", p_ip: "1.1.1.1", p_agent: "x" });
  check("un visiteur anonyme ne peut pas écrire directement un événement d'audience", Boolean(forgedEvent.error));

  // Rewards : tables et fonctions réservées au serveur (session Rewards propre, vérifiée côté serveur).
  const rewardsTables = ["rewards_settings", "rewards_members", "rewards_login_tokens", "rewards_sessions", "rewards_ledger", "rewards_events",
    "rewards_missions", "rewards_mission_completions", "rewards_referrals", "rewards_items", "rewards_redemptions", "rewards_admin_log"];
  for (const table of rewardsTables) {
    const read = await a.from(table).select("*");
    check(`${table} n'est pas lisible par les utilisateurs`, Boolean(read.error) || (read.data ?? []).length === 0);
    const anonRead = await anon.from(table).select("*");
    check(`${table} n'est pas lisible par un visiteur anonyme`, Boolean(anonRead.error) || (anonRead.data ?? []).length === 0);
  }
  const forgedPoints = await anon.from("rewards_ledger").insert({ member_id: crypto.randomUUID(), amount: 1000, kind: "adjustment", label: "x", idem_key: `x-${stamp}` });
  check("un visiteur anonyme ne peut pas se créditer des points", Boolean(forgedPoints.error));
  const forgedMember = await a.from("rewards_members").insert({ email: `intrus-rw-${stamp}@example.com`, email_canonical: `intrus-rw-${stamp}@example.com`, referral_code: "ABCDEFGH" });
  check("un utilisateur ne peut pas créer de membre Rewards directement", Boolean(forgedMember.error));
  for (const [fn, args] of [
    ["rewards_redeem", { p_member: crypto.randomUUID(), p_item: crypto.randomUUID() }],
    ["rewards_stats", { p_days: 7 }],
    ["rewards_leaderboard", { p_month: true }],
    ["rewards_cancel_redemption", { p_redemption: crypto.randomUUID(), p_admin: userA }],
  ]) {
    const call = await a.rpc(fn, args);
    check(`un utilisateur ne peut pas appeler ${fn}`, Boolean(call.error));
  }

  for (const table of ["offers", "workspaces", "beta_invitations", "waitlist_entries", "extension_sessions"]) {
    const { data } = await anon.from(table).select("*");
    check(`un visiteur anonyme ne lit rien dans ${table}`, (data ?? []).length === 0);
  }

  const upd = await b.from("offers").update({ name: "piraté" }).eq("id", offer.id).select();
  check("B ne peut pas modifier une offre de A", (upd.data ?? []).length === 0);
  const del = await b.from("call_preparations").delete().eq("id", prep.id).select();
  check("B ne peut pas supprimer une préparation de A", (del.data ?? []).length === 0);
  const ins = await b.from("offers").insert({ workspace_id: wsA.id, name: "intrus" });
  check("B ne peut pas écrire dans l'espace de A", Boolean(ins.error));

  // Lien croisé : B ne peut pas rattacher sa préparation à une offre de A.
  const cross = await b.from("call_preparations").insert({ workspace_id: wsB.id, title: "x", offer_id: offer.id });
  check("B ne peut pas référencer une offre de A", Boolean(cross.error));

  // Assistant : conversations personnelles, messages rattachés à une conversation du même compte.
  const { data: conv, error: convErr } = await a.from("assistant_conversations").insert({ workspace_id: wsA.id, title: "Conv A" }).select("id").single();
  check("A peut créer une conversation avec l'assistant", !convErr && conv);
  const msgA = await a.from("assistant_messages").insert({ conversation_id: conv.id, workspace_id: wsA.id, role: "user", content: "question privée" });
  check("A peut écrire dans sa conversation", !msgA.error);
  for (const table of ["assistant_conversations", "assistant_messages"]) {
    const { data } = await b.from(table).select("*").eq("workspace_id", wsA.id);
    check(`B ne voit rien de A dans ${table}`, (data ?? []).length === 0);
  }
  const intrusion = await b.from("assistant_messages").insert({ conversation_id: conv.id, workspace_id: wsB.id, role: "assistant", content: "intrus" });
  check("B ne peut pas écrire dans une conversation de A", Boolean(intrusion.error));
  const spoof = await b.from("assistant_conversations").insert({ workspace_id: wsB.id, user_id: userA, title: "usurpée" });
  check("B ne peut pas créer une conversation au nom de A", Boolean(spoof.error));

  const inv = await a.from("beta_invitations").select("*");
  check("la liste bêta n'est pas lisible par les utilisateurs", (inv.data ?? []).length === 0);

  // Stockage privé : B ne peut pas déposer ni lire dans le dossier de A.
  const up = await b.storage.from("knowledge").upload(`${wsA.id}/${ks.id}/intrus.txt`, new Blob(["x"], { type: "text/plain" }));
  check("B ne peut pas déposer de fichier dans le dossier de A", Boolean(up.error));
  const upA = await a.storage.from("knowledge").upload(`${wsA.id}/${ks.id}/note.txt`, new Blob(["contenu A"], { type: "text/plain" }));
  check("A peut déposer un fichier dans son dossier", !upA.error);
  if (!upA.error) uploaded.push(`${wsA.id}/${ks.id}/note.txt`);
  const dl = await b.storage.from("knowledge").download(`${wsA.id}/${ks.id}/note.txt`);
  check("B ne peut pas lire un fichier de A", Boolean(dl.error));
  const pub = await fetch(`${url}/storage/v1/object/public/knowledge/${wsA.id}/${ks.id}/note.txt`);
  check("le bucket n'est pas public", pub.status >= 400);

  // Agendas : connexions et événements écrits par le serveur seulement, lisibles par les membres de l'espace.
  const userB = created.at(-1);
  const { data: connB } = await admin.from("calendar_connections").insert({ workspace_id: wsB.id, user_id: userB, provider: "google_calendar" }).select("id").single();
  const { data: evB } = await admin
    .from("calendar_events")
    .insert({ workspace_id: wsB.id, connection_id: connB.id, provider: "google_calendar", external_id: `ev-${stamp}`, starts_at: new Date(Date.now() + 3_600_000).toISOString() })
    .select("id")
    .single();
  const { data: connA } = await admin.from("calendar_connections").insert({ workspace_id: wsA.id, user_id: userA, provider: "calendly" }).select("id").single();
  const mismatch = await admin
    .from("calendar_events")
    .insert({ workspace_id: wsA.id, connection_id: connB.id, provider: "google_calendar", external_id: `x-${stamp}`, starts_at: new Date().toISOString() });
  check("un événement ne peut pas être rattaché à la connexion d'un autre espace", Boolean(mismatch.error));
  for (const table of ["calendar_connections", "calendar_events"]) {
    const { data } = await a.from(table).select("*").eq("workspace_id", wsB.id);
    check(`A ne voit rien de B dans ${table}`, (data ?? []).length === 0);
  }
  const ownEvents = await b.from("calendar_events").select("id");
  check("B lit ses propres événements d'agenda", (ownEvents.data ?? []).length === 1);
  const fakeEvent = await a
    .from("calendar_events")
    .insert({ workspace_id: wsA.id, connection_id: connA.id, provider: "calendly", external_id: `faux-${stamp}`, starts_at: new Date().toISOString() });
  check("un utilisateur ne peut pas créer d'événement d'agenda lui-même", Boolean(fakeEvent.error));
  const fakeConn = await a.from("calendar_connections").update({ status: "active" }).eq("id", connA.id).select();
  check("un utilisateur ne peut pas modifier l'état d'une connexion d'agenda", Boolean(fakeConn.error) || (fakeConn.data ?? []).length === 0);
  const forged = await b.from("calendar_events").update({ starts_at: new Date().toISOString() }).eq("id", evB.id).select();
  check("l'horaire d'un événement importé n'est pas modifiable par l'utilisateur", Boolean(forged.error));
  const classify = await b.from("calendar_events").update({ classification: "commercial" }).eq("id", evB.id).select("classification");
  check("l'utilisateur peut classer son événement comme commercial", !classify.error && classify.data?.[0]?.classification === "commercial");
  const crossEvent = await a.from("call_preparations").update({ calendar_event_id: evB.id }).eq("id", prep.id).select();
  check("A ne peut pas lier sa préparation à un événement de B", Boolean(crossEvent.error));

  // Résultat commercial : un montant n'existe que pour un contrat signé.
  const { data: callA } = await a.from("calls").insert({ workspace_id: wsA.id, title: "Appel A", status: "completed" }).select("id").single();
  const badAmount = await a.from("calls").update({ outcome: "lost", outcome_amount: 1000 }).eq("id", callA.id).select();
  check("un montant est refusé pour une opportunité perdue", Boolean(badAmount.error));
  const won = await a.from("calls").update({ outcome: "won", outcome_amount: 4500 }).eq("id", callA.id).select("outcome");
  check("A peut renseigner un contrat signé avec son montant", !won.error && won.data?.[0]?.outcome === "won");
  const steal = await b.from("calls").update({ outcome: "lost", outcome_amount: null }).eq("id", callA.id).select();
  check("B ne peut pas modifier le résultat d'un appel de A", (steal.data ?? []).length === 0);

  // Colonnes protégées
  // Visite guidée : chacun ne lit et ne modifie que son propre état.
  const tourB = await b.from("user_preferences").update({ product_tour_seen_at: new Date().toISOString() }).eq("user_id", userA).select("user_id");
  check("B ne peut pas modifier l'état de la visite guidée de A", (tourB.data ?? []).length === 0);
  const tourA = await a.from("user_preferences").update({ product_tour_seen_at: new Date().toISOString() }).eq("user_id", userA).select("product_tour_seen_at");
  check("A peut enregistrer sa visite guidée", Boolean(tourA.data?.[0]?.product_tour_seen_at));
  const prefs = await a.from("user_preferences").update({ keep_raw_audio: true }).eq("user_id", userA).select("keep_raw_audio");
  check("l'audio brut ne peut pas être activé", Boolean(prefs.error) || prefs.data?.[0]?.keep_raw_audio === false);
} catch (e) {
  console.error("Erreur pendant le test :", e.message ?? e);
  failures++;
} finally {
  if (uploaded.length) await admin.storage.from("knowledge").remove(uploaded);
  for (const id of created) await admin.auth.admin.deleteUser(id);
  await admin.from("beta_invitations").delete().in("email", [...users, ...probes]);
  await admin.from("waitlist_entries").delete().in("email", probes);
}
console.log(failures === 0 ? "\nTous les contrôles d'isolation passent." : `\n${failures} contrôle(s) en échec.`);
process.exit(failures === 0 ? 0 : 1);
