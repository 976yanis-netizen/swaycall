import type { Metadata } from "next";
import { BookOpen, Sparkles } from "lucide-react";
import { KNOWLEDGE_KINDS } from "@swaycall/shared";
import { requireAppContext } from "@/lib/server/session";
import { EmptyState, PageContainer, PageHeader } from "@/components/app/page";
import { AddSourceDialog } from "./add-source-dialog";
import { KnowledgeFilters } from "./filters";
import { KnowledgeList } from "./knowledge-list";

export const metadata: Metadata = { title: "Base de connaissances" };

export default async function KnowledgePage({ searchParams }: PageProps<"/connaissances">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const kind = typeof sp.type === "string" && KNOWLEDGE_KINDS.some((k) => k.value === sp.type) ? sp.type : "";
  const category = typeof sp.categorie === "string" ? sp.categorie.slice(0, 80) : "";

  const { supabase, workspaceId } = await requireAppContext();
  let query = supabase
    .from("knowledge_sources")
    .select("id, title, kind, category, status, file_name, size_bytes, url, updated_at, offer_id, offers(name)")
    .order("updated_at", { ascending: false })
    .limit(200);
  if (q) {
    const safe = q.replace(/[%_,()\\]/g, " ");
    query = query.or(`title.ilike.%${safe}%,content.ilike.%${safe}%,category.ilike.%${safe}%`);
  }
  if (kind) query = query.eq("kind", kind as never);
  if (category) query = query.eq("category", category);

  const [{ data: sources }, { count: total }, { data: cats }, { data: offers }, { data: copilots }] = await Promise.all([
    query,
    supabase.from("knowledge_sources").select("id", { count: "exact", head: true }),
    supabase.from("knowledge_sources").select("category").not("category", "is", null),
    supabase.from("offers").select("id, name").order("name"),
    supabase.from("copilot_profiles").select("id, name").order("name"),
  ]);
  const categories = [...new Set((cats ?? []).map((c) => c.category!).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  const options = { offers: offers ?? [], copilots: copilots ?? [], categories, workspaceId };

  return (
    <PageContainer>
      <PageHeader
        title="Base de connaissances"
        description="Tes scripts, études de cas, documents et notes. Tout ce qui peut aider ton copilote à te souffler les bons arguments."
        actions={(total ?? 0) > 0 ? <AddSourceDialog {...options} /> : null}
      />
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-brand-200/70 bg-brand-50/50 px-4 py-3 text-[13px] leading-relaxed text-brand-900">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-brand-600" />
        <p>
          Tes sources sont enregistrées en toute sécurité. L&apos;extraction et l&apos;analyse automatique de leur contenu par l&apos;IA arrivent prochainement :
          le statut de chaque source t&apos;indique si elle a déjà été traitée.
        </p>
      </div>
      {(total ?? 0) === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Ta base de connaissances est vide"
          description="Ajoute un script de vente, une étude de cas, une objection et sa réponse, ou importe un document PDF."
          action={<AddSourceDialog {...options} label="Ajouter une première source" />}
        />
      ) : (
        <>
          <KnowledgeFilters q={q} kind={kind} category={category} categories={categories} />
          <KnowledgeList sources={sources ?? []} {...options} filtered={Boolean(q || kind || category)} />
        </>
      )}
    </PageContainer>
  );
}
