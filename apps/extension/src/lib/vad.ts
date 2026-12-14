/**
 * Détection d'activité vocale très simple (énergie), utilisée uniquement quand le modèle de
 * transcription ne détecte pas lui-même les tours de parole (clientCommit).
 */
export class EnergyVad {
  private speechMs = 0;
  private silenceMs = 0;
  private bufferedMs = 0;
  constructor(
    private readonly threshold = 0.012,
    private readonly minSpeechMs = 300,
    private readonly endSilenceMs = 700,
    private readonly maxTurnMs = 15000,
  ) {}

  /** Renvoie true quand un tour de parole vient de se terminer et doit être validé. */
  push(rms: number, frameMs: number): boolean {
    this.bufferedMs += frameMs;
    if (rms >= this.threshold) {
      this.speechMs += frameMs;
      this.silenceMs = 0;
    } else if (this.speechMs > 0) {
      this.silenceMs += frameMs;
    } else {
      this.bufferedMs = 0;
    }
    const ended = this.speechMs >= this.minSpeechMs && (this.silenceMs >= this.endSilenceMs || this.bufferedMs >= this.maxTurnMs);
    if (ended) this.reset();
    return ended;
  }

  /** true si aucun audio utile n'est en mémoire tampon (on peut éviter d'envoyer du silence). */
  get idle() {
    return this.speechMs === 0;
  }

  reset() {
    this.speechMs = 0;
    this.silenceMs = 0;
    this.bufferedMs = 0;
  }
}
