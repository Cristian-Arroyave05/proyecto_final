export class GameAudio {
  private context: AudioContext | null = null;
  private enabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private note = 0;

  configure(sound: boolean, music: boolean) {
    this.enabled = sound;
    this.musicEnabled = music;
    if (!music) this.stopMusic();
    else this.startMusic();
  }

  private getContext() {
    if (typeof window === "undefined") return null;
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    this.context ??= new AudioContextClass();
    if (this.context.state === "suspended") void this.context.resume();
    return this.context;
  }

  private tone(frequency: number, duration: number, type: OscillatorType, volume: number) {
    const ctx = this.getContext();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }

  play(frequency: number, duration = 0.08, type: OscillatorType = "sine", volume = 0.035) {
    if (this.enabled) this.tone(frequency, duration, type, volume);
  }

  shoot() { this.play(620, 0.045, "square", 0.018); }
  hit() { this.play(115, 0.16, "sawtooth", 0.045); }
  explosion() { this.play(75, 0.24, "triangle", 0.055); }
  pickup() { this.play(880, 0.12, "sine", 0.04); this.play(1180, 0.16, "sine", 0.025); }
  boss() { this.play(90, 0.5, "sawtooth", 0.05); }

  startMusic() {
    if (!this.musicEnabled || this.musicTimer !== null || typeof window === "undefined") return;
    const melody = [220, 277, 330, 277, 196, 247, 294, 247];
    this.musicTimer = window.setInterval(() => {
      if (this.musicEnabled) this.tone(melody[this.note++ % melody.length], 0.22, "triangle", 0.012);
    }, 280);
  }

  stopMusic() {
    if (this.musicTimer !== null && typeof window !== "undefined") window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  dispose() { this.stopMusic(); void this.context?.close(); this.context = null; }
}
