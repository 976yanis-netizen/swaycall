import { describe, expect, it } from "vitest";
import {
  buildAgenda,
  buildSetup,
  computeSales,
  formatCountdown,
  headerSentence,
  meetingIdentity,
  pickFocus,
  pickMaturity,
  pickRecentCall,
  prepState,
  toCallRow,
  type CallInput,
  type EventInput,
  type PrepInput,
  type SetupInput,
} from "./home-rules";

// Mercredi 17 décembre 2026, 13 h 45 à Paris.
const NOW = new Date("2026-12-17T12:45:00Z");
const at = (minutesFromNow: number) => new Date(NOW.getTime() + minutesFromNow * 60_000).toISOString();

const prep = (over: Partial<PrepInput> = {}): PrepInput => ({
  id: "p1",
  title: null,
  prospect_name: "Thomas Dupont",
  prospect_company: "Agence Nova",
  meeting_type: "discovery",
  objective: null,
  context: null,
  known_info: null,
  notes: null,
  objections_to_anticipate: null,
  offer_id: null,
  scheduled_at: at(45),
  duration_minutes: 45,
  meeting_url: "https://meet.google.com/abc-defg-hij",
  calendar_event_id: null,
  used_at: null,
  ...over,
});

const event = (over: Partial<EventInput> = {}): EventInput => ({
  id: "e1",
  provider: "google_calendar",
  ical_uid: "uid-1",
  status: "confirmed",
  title: "Échange avec Marie",
  starts_at: at(180),
  ends_at: at(210),
  all_day: false,
  meeting_url: "https://meet.google.com/xyz",
  platform: "google_meet",
  attendees: [{ email: "moi@exemple.fr", self: true }, { email: "marie@bloom.fr" }],
  is_private: false,
  classification: "unknown",
  prospect_name: null,
  prospect_company: null,
  ...over,
});

const call = (over: Partial<CallInput> = {}): CallInput => ({
  id: "c1",
  title: "Rendez-vous du 16 décembre",
  prospect_name: null,
  prospect_company: null,
  meeting_type: null,
  started_at: at(-120),
  ended_at: at(-80),
  duration_seconds: 2400,
  status: "completed",
  transcription_mode: "openai",
  outcome: null,
  outcome_amount: null,
  ...over,
});

const longText = "Une description suffisamment détaillée de l'activité commerciale.";
const fullSetup: SetupInput = {
  business: { description: longText, ideal_customer: longText, selling_points: longText, common_objections: longText },
  offers: [{ id: "o1", description: longText, benefits: null, ideal_customer: null, selling_points: null, differentiators: null, price_label: "4 500 € HT", objections: [] }],
  knowledgeCount: 2,
  extension: true,
  trialCount: 1,
};
const emptySetup: SetupInput = {
  business: { description: null, ideal_customer: null, selling_points: null, common_objections: null },
  offers: [],
  knowledgeCount: 0,
  extension: false,
  trialCount: 0,
};

describe("meetingIdentity", () => {
  it("nomme par prospect et entreprise, avec le type en sous-titre", () => {
    expect(meetingIdentity({ prospectName: "Thomas Dupont", company: "Agence Nova", title: null, meetingType: "discovery" })).toEqual({
      name: "Thomas Dupont — Agence Nova",
      subtitle: "Rendez-vous découverte",
      initials: "TD",
      identified: true,
    });
  });
  it("ignore les titres générés automatiquement et propose de renommer", () => {
    const id = meetingIdentity({ prospectName: null, company: null, title: "Rendez-vous du 16 décembre", meetingType: null });
    expect(id).toMatchObject({ name: "Rendez-vous sans nom", identified: false, initials: null });
  });
  it("garde un titre personnalisé sans inventer d'initiales", () => {
    expect(meetingIdentity({ prospectName: null, company: null, title: "Point refonte site", meetingType: "demo" })).toEqual({
      name: "Point refonte site",
      subtitle: "Démonstration",
      initials: null,
      identified: true,
    });
  });
});

