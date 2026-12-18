import Image from "next/image";
import type { MarketingPath } from "@swaycall/shared/marketing";
import { Check, FileText, Mic, MonitorSpeaker, NotebookPen, Paperclip, Puzzle, ScrollText, ShieldCheck } from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { ConnaissancesIcon, DocumentIcon } from "@/components/brand/app-icons";
import { publicEnv } from "@/lib/env";
import { cn } from "@/lib/utils";
import { PrompterBar, SuggestionCard } from "../landing/call-scene";
import { demoCall } from "../landing/demo-call";
import { tr } from "../landing/i18n";
import { PORTRAITS } from "../landing/scene-bits";
import { PlatformShowcase } from "../landing/platform-showcase";
import { More, Related, FAQ } from "./blocks";
import { Results } from "./performance";
import { stories, type Story } from "./stories";
import { Reply } from "./conversation";
import { Demo, Objections } from "./demo";
import type { Feature } from "./product";
import s from "./product-view.module.css";

const price = stories[0],
  review = stories[5];

/** `en` : textes en anglais pour l’accueil /en (les pages du site restent en français). */
export function Meet({ en = false }: { en?: boolean }) {
  const guest = stories[2];
  return (
    <figure className={cn(s.stage, s.meet)}>
      <div className={s.scene}>
        <div className={s.sheet}>
          <div className={s.browser}>
            <Image src="/landing/logos/google-meet.png" width={32} height={32} alt="" />
            {en ? "Google Meet in Chrome" : "Google Meet dans Chrome"}
            <span className={cn(s.label, s.line)}>meet.google.com</span>
            <Puzzle className="ml-auto shrink-0 text-muted-foreground" size={16} />
            <LogoMark className="size-5" />
          </div>
          <div className={s.meeting}>
            <div className={s.caller} aria-hidden="true">
              <Image src={PORTRAITS[guest.portrait] + "-avatar.webp"} alt="" width={128} height={128} />
              {guest.person}
            </div>
            <div className={s.popup}>
              <div className={cn(s.line, "flex-wrap justify-between border-b pb-3")}>
                <Logo className="h-[18px]" />
                <span className={s.label}>{en ? "Private beta" : "Bêta privée"}</span>
              </div>
              <strong className={s.line}>
                <ShieldCheck size={18} className="text-brand-700" />
                {en ? "Before you start" : "Avant de démarrer"}
              </strong>
              <div className={cn(s.line, "items-start rounded-lg bg-background p-3")}>
                <Check size={16} className="mt-1 shrink-0 rounded-sm bg-brand-700 p-0.5 text-white" strokeWidth={3} />
                {en
                  ? "I have told all participants about the transcription and obtained their explicit consent."
                  : "J’ai informé tous les participants de la transcription et obtenu leur accord explicite."}
              </div>
            </div>
          </div>
        </div>
        <figcaption>
          <span>
            {en
              ? "Once participants agree, start listening in the meeting. You can pause it at any time."
              : "Après accord des participants, lance l’écoute dans la réunion. Tu peux la mettre en pause à tout moment."}
          </span>
          {!en && <More href="/extension-chrome">Découvrir l’extension Chrome</More>}
        </figcaption>
      </div>
    </figure>
  );
}

function Preparation() {
  const call = demoCall(tr("fr"));
  return (
    <figure className={cn(s.stage, s.preparation)}>
      <div className={s.scene}>
        <div className={s.prospect}>
          <Image src={PORTRAITS[price.portrait] + ".webp"} alt="" width={480} height={780} sizes="(max-width: 840px) 140px, 320px" />
          <div>
            <span className={s.label}>Découverte</span>
            <strong>{call.prospect}</strong>
            <span>{call.company}</span>
          </div>
        </div>
        <div className={s.sheet}>
          <h2 className={cn(s.heading, s.line, "mb-5")}>
            <DocumentIcon className="text-brand-700" />
            Préparation d’appel
          </h2>
          <dl>
            <div className={s.fact}>
              <dt className={s.label}>Offre concernée</dt>
              <dd>{call.offer}</dd>
            </div>
            <div className={s.fact}>
              <dt className={s.label}>Objectif</dt>
              <dd>{call.goal}</dd>
            </div>
            <div className={s.fact}>
              <dt className={s.label}>Objection à anticiper</dt>
              <dd>« {call.objection} »</dd>
            </div>
          </dl>
          <div className={s.highlight}>
            <b>Question préparée</b>
            <blockquote>« Qui s’occupera des mises à jour du site après la livraison ? »</blockquote>
          </div>
        </div>
      </div>
    </figure>
  );
}

