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

  // Colonnes protégées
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
