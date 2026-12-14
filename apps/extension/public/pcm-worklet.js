// Convertit l'audio (déjà rééchantillonné à 24 kHz par l'AudioContext) en trames PCM16 mono de 100 ms.
// Calcule aussi le niveau sonore (RMS) pour l'indicateur et la détection d'activité vocale locale.
class PcmWorklet extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frame = new Int16Array(2400);
    this.pos = 0;
    this.energy = 0;
  }
  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0) return true;
    const ch0 = input[0];
    const ch1 = input[1];
    for (let i = 0; i < ch0.length; i++) {
      const v = ch1 ? (ch0[i] + ch1[i]) / 2 : ch0[i];
      const s = Math.max(-1, Math.min(1, v));
      this.energy += s * s;
      this.frame[this.pos++] = s < 0 ? s * 0x8000 : s * 0x7fff;
      if (this.pos === this.frame.length) {
        const rms = Math.sqrt(this.energy / this.frame.length);
        this.port.postMessage({ pcm: this.frame.buffer, rms }, [this.frame.buffer]);
        this.frame = new Int16Array(2400);
        this.pos = 0;
        this.energy = 0;
      }
    }
    return true;
  }
}
registerProcessor("pcm-worklet", PcmWorklet);