function Library() {
  return (
    <figure className={cn(s.stage, s.library)}>
      <div className={s.scene}>
        <div className={s.sheet}>
          <h2 className={cn(s.heading, s.line, "mb-2")}>
            <ConnaissancesIcon className="text-brand-700" />
            Mes ressources
          </h2>
          <div className={s.label}>Refonte du site</div>
          <ul className={s.sources}>
            <li className={s.line}>
              <ScrollText size={17} />
              Trame de découverte
            </li>
            <li className={s.line}>
              <FileText size={17} />
              Déroulé des deux ateliers <span className="ml-auto text-xs">PDF</span>
            </li>
            <li className={s.line}>
              <NotebookPen size={17} />
              Cas client à présenter
            </li>
          </ul>
        </div>
        <div className={cn(s.sheet, s.document)}>
          <div className={cn(s.label, s.line, "mb-4 border-b pb-4")}>
            <Paperclip size={15} /> Extrait du document
          </div>
          <strong className={s.heading}>Déroulé des deux ateliers</strong>
          <ol className="mt-4 mb-5 grid gap-2">
            <li>
              <b className="mr-3 text-brand-700">01</b>Publier un projet en autonomie.
            </li>
            <li>
              <b className="mr-3 text-brand-700">02</b>Modifier les textes et les images.
            </li>
          </ol>
          <div className={s.highlight}>
            <b>À noter dans ta préparation</b>
            Vérifier qui mettra le site à jour après la livraison.
          </div>
        </div>
      </div>
    </figure>
  );
}

