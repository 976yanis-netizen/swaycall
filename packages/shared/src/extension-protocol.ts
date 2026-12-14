/** Contrats d'API entre l'extension Chrome et l'application web (/api/extension/*). */

export interface ExtensionTokenResponse {
  accessToken: string;
  accessExpiresAt: string;
  refreshToken: string;
  refreshExpiresAt: string;
  sessionId: string;
}

export interface ExtensionMe {
  user: { id: string; email: string | null; firstName: string | null; lastName: string | null };
  workspace: { id: string; name: string };
  features: {
    transcription: "openai" | "demo";
    suggestions: "openai" | "demo";
    maxSessionMinutes: number;
  };
}

export interface ExtensionContextPayload {
  copilots: { id: string; name: string; description: string | null; meeting_type: string | null; is_default: boolean }[];
  offers: { id: string; name: string; price_label: string | null }[];
  preparations: {
    id: string;
    title: string | null;
    prospect_name: string | null;
    prospect_company: string | null;
    objective: string | null;
    offer_id: string | null;
    copilot_profile_id: string | null;
    updated_at: string;
  }[];
}

export interface StartCallRequest {
  title?: string;
  preparationId?: string | null;
  copilotProfileId?: string | null;
  offerId?: string | null;
  prospectName?: string | null;
  platform: "google_meet";
  consentAcknowledged: true;
  consentNoticeVersion: string;
  mode: "live" | "demo";
}

export interface StartCallResponse {
  callId: string;
  transcription: "openai" | "demo";
  suggestions: "openai" | "demo";
}
