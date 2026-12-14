"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  ClipboardList,
  History,
  Loader2,
  Maximize2,
  Minimize2,
  Package,
  SquarePen,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type { AssistantAction, AssistantConversationSummary, AssistantMessage } from "@swaycall/shared";
import {
  deleteAssistantConversation,
  getAssistantConversation,
  listAssistantConversations,
  runAssistantAction,
  sendAssistantMessage,
} from "@/lib/actions/assistant";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AssistantMarkdown } from "@/components/assistant/assistant-markdown";
import { useAssistant } from "@/components/assistant/assistant-provider";
import { cn } from "@/lib/utils";

const LAST_CONVERSATION_KEY = "sc:assistant-conversation";

/** Propositions de départ, adaptées à la page affichée. */
function starters(pathname: string): { label: string; prompt: string; icon: typeof ClipboardList }[] {
  const base = [
    { label: "Préparer mon prochain appel", prompt: "Aide-moi à préparer mon prochain appel", icon: ClipboardList },
    { label: "Améliorer mon copilote", prompt: "Comment améliorer mon copilote ?", icon: Wand2 },
    { label: "Travailler une offre", prompt: "Aide-moi à travailler mon offre", icon: Package },
    { label: "Enrichir ma base de connaissances", prompt: "Que devrais-je ajouter à ma base de connaissances ?", icon: BookOpen },
  ];
  const first = pathname.startsWith("/offres")
    ? 2
    : pathname.startsWith("/copilote")
      ? 1
      : pathname.startsWith("/connaissances")
        ? 3
        : 0;
  return [base[first]!, ...base.filter((_, i) => i !== first)];
}