function Transcript({ story, includeReply = false }: { story: Story; includeReply?: boolean }) {
  const lines = [
    { time: "04:10", text: story.opening, speaker: "Onglet Meet", icon: MonitorSpeaker },
    { time: "04:16", text: story.question, speaker: "Micro", icon: Mic },
    { time: "04:24", text: story.objection, speaker: "Onglet Meet", icon: MonitorSpeaker },
  ];
  if (includeReply) lines.push({ time: "04:28", text: story.reply, speaker: "Micro", icon: Mic });
  return (
    <div className={s.sheet}>
      <div className={cn(s.line, "border-b pb-4")}>
        <Image
          src={PORTRAITS[story.portrait] + "-avatar.webp"}
          width={40}
          height={40}
          alt=""
          className="size-10 rounded-full bg-secondary object-cover"
        />
        <div>
          <strong>{story.person}</strong>
          <div className={s.label}>Transcription</div>
        </div>
      </div>
      <ol className={s.speech}>
        {lines.map(({ time, text, icon: Icon, speaker }) => (
          <li key={time}>
            <div className={cn(s.line, s.label)}>
              <Icon size={15} />
              {speaker}
              <span className="ml-auto text-xs">{time}</span>
            </div>
            <span>{text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Analysis() {
  return (
    <figure className={s.stage}>
      <div className={s.scene}>
        <Transcript story={review} includeReply />
        <div className="p-3 md:p-4">
          <div className={cn(s.label, "mb-3")}>Relecture manuelle · Une question de clarification</div>
          <h2 className={s.heading}>Risque de perte de commandes</h2>
          <blockquote className="mt-4 mb-3">« {review.outcome} »</blockquote>
          {review.summary}
          <div className={cn(s.highlight, "mt-5 border border-emerald-900/10")}>
            <b>Vérification à prévoir</b>
            {review.tip}
          </div>
          <More href={review.path}>Rejouer le moment décisif</More>
        </div>
      </div>
    </figure>
  );
}

function Notes() {
  return (
    <figure className={cn(s.stage, s.report)}>
      <div className={s.scene}>
        <div className={cn(s.sheet, s.document)}>
          <div className={cn(s.line, s.label, "mb-4")}>
            <NotebookPen size={17} className="shrink-0" /> Compte rendu
          </div>
          <h2 className={cn(s.heading, "mb-4")}>{price.person}</h2>
          <dl>
            <div className={s.fact}>
              <dt className={s.label}>Besoin exprimé</dt>
              <dd>
                <blockquote>« {price.opening} »</blockquote>
              </dd>
            </div>
            <div className={s.fact}>
              <dt className={s.label}>Décision en suspens</dt>
              <dd>{price.summary}</dd>
            </div>
          </dl>
          <div className={s.highlight}>
            <b>Prochaine étape</b>
            {price.tip}
          </div>
        </div>
      </div>
    </figure>
  );
}

function Coaching() {
  return (
    <figure className={cn(s.stage, s.coach)}>
      <div className={s.scene}>
        <div className={s.sheet}>
          <div className={cn(s.label, "mb-3")}>Exercice de progression</div>
          <h2 className={cn(s.heading, "mb-6")}>À quel moment proposes-tu une remise ?</h2>
          <ol className={s.practice}>
            {[
              ["Réflexe à corriger", "Tu proposes une réduction dès que le prix est évoqué."],
              ["Point fort", "Tu demandes ce que le client compare avant de revoir le prix."],
              ["À essayer", "Tu vérifies ce qui compte dans chaque devis et tu laisses le client arbitrer."],
            ].map(([label, text], i) => (
              <li key={label}>
                <div>
                  <div className={s.label}>Appel 0{i + 1}</div>
                  <strong className="mt-1 mb-2 block text-base font-bold">{label}</strong>
                  {text}
                </div>
              </li>
            ))}
          </ol>
          <div className={cn(s.highlight, "mt-6")}>
            <b>Question à retenir</b>
            <blockquote>
              « Qu’aimeriez-vous pouvoir faire <mark>vous-même</mark> une fois le site en ligne ? »
            </blockquote>
          </div>
          <More href="/outils/simulateur-vente">T’entraîner sur un cas concret</More>
        </div>
      </div>
    </figure>
  );
}

function Scene({ path }: { path: MarketingPath }) {
  switch (path) {
    case "/fonctionnalites/copilote":
      return <Demo initial={2} />;
    case "/fonctionnalites/preparation-appel":
      return <Preparation />;
    case "/fonctionnalites/objections":
      return (
        <div className="mk-panel">
          <Objections />
        </div>
      );
    case "/fonctionnalites/performances":
      return <Results />;
    case "/extension-chrome":
      return (
        <div className="rounded-[var(--mk-radius)] border bg-white py-4 shadow-[var(--mk-shadow)] sm:p-6">
          <PlatformShowcase initial={1} />
          {publicEnv.extensionStoreUrl && (
            <a href={publicEnv.extensionStoreUrl} className="mk-button">
              Voir sur le Chrome Web Store
            </a>
          )}
        </div>
      );
    case "/integrations/google-meet":
      return <Demo story={price} initial={3} />;
    case "/fonctionnalites/coaching":
      return <Coaching />;
    case "/fonctionnalites/base-de-connaissances":
      return <Library />;
    case "/fonctionnalites/transcription":
      return (
        <figure className={cn(s.stage, s.transcription)}>
          <div className={s.scene}>
            <Transcript story={price} />
            <div className="flex flex-col items-center gap-3">
              <PrompterBar compact />
              <SuggestionCard details={false} topic="Prix">
                <Reply story={price} />
              </SuggestionCard>
            </div>
          </div>
        </figure>
      );
    case "/fonctionnalites/analyse-appels":
      return <Analysis />;
    case "/fonctionnalites/compte-rendu":
      return <Notes />;
  }
}
export function ProductView({ path, feature }: { path: MarketingPath; feature: Feature }) {
  return (
    <>
      <Scene path={path} />
      <section className="mk-block">
        <span className="mk-kicker">{feature.future ? "À essayer manuellement" : "Mode d’emploi"}</span>
        <h2>{feature.future ? "Un exercice à faire dès aujourd’hui" : "Comment ça marche ?"}</h2>
        <ol className="mk-list">
          {feature.steps.map(([title, text], i) => (
            <li key={title}>
              <span>0{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>
      {path === "/fonctionnalites/copilote" && (
        <section className="mk-block mk-editorial">
          <div>
            <h2>Une phrase en haut de ton écran.</h2>
            <p>
              Le prompteur reste dans l’onglet Meet. Pour Clara, le mot à retenir est « autonomie ». Compare la question proposée à la
              réponse que tu aurais donnée.
            </p>
            <More href="/demo">Tester un autre appel</More>
          </div>
          <figure className={cn(s.stage, s.prompter)}>
            <figcaption className={s.line}>
              <Image src="/landing/logos/google-meet.png" width={24} height={24} alt="" />
              Atelier Nord
            </figcaption>
            <div className="flex flex-col items-center gap-3">
              <PrompterBar compact />
              <SuggestionCard details={false} topic="Prix">
                <Reply story={price} />
              </SuggestionCard>
            </div>
            <More href="/extension-chrome">Découvrir l’extension Chrome</More>
          </figure>
        </section>
      )}
      <FAQ items={feature.faq} />
      <Related paths={feature.links} />
    </>
  );
}
