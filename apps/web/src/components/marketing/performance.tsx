import Image from "next/image";
import { CalendarDays, Clock3 } from "lucide-react";
import { PerformancesIcon } from "@/components/brand/app-icons";
import { PORTRAITS } from "../landing/scene-bits";
import s from "./performance.module.css";

const decisions = [
  { label: "Gagnées", count: 3, color: "var(--brand-600)" },
  { label: "Perdues", count: 5, color: "#b9ccc5" },
];
const decided = decisions.reduce((sum, item) => sum + item.count, 0);
const closing = (decisions[0].count / decided).toLocaleString("fr-FR", { style: "percent", maximumFractionDigits: 1 });
const pending = [
  { portrait: "provider", company: "Atelier Nord" },
  { portrait: "founder", company: "Studio Silex" },
] as const;

export function Results() {
  return (
    <figure className={s.results}>
      <div className={s.board}>
        <div className={s.report}>
          <div className={s.heading}>
            <strong className="flex items-center gap-2">
              <PerformancesIcon className="text-brand-700" />
              Performances
            </strong>
            <span className={s.note + " flex items-center gap-1.5"}>
              <CalendarDays size={15} />
              90 derniers jours
            </span>
          </div>
          <div className={s.metrics}>
            <div className={s.ring}>
              <svg aria-hidden="true" viewBox="0 0 120 120" fill="none" strokeWidth="9">
                {decisions
                  .flatMap(({ count, color }) => Array<string>(count).fill(color))
                  .map((color, i) => (
                    <circle
                      key={i}
                      cx="60"
                      cy="60"
                      r="54"
                      stroke={color}
                      pathLength={decided}
                      strokeDasharray={`0.94 ${decided - 0.94}`}
                      transform={`rotate(${((i + 0.03) * 360) / decided - 90} 60 60)`}
                    />
                  ))}
              </svg>
              <strong>{closing}</strong>
              Taux de closing
            </div>
            <dl className={s.counts}>
              {decisions.map(({ label, count, color }) => (
                <div key={label}>
                  <dt>
                    <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: color }} />
                    {label}
                  </dt>
                  <dd>{count}</dd>
                </div>
              ))}
              <div>
                <dt>Décisions prises</dt>
                <dd>{decided}</dd>
              </div>
            </dl>
          </div>
        </div>
        <div className={s.pending}>
          <b className="mb-1 flex items-center gap-2">
            <Clock3 size={16} color="#966119" />
            {pending.length} devis en attente
          </b>
          <ul className={s.files}>
            {pending.map(({ portrait, company }) => (
              <li className="flex items-center gap-2 font-semibold" key={company}>
                <Image
                  src={PORTRAITS[portrait] + "-avatar.webp"}
                  width={32}
                  height={32}
                  alt=""
                  className="size-8 rounded-full bg-secondary object-cover"
                />
                {company}
              </li>
            ))}
          </ul>
          <div className={s.note}>Ces devis restent hors du calcul.</div>
        </div>
      </div>
    </figure>
  );
}
