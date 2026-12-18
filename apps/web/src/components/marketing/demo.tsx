"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, RotateCcw, AudioLines, ChevronDown, Check, Bookmark } from "lucide-react";
import { Prompt, Reply, Speaker } from "./conversation";
import { SuggestionCard } from "../landing/call-scene";
import "./demo.css";
import { WebcamScene } from "../landing/call-scene";
import { PORTRAITS } from "../landing/scene-bits";
import type { Story } from "./stories";
import { objectionsFor, storiesFor } from "./stories-en";
import { useLocale } from "../landing/locale-context";

const copy = {
  fr: {
    steps: ["Contexte", "Échange", "Objection", "Réponse", "Bilan"],
    title: "Démonstration interactive",
    pick: "Choisir le rendez-vous",
    say: "À dire",
    before: "Avant le rendez-vous",
    goal: "Ton objectif",
    you: "Toi",
    why: "Pourquoi cette réponse ?",
    summary: "Compte rendu d’exemple",
    next: "Pour la suite",
    buttons: ["Lancer la démo", "Lire l’objection", "Afficher la suggestion", "Terminer la démo", "Rejouer"],
  },
  en: {
    steps: ["Context", "Exchange", "Objection", "Answer", "Recap"],
    title: "Interactive demo",
    pick: "Choose the meeting",
    say: "Say",
    before: "Before the meeting",
    goal: "Your goal",
    you: "You",
    why: "Why this answer?",
    summary: "Sample recap",
    next: "Next step",
    buttons: ["Start the demo", "Read the objection", "Show the suggestion", "End the demo", "Replay"],
  },
};
export function Demo({ story, initial = 0, startAt=0 }: { story?: Story; initial?: number; startAt?: number }) {
  const locale = useLocale();
  const c = copy[locale];
  const steps = c.steps;
  const stories = storiesFor(locale);
  const [step, setStep] = useState(initial);
  const [selected, select] = useState(story ?? stories[startAt]);
  const final = step === 4;
  const stage = useRef<HTMLDivElement>(null);
  function advance(to: number) {
    setStep(to);
    if (to === 3 && window.matchMedia("(max-width:767px)").matches) stage.current?.scrollIntoView({ block: "start" });
  }
  return (
    <section className="mk-demo" data-zone="Démo">
      <h2 className="sr-only">{c.title}</h2>
      <div className="mk-demo-top">
        {story ? (
          <strong>{story.person}</strong>
        ) : (
          <div className="mk-picker"><select
            aria-label={c.pick}
            value={selected.path}
            onChange={(e) => {
              select(stories.find((s) => s.path === e.target.value)!);
              setStep(0);
            }}
          >
            {stories.map((s) => (
              <option key={s.path} value={s.path}>
                {s.title}
              </option>
            ))}
          </select><ChevronDown size={16} aria-hidden /></div>
        )}
      </div>
      <div ref={stage} className="mk-stage">
        <WebcamScene
          portrait={PORTRAITS[selected.portrait] + ".webp"}
          selfView={false}
          showControls={false}
          portraitClassName="top-[24%]"
          className={"mk-camera"+(step===3?" mk-has-cue":"")}
        >
          <div className="mk-camera-label">
            <AudioLines size={17} />
            {selected.person}
          </div>
          {step === 3 && (
            <div className="mk-cue"><SuggestionCard label="Objection" topic={c.say} details={false}><Reply story={selected} /></SuggestionCard></div>
          )}
        </WebcamScene>
        <div className="mk-transcript" aria-live="polite">
          <div className="mk-progress"><div className="mk-steps">
            {steps.map((label, i) => (
              <button key={label} aria-current={step === i ? "step" : undefined} aria-label={label} onClick={() => advance(i)}>
                {step>i ? <Check size={16}/> : i + 1}
              </button>
            ))}
          </div><span>{steps[step]}</span></div>
          <div key={step} className="sc-fade-up">
            {step === 0 && (
              <>
                <h3>{c.before}</h3>
                <p>{selected.context}</p>
                <b>{c.goal}</b>
                <p>{selected.goal}</p>
              </>
            )}
            {(step === 1 || step === 2) && (
              <>
                <b>{selected.person.split(" · ")[0]}</b>
                <p>{selected.opening}</p>
                <b>{c.you}</b>
                <p>{selected.question}</p>
                {step === 2 && <blockquote>{selected.objection}</blockquote>}
              </>
            )}
            {step === 3 && (
              <>
                <b>{selected.person.split(" · ")[0]}</b>
                <p>{selected.objection}</p>
                <h3>{c.why}</h3>
                <p>{selected.why}</p>
              </>
            )}
            {final && (
              <>
                <b>{selected.person.split(" · ")[0]}</b>
                <p>{selected.outcome}</p>
                <h3>{c.summary}</h3>
                <p>{selected.summary}</p>
                <b>{c.next}</b>
                <p>{selected.tip}</p>
              </>
            )}
          </div>
          <button className="mk-button" onClick={() => advance((step + 1) % 5)}>
            {c.buttons[step]}
            {final ? <RotateCcw size={16} /> : <ArrowRight size={16} />}
          </button>
        </div>
      </div>
    </section>
  );
}
const situations = {
  fr: ["C’est trop cher.", "J’ai reçu un devis moins cher.", "Ce n’est pas le bon moment.", "Je dois en parler à mon associé.", "Je vais y réfléchir."],
  en: ["It’s too expensive.", "I got a cheaper quote.", "It’s not the right time.", "I need to talk to my partner.", "I’ll think about it."],
};
export function Objections() {
  const locale = useLocale();
  const en = locale === "en";
  const objections = objectionsFor(locale);
  const [active, setActive] = useState(0);
  return (
    <div className="mk-editorial mk-interactive">
      <div className="mk-situations">
        {situations[locale].map((text, i) => (
          <button type="button" aria-pressed={i === active} onClick={() => setActive(i)} key={text}>
            <span aria-hidden>0{i+1}</span>{text}<ChevronRight size={18} />
          </button>
        ))}
      </div>
      {/* Grid layers reserve the natural height of the longest example at every width. */}
      <div className="mk-dialogues" aria-live="polite" aria-atomic="true">
        {objections.map((story,i)=>(
          <section key={story.path} inert={i!==active} aria-hidden={i!==active} className="mk-dialogue">
            <Speaker story={story}/>
            <div className="mk-lines">
             <div><Bookmark size={15}/><span>{en ? `“${story.opening}”` : `« ${story.opening} »`}</span></div>
             <blockquote>{en ? `“${story.objection}”` : `« ${story.objection} »`}</blockquote>
            </div>
            <Prompt story={story} en={en}/>
            <p>{story.why}</p>
            {!en && <Link className="mk-text" href={story.path}>Voir tout l’échange <ArrowRight size={17} /></Link>}
          </section>
        ))}
      </div>
    </div>
  );
}
