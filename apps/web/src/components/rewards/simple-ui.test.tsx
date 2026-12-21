import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { RewardsMission } from "@/lib/server/rewards/core";
import type { ShopItem } from "@/lib/server/rewards/queries";

// Les actions serveur sont vérifiées séparément ; le rendu n'a besoin d'aucune donnée distante.
vi.mock("./forms", () => ({ MissionForm: ({missionId}: {missionId: string}) => <form data-mission={missionId} /> }));
import { ActionRow, BenefitCard, More, NoBenefits } from "./simple-ui";

const mission = {
  id: "survey", slug: "questionnaire", title: "Répondre au questionnaire", description: "Trois questions utiles.", icon: "clipboard-list", cadence: "once", validation: "form", proof: "none", questions: [], event_id: null, ends_at: null, action_url: null,
} as unknown as RewardsMission;
const item = {
  id: "minutes", title: "5 heures de copilote", description: "Disponible au lancement.", category: "minutes", cost: 500, state: "available", fulfillment: "launch", stock: null, imageUrl: null, ends_at: null,
} as unknown as ShopItem;

describe("Rendu de Rewards simplifié", () => {
  it("propose une action dans une section dépliable sans navigation supplémentaire", () => {
    const html = renderToStaticMarkup(<ActionRow mission={mission} points={50} status={{state:"todo", count:0, note:null}}/>);
    expect(html).toContain('<details id="questionnaire"');
    expect(html).toContain('data-mission="survey"');
    expect(html).toContain("+50 pts");
    expect(html).toContain("Répondre");
  });
  it("ne permet pas de soumettre de nouveau une action validée ou en vérification", () => {
    for (const state of ["done", "pending"] as const) {
      const html = renderToStaticMarkup(<ActionRow mission={mission} points={50} status={{state, count:0, note:null}} />);
      expect(html).not.toContain("data-mission");
      expect(html).toContain(state === "done" ? "Validée" : "En vérification");
    }
  });
  it("préserve le motif du refus, le prix réel et la date de disponibilité", () => {
    const rejected = renderToStaticMarkup(<ActionRow mission={mission} points={50} status={{state:"rejected", count:0, note:"Précise ton retour"}} />);
    expect(rejected).toContain("Précise ton retour");
    expect(rejected).toContain("open=\"\"");
    const html = renderToStaticMarkup(<BenefitCard item={{...item,state:"upcoming",starts_at:"2027-01-05T10:00:00Z"}}/>);
    expect(html).toContain("500 pts");
    expect(html).toContain("Disponible le");
    expect(html).not.toContain("drop");
  });
  it("peut ouvrir l'historique depuis un ancien lien et affiche un état vide sans prix fictif", () => {
    expect(renderToStaticMarkup(<More title="Historique" id="historique" open><span>Points</span></More>)).toContain('open=""');
    expect(renderToStaticMarkup(<NoBenefits/>)).not.toContain("500 pts");
  });
});