export function AssistantPanel() {
  const { open, expanded, mode, setOpen, setExpanded } = useAssistant();
  const pathname = usePathname();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [conversations, setConversations] = useState<AssistantConversationSummary[] | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const restored = useRef(false);

  const loadConversation = useCallback(async (id: string) => {
    setLoadingConversation(true);
    const res = await getAssistantConversation(id);
    setLoadingConversation(false);
    if (res.ok && res.data && res.data.length > 0) {
      setConversationId(id);
      setMessages(res.data);
      window.localStorage.setItem(LAST_CONVERSATION_KEY, id);
    } else {
      window.localStorage.removeItem(LAST_CONVERSATION_KEY);
    }
  }, []);

  // À la première ouverture : reprend la dernière conversation.
  useEffect(() => {
    if (!open || restored.current) return;
    restored.current = true;
    const last = window.localStorage.getItem(LAST_CONVERSATION_KEY);
    // Chargement asynchrone déclenché une seule fois : l'indicateur de chargement est voulu.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (last) void loadConversation(last);
  }, [open, loadConversation]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || sending) return;
      setSending(true);
      setDraft("");
      // Affichage immédiat de la question, remplacée par la version enregistrée.
      const tempId = `temp-${Date.now()}`;
      setMessages((m) => [...m, { id: tempId, role: "user", content, actions: [], engine: null, createdAt: new Date().toISOString() }]);
      const res = await sendAssistantMessage({ conversationId, content, page: pathname });
      setSending(false);
      if (!res.ok || !res.data) {
        setMessages((m) => m.filter((x) => x.id !== tempId));
        setDraft(content);
        toast.error(res.ok ? "Une erreur est survenue." : res.error);
        return;
      }
      const { conversationId: id, userMessage, reply } = res.data;
      setConversationId(id);
      window.localStorage.setItem(LAST_CONVERSATION_KEY, id);
      setMessages((m) => [...m.filter((x) => x.id !== tempId), userMessage, reply]);
      setConversations(null);
    },
    [conversationId, pathname, sending],
  );

  const newConversation = () => {
    setConversationId(null);
    setMessages([]);
    window.localStorage.removeItem(LAST_CONVERSATION_KEY);
    inputRef.current?.focus();
  };

  const updateAction = (messageId: string, action: AssistantAction) =>
    setMessages((list) => list.map((m) => (m.id === messageId ? { ...m, actions: m.actions.map((a) => (a.id === action.id ? action : a)) } : m)));

  if (!open) return null;

  return (
    <aside
      aria-label="Assistant SwayCall"
      className={cn(
        "sc-fade-up fixed inset-2 z-50 flex flex-col overflow-hidden rounded-xl bg-background shadow-[0_0_0_1px_rgb(0_0_0/0.08)] lg:static lg:inset-auto lg:z-auto",
        expanded ? "lg:min-w-0 lg:flex-1" : "lg:w-[400px] lg:shrink-0 xl:w-[420px]",
      )}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        if (expanded) setExpanded(false);
        else setOpen(false);
      }}
    >
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 px-3">
        <RecentsMenu
          conversations={conversations}
          activeId={conversationId}
          onOpen={async () => {
            const res = await listAssistantConversations();
            setConversations(res.ok ? (res.data ?? []) : []);
          }}
          onSelect={(id) => void loadConversation(id)}
          onDelete={async (id) => {
            const res = await deleteAssistantConversation(id);
            if (!res.ok) {
              toast.error(res.error);
              return;
            }
            setConversations((list) => list?.filter((c) => c.id !== id) ?? null);
            if (id === conversationId) newConversation();
          }}
        />
        <div className="flex items-center gap-1">
          <IconButton label="Nouvelle conversation" onClick={newConversation} disabled={messages.length === 0}>
            <SquarePen />
          </IconButton>
          <IconButton label={expanded ? "Réduire l’assistant" : "Agrandir l’assistant"} onClick={() => setExpanded(!expanded)} className="hidden lg:grid">
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </IconButton>
          <IconButton label="Fermer l'assistant" onClick={() => setOpen(false)}>
            <X />
          </IconButton>
        </div>
      </header>

      <div ref={scrollRef} className="sc-scroll min-h-0 flex-1 overflow-y-auto">
        <div className={cn("mx-auto flex min-h-full w-full flex-col px-5", expanded && "max-w-2xl")}>
          {loadingConversation ? (
            <div className="grid flex-1 place-items-center text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <EmptyState mode={mode} pathname={pathname} onPick={(p) => void send(p)} />
          ) : (
            <ol className="grid gap-5 py-4" aria-live="polite">
              {messages.map((m) => (
                <li key={m.id}>
                  {m.role === "user" ? (
                    <div className="flex justify-end">
                      <p className="max-w-[85%] rounded-2xl rounded-br-md bg-secondary px-3.5 py-2 text-[14px] leading-relaxed whitespace-pre-wrap">{m.content}</p>
                    </div>
                  ) : (
                    <div className="grid gap-3 text-[14px] leading-relaxed">
                      <AssistantMarkdown text={m.content} />
                      {m.actions.length > 0 && (
                        <div className="grid gap-2">
                          {m.actions.map((a) => (
                            <ActionCard key={a.id} messageId={m.id} action={a} onChange={(next) => updateAction(m.id, next)} />
                          ))}
                        </div>
                      )}
                      {m.engine === "demo" && <p className="text-[11px] font-medium text-muted-foreground">Réponse du mode démonstration</p>}
                    </div>
                  )}
                </li>
              ))}
              {sending && (
                <li className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
                  <CopilotOrb size={18} state="live" />
                  Réflexion en cours…
                </li>
              )}
            </ol>
          )}
        </div>
      </div>

      <div className={cn("shrink-0 p-3", expanded && "mx-auto w-full max-w-2xl")}>
        <form
          className="rounded-2xl border bg-card p-2.5 shadow-xs transition-shadow focus-within:ring-2 focus-within:ring-ring/30"
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
        >
          <label htmlFor="assistant-input" className="sr-only">
            Ta question pour l’assistant
          </label>
          <textarea
            id="assistant-input"
            ref={inputRef}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send(draft);
              }
            }}
            rows={2}
            maxLength={4000}
            placeholder="Pose ta question ou décris ce que tu veux faire"
            className="block max-h-40 w-full resize-none bg-transparent px-1.5 py-1 text-[14px] leading-relaxed outline-none placeholder:text-muted-foreground"
          />
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 pl-1 text-[11px] font-medium text-muted-foreground">
              <CopilotOrb size={14} state={sending ? "live" : "idle"} />
              {mode === "demo" ? "Mode démonstration" : "Assistant SwayCall"}
            </span>
            <Button type="submit" size="icon-sm" className="rounded-full" disabled={!draft.trim() || sending} aria-label="Envoyer">
              {sending ? <Loader2 className="animate-spin" /> : <ArrowUp />}
            </Button>
          </div>
        </form>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">L’assistant peut se tromper. Il ne modifie rien sans ta confirmation.</p>
      </div>
    </aside>
  );
}

