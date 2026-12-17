"use client";

import { useState } from "react";

const short = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const long = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const at = (day: string) => new Date(`${day}T00:00:00Z`);
const people = (n: number) => `${n} visiteur${n > 1 ? "s" : ""}`;

/** Échelle ronde et entière au-dessus du maximum. */
function ceiling(max: number) {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 5, 10].map((k) => k * p).find((v) => v >= max) ?? max;
}

/** Visiteurs par jour : une seule série, donc pas de légende. Le détail est au survol, au clavier et dans le tableau. */
export function DailyChart({ data }: { data: { day: string; visitors: number }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = ceiling(Math.max(...data.map((d) => d.visitors)));
  const step = Math.ceil(data.length / 7);
  const current = active === null ? null : data[active];

  return (
    <div>
      <div className="flex gap-3">
        <div aria-hidden="true" className="flex h-44 w-7 shrink-0 flex-col justify-between text-right text-[11.5px] leading-none text-muted-foreground tabular-nums">
          <span>{top}</span>
          <span>{top / 2}</span>
          <span>0</span>
        </div>
        <div className="relative h-44 min-w-0 flex-1" onMouseLeave={() => setActive(null)}>
          <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">
            <span className="border-t border-border/60" />
            <span className="border-t border-border/60" />
            <span className="border-t border-border" />
          </div>
          <div className="absolute inset-0 flex items-end">
            {data.map((d, i) => (
              <button
                key={d.day}
                type="button"
                aria-label={`${long.format(at(d.day))} : ${people(d.visitors)}`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="group flex h-full min-w-0 flex-1 items-end justify-center px-px focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <span
                  className="w-full max-w-6 rounded-t-[4px] bg-brand-600 transition-colors group-hover:bg-brand-800 group-focus-visible:bg-brand-800"
                  style={{ height: `${(d.visitors / top) * 100}%` }}
                />
              </button>
            ))}
          </div>
          {current && active !== null && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 z-10 -translate-y-full rounded-lg border bg-card px-3 py-2 text-[12.5px] whitespace-nowrap shadow-md"
              style={{
                left: `${((active + 0.5) / data.length) * 100}%`,
                transform: `translate(${active < data.length / 4 ? "0" : active > (data.length * 3) / 4 ? "-100%" : "-50%"}, -100%)`,
              }}
            >
              <p className="font-bold">{people(current.visitors)}</p>
              <p className="text-muted-foreground">{long.format(at(current.day))}</p>
            </div>
          )}
        </div>
      </div>
      <div aria-hidden="true" className="mt-2 ml-10 flex text-[11.5px] text-muted-foreground">
        {data.map((d, i) => (
          <span key={d.day} className="relative h-4 min-w-0 flex-1">
            {/* Repères comptés depuis aujourd'hui, pour que la dernière barre soit toujours datée. */}
            {(data.length - 1 - i) % step === 0 && i > 0 && (
              <span className={`absolute whitespace-nowrap ${i === data.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2"}`}>{short.format(at(d.day))}</span>
            )}
          </span>
        ))}
      </div>
      <details className="mt-4 text-[13px]">
        <summary className="cursor-pointer font-semibold text-muted-foreground hover:text-foreground">Voir les chiffres par jour</summary>
        <div className="mt-2 max-h-60 overflow-y-auto">
          <table className="w-full">
            <thead className="sr-only">
              <tr>
                <th>Jour</th>
                <th>Visiteurs</th>
              </tr>
            </thead>
            <tbody>
              {[...data].reverse().map((d) => (
                <tr key={d.day} className="border-t">
                  <td className="py-1.5">{long.format(at(d.day))}</td>
                  <td className="py-1.5 text-right tabular-nums">{d.visitors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