describe("buildSetup", () => {
  it("nouvel utilisateur : rien n'est fait, la première étape est l'activité", () => {
    const s = buildSetup(emptySetup)!;
    expect(s).toMatchObject({ fresh: true, essentialsDone: 0, essentialsTotal: 5, essentialsComplete: false, determinate: true });
    expect(s.next?.key).toBe("activite");
  });
  it("ne valide pas une étape à moitié remplie (offre sans description, texte trop court)", () => {
    const s = buildSetup({
      ...emptySetup,
      business: { description: "test", ideal_customer: null, selling_points: null, common_objections: null },
      offers: [{ id: "o1", description: null, benefits: null, ideal_customer: null, selling_points: null, differentiators: null, price_label: null, objections: [] }],
    })!;
    expect(s.steps.find((x) => x.key === "activite")?.done).toBe(false);
    expect(s.steps.find((x) => x.key === "offre")?.done).toBe(false);
    // L'offre existe : le lien ouvre l'offre plutôt qu'une nouvelle.
    expect(s.steps.find((x) => x.key === "offre")?.href).toBe("/offres/o1");
  });
  it("essentiel terminé : les étapes facultatives restent proposées", () => {
    const s = buildSetup({ ...fullSetup, knowledgeCount: 0, trialCount: 0 })!;
    expect(s).toMatchObject({ essentialsComplete: true, optionalLeft: 2 });
    expect(s.next?.key).toBe("connaissances");
  });
  it("tout est terminé : la section disparaît", () => {
    expect(buildSetup(fullSetup)).toBeNull();
  });
  it("une lecture en échec rend l'avancement indéterminé sans valider l'étape", () => {
    const s = buildSetup({ ...fullSetup, extension: null })!;
    expect(s.determinate).toBe(false);
    expect(s.essentialsComplete).toBe(false);
  });
});

describe("buildAgenda", () => {
  it("garde les préparations planifiées à venir et en cours, écarte celles déjà utilisées ou passées", () => {
    const items = buildAgenda(
      [
        prep({ id: "futur" }),
        prep({ id: "en-cours", scheduled_at: at(-20), duration_minutes: 45 }),
        prep({ id: "passe", scheduled_at: at(-120), duration_minutes: 30 }),
        prep({ id: "utilise", used_at: at(-1) }),
        prep({ id: "sans-date", scheduled_at: null }),
      ],
      [],
      NOW,
    );
    expect(items.map((i) => i.preparationId)).toEqual(["en-cours", "futur"]);
  });
  it("fusionne une préparation et son événement, l'horaire de l'agenda faisant foi", () => {
    const items = buildAgenda([prep({ calendar_event_id: "e1", scheduled_at: at(30) })], [event({ starts_at: at(240), ends_at: at(300) })], NOW);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ source: "google_calendar", startsAt: at(240), durationMinutes: 60, preparationId: "p1", eventId: "e1" });
  });
  it("écarte annulations, événements sans participant externe, privés ou non commerciaux, et dédoublonne par iCalUID", () => {
    const items = buildAgenda(
      [],
      [
        event({ id: "ok" }),
        event({ id: "doublon", provider: "calendly" }),
        event({ id: "annule", ical_uid: "u2", status: "cancelled" }),
        event({ id: "bloc", ical_uid: "u3", attendees: [{ email: "moi@exemple.fr", self: true }] }),
        event({ id: "prive", ical_uid: "u4", is_private: true }),
        event({ id: "perso", ical_uid: "u5", classification: "non_commercial" }),
        event({ id: "marque", ical_uid: "u6", is_private: true, classification: "commercial", starts_at: at(400), ends_at: null }),
      ],
      NOW,
    );
    expect(items.map((i) => i.eventId)).toEqual(["ok", "marque"]);
    // Pas d'identité déduite des participants : le titre de l'agenda sert d'intitulé.
    expect(items[0]!.identity).toMatchObject({ name: "Échange avec Marie", initials: null });
  });
  it("une préparation liée à un événement annulé disparaît", () => {
    expect(buildAgenda([prep({ calendar_event_id: "e1" })], [event({ status: "cancelled" })], NOW)).toHaveLength(0);
  });
});

describe("prepState", () => {
  it("distingue à faire, commencée et prête", () => {
    expect(prepState(prep())).toBe("none");
    expect(prepState(prep({ objective: "Obtenir un accord" }))).toBe("started");
    expect(prepState(prep({ objective: "Obtenir un accord", known_info: "Budget 5 k€" }))).toBe("ready");
  });
});

