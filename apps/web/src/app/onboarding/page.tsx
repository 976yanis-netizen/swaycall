import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ONBOARDING_STEPS, type OnboardingStep } from "@swaycall/shared";
import { requireAppContext } from "@/lib/server/session";
import { publicEnv } from "@/lib/env";
import { OnboardingFlow } from "./onboarding-flow";

export const metadata: Metadata = { title: "Bienvenue" };

export default async function OnboardingPage() {
  const ctx = await requireAppContext();
  if (ctx.profile.onboarding_completed_at) redirect("/accueil");

  const { data: business } = await ctx.supabase
    .from("business_profiles")
    .select(
      "company_name, website, activity_type, activity_other, offer_summary, main_goal, main_goal_other",
    )
    .eq("workspace_id", ctx.workspaceId)
    .single();

  const step = (ONBOARDING_STEPS as readonly string[]).includes(
    ctx.profile.onboarding_step,
  )
    ? (ctx.profile.onboarding_step as OnboardingStep)
    : "identity";

  return (
    <OnboardingFlow
      initialStep={step === "done" ? "extension" : step}
      extensionStoreUrl={publicEnv.extensionStoreUrl}
      initial={{
        first_name: ctx.profile.first_name ?? "",
        last_name: ctx.profile.last_name ?? "",
        company_name: business?.company_name ?? "",
        website: business?.website ?? "",
        activity_type: business?.activity_type ?? null,
        activity_other: business?.activity_other ?? "",
        offer_summary: business?.offer_summary ?? "",
        main_goal: business?.main_goal ?? null,
        main_goal_other: business?.main_goal_other ?? "",
      }}
    />
  );
}