function EmptyState({ mode, pathname, onPick }: { mode: "openai" | "demo"; pathname: string; onPick: (prompt: string) => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
      <CopilotOrb size={52} />
      <h2 className="mt-5 text-[24px] leading-tight font-extrabold tracking-[-0.03em] text-balance">Par où veux-tu commencer ?</h2>
      <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-muted-foreground">
        Je connais tes offres, tes copilotes et ta base de connaissances. Je te guide et je prépare les brouillons pour toi.
      </p>
      <ul className="mt-6 grid w-full max-w-sm gap-1.5">
        {starters(pathname).map((s) => (
          <li key={s.label}>
            <button
              type="button"
              onClick={() => onPick(s.prompt)}
              className="flex w-full items-center gap-3 rounded-xl border bg-card px-3.5 py-2.5 text-left text-[13px] font-medium transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
            >
              <s.icon className="size-4 shrink-0 text-brand-600" />
              {s.label}
            </button>
          </li>
        ))}
      </ul>
      {mode === "demo" && (
        <p className="mt-6 max-w-xs rounded-lg bg-secondary px-3 py-2 text-[12px] leading-relaxed text-muted-foreground">
          <strong className="font-semibold text-foreground">Mode démonstration.</strong> Réponses préparées à partir de mots-clés et de tes données, sans IA.
        </p>
      )}
    </div>
  );
}

