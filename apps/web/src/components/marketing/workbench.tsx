"use client";
import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, ChevronDown, Copy, LoaderCircle } from "lucide-react";
import type { MarketingPath } from "@swaycall/shared/marketing";
import { stories } from "./stories";
import { tools, type Result } from "./tools";
import { Portrait, ToolPreview } from "./tool-preview";
import styles from "./tools.module.css";

function Output({ result }: { result: Result }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(result.text);
      setStatus("Copié !");
    } catch {
      setStatus("Sélectionne le texte pour le copier manuellement.");
    }
  }
  const [headline, ...values] = result.bars ? result.text.split("\n") : [result.text];
  return (
    <div className={"sc-fade-up " + styles.output}>
      {result.note && <p className="mb-3 text-[13px] font-semibold text-brand-800">{result.note}</p>}
      <div className={"mk-output " + styles.sheet}>
        {result.bars ? (
          <>
            <h2>{headline}</h2>
            <div className={styles.amounts}>
              {values.map((row) => {
                const [label, value] = row.split(" · ");
                return (
                  <div key={row}>
                    <span>{label}</span>
                    {value && <b>{value}</b>}
                  </div>
                );
              })}
            </div>
            {result.bars.map(([label, value]) => (
              <div key={label} className={"mk-meter " + styles.meter}>
                <span>
                  {label} <b>{value.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} %</b>
                </span>
                <div>
                  <span style={{ width: value + "%" }} />
                </div>
              </div>
            ))}
          </>
        ) : result.ai ? (
          <div className="grid gap-4">
            {result.text.split(/\n\s*\n/).map((block, i) => {
              const [first, ...rest] = block.split("\n");
              // Une première ligne courte, sans réplique, sert de titre au bloc.
              const titled = rest.length > 0 && first.length <= 70 && !first.includes("«");
              return (
                <p key={i} className="!m-0">
                  {titled ? (
                    <>
                      <strong className="font-bold text-foreground">{first}</strong>
                      {"\n" + rest.join("\n")}
                    </>
                  ) : (
                    block
                  )}
                </p>
              );
            })}
          </div>
        ) : (
          <p>{result.text}</p>
        )}
      </div>
      <button type="button" className="mk-text" onClick={copy}>
        <Copy size={16} /> Copier le résultat
      </button>
      <span className="ml-3 text-sm text-brand-800" role="status">
        {status}
      </span>
    </div>
  );
}

