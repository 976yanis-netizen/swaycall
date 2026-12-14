import type { Metadata } from "next";
import { requireAppContext } from "@/lib/server/session";
import { PageContainer, PageHeader } from "@/components/app/page";
import { CopilotTabs } from "../tabs";
import { BusinessForm, type BusinessValues } from "./business-form";

export const metadata: Metadata = { title: "Mon activité" };

export default async function BusinessProfilePage() {
  const { supabase, workspaceId } = await requireAppContext();
  const { data } = await supabase.from("business_profiles").select("*").eq("workspace_id", workspaceId).single();
  const keys: (keyof BusinessValues)[] = [
    "company_name", "website", "activity_type", "activity_other", "offer_summary", "description", "ideal_customer",
    "prospect_pains", "selling_points", "common_objections", "objection_responses", "competitors", "sales_process",
    "positioning", "guarantees", "goals", "tone", "instructions",
  ];
  const initial = Object.fromEntries(keys.map((k) => [k, (data?.[k] as string | null) ?? ""])) as BusinessValues;

  return (
    <PageContainer width="narrow">
      <PageHeader title="Mon copilote" description="Tout ce que ton copilote doit savoir sur toi. Chaque champ est facultatif et modifiable à tout moment." />
      <CopilotTabs active="activite" />
      <BusinessForm initial={initial} />
    </PageContainer>
  );
}