function IconButton({ label, children, className, ...props }: React.ComponentProps<"button"> & { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            "grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4",
            className,
          )}
          {...props}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function RecentsMenu({
  conversations,
  activeId,
  onOpen,
  onSelect,
  onDelete,
}: {
  conversations: AssistantConversationSummary[] | null;
  activeId: string | null;
  onOpen: () => Promise<void>;
  onSelect: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) void onOpen();
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-8 items-center gap-1.5 rounded-full border bg-card px-3 text-[13px] font-semibold shadow-xs transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          <History className="size-4" />
          Récents
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-1.5">
        {conversations === null ? (
          <div className="grid place-items-center py-6 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
          </div>
        ) : conversations.length === 0 ? (
          <p className="px-3 py-5 text-center text-[13px] text-muted-foreground">Aucune conversation pour l’instant.</p>
        ) : (
          <ul className="sc-scroll grid max-h-80 gap-0.5 overflow-x-hidden overflow-y-auto">
            {conversations.map((c) => (
              <li key={c.id} className="group flex min-w-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onSelect(c.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "min-w-0 flex-1 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-secondary",
                    c.id === activeId && "bg-secondary",
                  )}
                >
                  <span className="block truncate text-[13px] font-medium">{c.title}</span>
                  <span className="block text-[11px] text-muted-foreground">
                    {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Paris" }).format(new Date(c.updatedAt))}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Supprimer « ${c.title} »`}
                  onClick={() => void onDelete(c.id)}
                  className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-secondary hover:text-destructive focus-visible:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

const ACTION_TITLES: Record<AssistantAction["type"], string> = {
  create_preparation: "Nouvelle préparation",
  create_offer: "Brouillon d'offre",
  add_knowledge: "Ajout à ta base de connaissances",
  add_copilot_instruction: "Nouvelle instruction du copilote",
  open_page: "Page",
};
const DONE_LABELS: Record<AssistantAction["type"], string> = {
  create_preparation: "Préparation créée",
  create_offer: "Offre créée",
  add_knowledge: "Ajouté à ta base",
  add_copilot_instruction: "Instruction ajoutée",
  open_page: "",
};

/** Résumé lisible du contenu proposé, pour que l'utilisateur sache ce qu'il confirme. */
function preview(action: AssistantAction): { label: string; value: string }[] {
  const p = action.payload as Record<string, unknown>;
  const s = (k: string) => (typeof p[k] === "string" ? (p[k] as string).trim() : "");
  const rows: [string, string][] =
    action.type === "create_preparation"
      ? [["Titre", s("title")], ["Prospect", [s("prospect_name"), s("prospect_company")].filter(Boolean).join(" · ")], ["Objectif", s("objective")], ["Contexte", s("context")]]
      : action.type === "create_offer"
        ? [["Nom", s("name")], ["Prix", s("price_label")], ["Description", s("description")], ["Bénéfices", s("benefits")]]
        : action.type === "add_knowledge"
          ? [["Titre", s("title")], ["Contenu", s("content")]]
          : action.type === "add_copilot_instruction"
            ? [["Instruction", s("instruction")]]
            : [];
  return rows.filter(([, v]) => v).map(([label, value]) => ({ label, value: value.length > 180 ? `${value.slice(0, 180)}…` : value }));
}

function hrefFor(action: AssistantAction) {
  if (action.type === "open_page") return String((action.payload as { href?: string }).href ?? "/accueil");
  if (!action.resultId) return null;
  if (action.type === "create_preparation") return `/preparation/${action.resultId}`;
  if (action.type === "create_offer") return `/offres/${action.resultId}`;
  if (action.type === "add_copilot_instruction") return `/copilote/${action.resultId}`;
  return "/connaissances";
}

function ActionCard({ messageId, action, onChange }: { messageId: string; action: AssistantAction; onChange: (a: AssistantAction) => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  if (action.type === "open_page") {
    return (
      <Link
        href={hrefFor(action)!}
        className="inline-flex w-fit items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-[13px] font-semibold shadow-xs transition-colors hover:bg-secondary"
      >
        {action.label}
        <ArrowUpRight className="size-3.5" />
      </Link>
    );
  }

  const run = (decision: "confirm" | "dismiss") =>
    start(async () => {
      const res = await runAssistantAction(messageId, action.id, decision);
      if (!res.ok || !res.data) return void toast.error(res.ok ? "Une erreur est survenue." : res.error);
      onChange(res.data.action);
      if (decision === "confirm") {
        toast.success(DONE_LABELS[action.type]);
        router.refresh();
      }
    });

  const rows = preview(action);
  const href = hrefFor(action);
  return (
    <div className={cn("rounded-xl border bg-card p-3 shadow-xs", action.status === "dismissed" && "opacity-60")}>
      <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{ACTION_TITLES[action.type]}</p>
      {rows.length > 0 && (
        <dl className="mt-2 grid gap-1 text-[13px]">
          {rows.map((r) => (
            <div key={r.label} className="grid grid-cols-[84px_1fr] gap-2">
              <dt className="text-muted-foreground">{r.label}</dt>
              <dd className="min-w-0 break-words">{r.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {action.status === "proposed" ? (
          <>
            <Button size="sm" onClick={() => run("confirm")} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              {action.label}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => run("dismiss")} disabled={pending}>
              Ignorer
            </Button>
          </>
        ) : action.status === "done" ? (
          <>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-700">
              <Check className="size-4" />
              {DONE_LABELS[action.type]}
            </span>
            {href && (
              <Link href={href} className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline">
                Ouvrir <ArrowUpRight className="size-3.5" />
              </Link>
            )}
          </>
        ) : (
          <span className="text-[13px] text-muted-foreground">Proposition ignorée</span>
        )}
      </div>
    </div>
  );
}
