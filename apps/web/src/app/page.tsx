import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server/session";

export default async function RootPage() {
  const user = await getCurrentUser();
  redirect(user ? "/accueil" : "/connexion");
}
