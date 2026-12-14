"use client";

import { useState, useTransition } from "react";
import { CircleHelp, Lightbulb, MessageSquareReply, ShieldAlert, Target, ThumbsDown, ThumbsUp, TrendingUp, type LucideIcon } from "lucide-react";
import { AUDIO_SOURCE_LABELS, SUGGESTION_KINDS, emphasisParts, type SuggestionKind } from "@swaycall/shared";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatOffset } from "@/lib/format";
import { cn } from "@/lib/utils";
import { setSuggestionFeedback } from "@/lib/actions/calls";

const KIND_ICONS: Record<SuggestionKind, LucideIcon> = {
  reply: MessageSquareReply,
  objection: ShieldAlert,
  question: CircleHelp,
  key_info: Lightbulb,
  buying_signal: TrendingUp,
  opportunity: Target,
};
const KIND_VAR: Record<SuggestionKind, string> = {
  reply: "--sg-reply",
  objection: "--sg-objection",
  question: "--sg-question",
  key_info: "--sg-key-info",
  buying_signal: "--sg-buying-signal",
  opportunity: "--sg-opportunity",
};

type Segment = { id: string; source: "user" | "prospect"; text: string; offset_ms: number };
type Suggestion = { id: string; kind: SuggestionKind; title: string; body: string; trigger_text: string | null; offset_ms: number; engine: string; feedback: string | null };

export function CallTabs({ segments, suggestions, live }: { segments: Segment[]; suggestions: Suggestion[]; live: boolean }) {
  return (
    <Tabs defaultValue="transcript">
      <TabsList>
        <TabsTrigger value="transcript">Transcription ({segments.length})</TabsTrigger>
        <TabsTrigger value="suggestions">Suggestions ({suggestions.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="transcript" className="mt-4">
        {segments.length === 0 ? (
          <div className="rounded-2xl border border-dashed bg-card/60 px-6 py-12 text-center text-sm text-muted-foreground">
            {live ? "L'appel est en cours : la transcription apparaîtra ici au fil de l'eau." : "Aucune transcription n'a été enregistrée pour cet appel."}
          </div>
        ) : (
          <ol className="grid gap-1 rounded-2xl border bg-card p-3 shadow-xs">
            {segments.map((s, i) => {
              const sameAsPrev = segments[i - 1]?.source === s.source;
              return (
                <li key={s.id} className={cn("grid grid-cols-[52px_92px_minmax(0,1fr)] gap-3 rounded-lg px-3 py-2 text-[14px] leading-relaxed hover:bg-secondary/40", !sameAsPrev && i > 0 && "mt-2")}>
                  <span className="pt-0.5 text-[12px] font-medium text-muted-foreground tabular-nums">{formatOffset(s.offset_ms)}</span>
                  <span className={cn("pt-0.5 text-[12.5px] font-bold", s.source === "user" ? "text-brand-700" : "text-foreground", sameAsPrev && "invisible")}>
                    {AUDIO_SOURCE_LABELS[s.source]}
                  </span>
                  <p>{s.text}</p>
                </li>
              );
            })}
          </ol>
        )}
      </TabsContent>
      <TabsContent value="suggestions" className="mt-4">
        {suggestions.length === 0 ? (
          <div className="rounded-2xl border border-dashed bg-card/60 px-6 py-12 text-center text-sm text-muted-foreground">Aucune suggestion n&apos;a été affichée pendant cet appel.</div>
        ) : (
          <ul className="grid gap-3">
            {suggestions.map((s) => (
              <SuggestionItem key={s.id} s={s} />
            ))}
          </ul>
        )}
      </TabsContent>
    </Tabs>
  );
}

function SuggestionItem({ s }: { s: Suggestion }) {
  const [feedback, setFeedback] = useState(s.feedback);
  const [, start] = useTransition();
  const Icon = KIND_ICONS[s.kind];
  const color = `var(${KIND_VAR[s.kind]})`;
  const vote = (v: "useful" | "not_useful") => {
    const next = feedback === v ? null : v;
    setFeedback(next);
    start(async () => {
      const r = await setSuggestionFeedback(s.id, next);
      if (!r.ok) setFeedback(feedback);
    });
  };
  return (
    <li className="rounded-2xl border bg-card p-4 shadow-xs" style={{ borderLeft: `3px solid ${color}` }}>
      <div className="flex items-center gap-2 text-[11.5px] font-bold tracking-wide uppercase" style={{ color }}>
        <Icon className="size-3.5" /> {SUGGESTION_KINDS[s.kind].label}
        <span className="ml-auto font-medium tracking-normal text-muted-foreground normal-case tabular-nums">
          {formatOffset(s.offset_ms)} · {s.engine === "demo" ? "simulée" : "IA expérimentale"}
        </span>
      </div>
      <p className="mt-1.5 text-[14.5px] font-bold">{s.title}</p>
      <p className="mt-0.5 text-[14px] leading-relaxed text-foreground/85">
        {emphasisParts(s.body).map((part, i) => (part.bold ? <strong key={i} className="font-bold text-foreground">{part.text}</strong> : part.text))}
      </p>
      {s.trigger_text && <p className="mt-2 border-l-2 pl-3 text-[13px] text-muted-foreground italic">« {s.trigger_text} »</p>}
      <div className="mt-3 flex items-center gap-1">
        <span className="mr-1 text-[12px] text-muted-foreground">Utile ?</span>
        <button type="button" aria-pressed={feedback === "useful"} aria-label="Suggestion utile" onClick={() => vote("useful")} className={cn("grid size-7 place-items-center rounded-md hover:bg-secondary", feedback === "useful" ? "text-success" : "text-muted-foreground")}>
          <ThumbsUp className="size-3.5" />
        </button>
        <button type="button" aria-pressed={feedback === "not_useful"} aria-label="Suggestion pas utile" onClick={() => vote("not_useful")} className={cn("grid size-7 place-items-center rounded-md hover:bg-secondary", feedback === "not_useful" ? "text-destructive" : "text-muted-foreground")}>
          <ThumbsDown className="size-3.5" />
        </button>
      </div>
    </li>
  );
}