describe("pickFocus", () => {
  const agenda = (minutes: number) => buildAgenda([prep({ scheduled_at: at(minutes) })], [], NOW);
  const incomplete = buildSetup(emptySetup);

  it("un rendez-vous imminent passe avant tout, même configuration incomplète", () => {
    expect(pickFocus({ agenda: agenda(10), recentCall: call(), setup: incomplete, now: NOW }).kind).toBe("imminent");
  });
  it("un rendez-vous terminé sans résultat passe avant un rendez-vous plus lointain", () => {
    expect(pickFocus({ agenda: agenda(120), recentCall: call(), setup: null, now: NOW }).kind).toBe("outcome");
  });
  it("prochain rendez-vous puis configuration puis planification", () => {
    expect(pickFocus({ agenda: agenda(120), recentCall: null, setup: incomplete, now: NOW }).kind).toBe("next");
    expect(pickFocus({ agenda: [], recentCall: null, setup: incomplete, now: NOW }).kind).toBe("setup");
    expect(pickFocus({ agenda: [], recentCall: null, setup: null, now: NOW }).kind).toBe("plan");
  });
});

describe("pickRecentCall", () => {
  it("ne retient que l'appel réel terminé depuis moins de 24 h sans résultat", () => {
    expect(pickRecentCall([call()], NOW)?.id).toBe("c1");
    expect(pickRecentCall([call({ outcome: "won" })], NOW)).toBeNull();
    expect(pickRecentCall([call({ transcription_mode: "demo" })], NOW)).toBeNull();
    expect(pickRecentCall([call({ ended_at: at(-60 * 30) })], NOW)).toBeNull();
  });
});

describe("toCallRow", () => {
  it("affiche une seule pastille et propose de renommer un appel non identifié", () => {
    expect(toCallRow(call())).toMatchObject({ chip: { label: "Résultat à renseigner", tone: "todo" }, href: "/appels/c1?renommer=1" });
    expect(toCallRow(call({ prospect_name: "Sophie Laurent", outcome: "won" }))).toMatchObject({ chip: { label: "Contrat signé" }, href: "/appels/c1", duration: "40 min" });
    expect(toCallRow(call({ transcription_mode: "demo" })).chip).toEqual({ label: "Démo", tone: "muted" });
  });
});

describe("computeSales", () => {
  it("calcule le closing sur les seules opportunités conclues", () => {
    const s = computeSales([
      { outcome: "won", outcome_amount: 4500 },
      { outcome: "won", outcome_amount: null },
      { outcome: "lost", outcome_amount: null },
      { outcome: "in_progress", outcome_amount: null },
      { outcome: "follow_up", outcome_amount: null },
    ]);
    expect(s).toEqual({ won: 2, lost: 1, open: 2, amount: 4500, wonWithoutAmount: 1, closingRate: 2 / 3, recorded: 5 });
  });
  it("ne calcule pas de taux sans opportunité conclue (jamais 0 % par défaut)", () => {
    expect(computeSales([{ outcome: "in_progress", outcome_amount: null }]).closingRate).toBeNull();
    expect(computeSales([]).closingRate).toBeNull();
  });
});

describe("formatCountdown et en-tête", () => {
  it("exprime le temps restant", () => {
    expect(formatCountdown(at(45), at(90), NOW)).toBe("Dans 45 min");
    expect(formatCountdown(at(-5), at(40), NOW)).toBe("En cours");
    expect(formatCountdown(at(60 * 24 + 30), at(60 * 25), NOW)).toBe("Demain");
  });
  it("compte les rendez-vous du jour (heure de Paris)", () => {
    const agenda = buildAgenda([prep({ id: "a" }), prep({ id: "b", scheduled_at: at(150) })], [], NOW);
    expect(headerSentence({ agenda, setup: null, maturity: "active", now: NOW })).toBe("Tu as 2 rendez-vous aujourd'hui.");
    expect(headerSentence({ agenda: [], setup: buildSetup(emptySetup), maturity: "new", now: NOW })).toBe("Commence par apprendre à SwayCall comment tu vends.");
  });
});

describe("pickMaturity", () => {
  it("fait évoluer l'accueil avec l'usage", () => {
    expect(pickMaturity({ setup: buildSetup(emptySetup), realCalls: 0, agendaCount: 0, sales: null })).toBe("new");
    expect(pickMaturity({ setup: null, realCalls: 0, agendaCount: 0, sales: null })).toBe("ready");
    expect(pickMaturity({ setup: null, realCalls: 0, agendaCount: 1, sales: null })).toBe("active");
    expect(pickMaturity({ setup: null, realCalls: 8, agendaCount: 0, sales: computeSales([{ outcome: "won", outcome_amount: 1 }, { outcome: "lost", outcome_amount: null }, { outcome: "won", outcome_amount: 2 }]) })).toBe("experienced");
  });
});