export function Workbench({ path }: { path: MarketingPath }) {
  const tool = tools[path]!;
  const output = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  function show(next: Result) {
    setResult(next);
    setError("");
    if (window.matchMedia("(max-width:767px)").matches) output.current?.scrollIntoView({ block: "start" });
  }
  /** Génère le résultat avec l'IA ; si elle refuse ou échoue, affiche le modèle classique de l'outil. */
  async function generate(values: string[]) {
    setLoading(true);
    try {
      const res = await fetch("/api/outils", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, values }),
      });
      const data = (await res.json().catch(() => ({}))) as { text?: string };
      if (res.ok && data.text) return show({ text: data.text, ai: true, note: "Généré par l’IA de SwayCall. Relis et adapte avant de l’utiliser." });
      show({
        ...tool.run(values),
        note:
          res.status === 429
            ? "Tu as atteint la limite d’essais avec l’IA pour aujourd’hui. Voici la version modèle de l’outil."
            : "L’IA est indisponible pour le moment. Voici la version modèle de l’outil.",
      });
    } catch {
      show({ ...tool.run(values), note: "L’IA est indisponible pour le moment. Voici la version modèle de l’outil." });
    } finally {
      setLoading(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Champs sans attribut name pour exclure leur contenu de toute soumission HTML avant hydratation.
    const fields = event.currentTarget.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
      "input,textarea,select",
    );
    try {
      const values = tool.fields.map((field, i) => {
        const text = fields[i].value.trim();
        if (!text && !field.optional) throw Error("Complète le champ « " + field.label + " ».");
        if (!text || !field.number) return text;
        const number = text.replace(",", ".");
        const whole = field.label.startsWith("Rendez-vous") || field.label === "Ventes signées";
        if (!(whole ? /^\d+$/ : /^\d+(\.\d{1,2})?$/).test(number) || +number > (field.max ?? 100000000))
          throw Error(
            field.label + " — indique un nombre " + (whole ? "entier " : "") + "entre 0 et " + (field.max ?? "100 000 000") + ".",
          );
        return number;
      });
      if (tool.ai) {
        setResult(undefined);
        setError("");
        void generate(values);
        return;
      }
      show(tool.run(values));
    } catch (err) {
      setError((err as Error).message);
      setResult(undefined);
    }
  }
  return (
    <div className={"mk-workbench " + styles.workbench} data-zone="Outil gratuit">
      <form
        autoComplete="off"
        onSubmit={submit}
        onChange={() => {
          if (loading) return;
          setResult(undefined);
          setError("");
        }}
      >
        {tool.fields.map((field) => (
          <label key={field.label}>
            {field.label}
            {field.choices ? (
              <span className={styles.select}>
                <select>
                  {field.choices.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </span>
            ) : field.multiline ? (
              <textarea required maxLength={20000} rows={8} placeholder={field.example} spellCheck={false} />
            ) : (
              <input inputMode={field.number ? "decimal" : "text"} required={!field.optional} maxLength={240} placeholder={field.example} />
            )}
          </label>
        ))}
        {error && (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        )}
        <button type="submit" className="mk-button" disabled={loading} aria-busy={loading}>
          {loading ? (
            <>
              Génération en cours <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
            </>
          ) : (
            <>
              {tool.fields[0].number ? "Calculer" : tool.ai ? "Générer avec l’IA" : "Afficher le résultat"} <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>
      <div ref={output} aria-live="polite" className={"mk-result " + styles.result}>
        {result ? (
          <Output result={result} />
        ) : loading ? (
          <div className={styles.sheet} role="status">
            <h2>L’IA prépare ton résultat…</h2>
            <p>Quelques secondes, le temps de tenir compte de ce que tu as renseigné.</p>
          </div>
        ) : (
          <>
            <h2>Mode d’emploi</h2>
            <p>{tool.help}</p>
            <figure className={styles.example}>
              <ToolPreview path={path} />
            </figure>
          </>
        )}
      </div>
    </div>
  );
}

const alternatives = [
  [
    "Je peux descendre de 800 € si vous signez aujourd’hui.",
    "Tu accordes une remise avant de savoir si les deux devis couvrent le même travail.",
  ],
  [
    "Je vous envoie notre grille tarifaire et on voit après.",
    "Le budget média dépend de l’objectif. Essaie d’obtenir une cible avant de chiffrer.",
  ],
  [
    "Notre diagnostic est plus complet.",
    "Donne un exemple du travail supplémentaire. Ici, une séance sur un vrai dossier peut faire la différence.",
  ],
  ["On peut attendre que vous soyez moins chargée.", "Elle parle d’une journée entière. Vérifie le temps qu’elle peut réellement dégager."],
  [
    "Pouvez-vous me confirmer votre inscription maintenant ?",
    "La seconde personne n’a pas encore donné son accord. Cherche les critères de décision communs.",
  ],
  ["On se rappelle en janvier ?", "Tu proposes une date sans vérifier si le risque de migration est levé."],
];
export function Training() {
  const [index, choose] = useState(0);
  const [answer, setAnswer] = useState<string>();
  const story = stories[index];
  const [other, reason] = alternatives[index];
  const options = index % 2 ? [story.reply, other] : [other, story.reply];
  return (
    <div className={"mk-workbench " + styles.workbench} data-zone="Entraînement">
      <div>
        <label>
          Scénario
          <span className={styles.select}>
            <span aria-hidden="true" className={styles.selected}>
              {story.title}
            </span>
            <select
              value={index}
              onChange={(e) => {
                choose(+e.target.value);
                setAnswer(undefined);
              }}
            >
              {stories.map((s, i) => (
                <option key={s.path} value={i}>
                  {s.title}
                </option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </span>
        </label>
        <p>{story.context}</p>
        <div key={story.path} className={"sc-fade-up " + styles.dialogue}>
          <Portrait face={story.portrait} />
          <div>
            <b>{story.person}</b>
            <blockquote>« {story.objection} »</blockquote>
          </div>
        </div>
        <h2>Quelle réponse choisis-tu ?</h2>
        {options.map((option, i) => (
          <button className={"mk-choice " + styles.choice} aria-pressed={option === answer} key={option} onClick={() => setAnswer(option)}>
            <span aria-hidden="true">{option === answer ? <Check size={16} /> : i ? "B" : "A"}</span>
            {option}
          </button>
        ))}
      </div>
      <div className={"mk-result " + styles.result} aria-live="polite">
        {answer ? (
          <>
            <h2>{answer === other ? "Un point à retravailler" : "La discussion avance"}</h2>
            <p>{answer === other ? reason : story.why}</p>
            {answer === other ? (
              <button className="mk-text" onClick={() => setAnswer(undefined)}>
                Réessayer
              </button>
            ) : (
              <>
                <Output result={{ text: "Prospect — " + story.outcome + "\n\n" + story.tip }} />
                <button
                  className="mk-button"
                  onClick={() => {
                    choose((index + 1) % stories.length);
                    setAnswer(undefined);
                  }}
                >
                  Scénario suivant <ArrowRight size={16} />
                </button>
              </>
            )}
          </>
        ) : (
          <div className={styles.sheet}>
            <div className="mb-2 text-sm font-bold text-brand-700">
              Scénario {index + 1} sur {stories.length}
            </div>
            <div className={styles.progress} aria-hidden="true">
              {stories.map((item, i) => (
                <span key={item.path} className={i === index ? "bg-brand-500" : "bg-muted"} />
              ))}
            </div>
            <h2>À toi de jouer</h2>
            <p className="font-bold">{story.goal}</p>
            <p>Choisis une réplique pour découvrir son effet sur la suite de l’échange.</p>
          </div>
        )}
      </div>
    </div>
  );
}
