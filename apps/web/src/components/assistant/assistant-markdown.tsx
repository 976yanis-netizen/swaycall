import Link from "next/link";
import { Fragment } from "react";
import { ASSISTANT_PAGE_PATTERN } from "@swaycall/shared";

/**
 * Rendu minimal et sûr des réponses : paragraphes, listes, gras, liens internes.
 * Aucun HTML n'est interprété ; les liens externes restent du texte.
 */
export function AssistantMarkdown({ text }: { text: string }) {
  const blocks: { kind: "p" | "ul" | "ol"; lines: string[] }[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      blocks.push({ kind: "p", lines: [] });
      continue;
    }
    const ul = /^\s*[-*•]\s+(.*)$/.exec(line);
    const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    const kind = ul ? "ul" : ol ? "ol" : "p";
    const content = ul?.[1] ?? ol?.[1] ?? line;
    const last = blocks.at(-1);
    if (last && last.kind === kind && (kind !== "p" || last.lines.length > 0)) last.lines.push(content);
    else blocks.push({ kind, lines: [content] });
  }
  return (
    <div className="grid gap-2.5">
      {blocks
        .filter((b) => b.lines.length > 0)
        .map((b, i) =>
          b.kind === "p" ? (
            <p key={i}>
              {b.lines.map((l, j) => (
                <Fragment key={j}>
                  {j > 0 && <br />}
                  <Inline text={l} />
                </Fragment>
              ))}
            </p>
          ) : b.kind === "ul" ? (
            <ul key={i} className="grid list-disc gap-1 pl-5 marker:text-muted-foreground">
              {b.lines.map((l, j) => (
                <li key={j}>
                  <Inline text={l} />
                </li>
              ))}
            </ul>
          ) : (
            <ol key={i} className="grid list-decimal gap-1 pl-5 marker:text-muted-foreground">
              {b.lines.map((l, j) => (
                <li key={j}>
                  <Inline text={l} />
                </li>
              ))}
            </ol>
          ),
        )}
    </div>
  );
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const bold = /^\*\*([^*]+)\*\*$/.exec(part);
        if (bold) return <strong key={i} className="font-semibold">{bold[1]}</strong>;
        const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
        if (link) {
          const href = link[2]!;
          return ASSISTANT_PAGE_PATTERN.test(href) ? (
            <Link key={i} href={href} className="font-medium text-primary underline-offset-2 hover:underline">
              {link[1]}
            </Link>
          ) : (
            <Fragment key={i}>{link[1]}</Fragment>
          );
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
