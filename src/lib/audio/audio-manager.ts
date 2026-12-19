/**
 * Voice-only audio.
 *
 * Two channels and nothing else:
 *  - "voice": human narration, vocal-only nasheed, humming. One at a time.
 *  - "nature": water, birds, wind. Looped quietly underneath, dipped while a voice speaks.
 *
 * There is deliberately no music channel, no UI click sound and no synthesised tone
 * (no Web Audio oscillators): the app never plays musical instruments.
 */

export type AudioChannel = "voice" | "nature";

const MUTED_KEY = "nb:muted";
const NATURE_VOLUME = 0.35;
const NATURE_DUCKED = 0.12;

type Listener = () => void;

class AudioManager {
  private muted = false;
  private mutedLoaded = false;
  private unlocked = false;
  private voice: HTMLAudioElement | null = null;
  private nature = new Map<string, HTMLAudioElement>();
  private pendingVoice: string | null = null;
  private listeners = new Set<Listener>();

  /** Phones only allow sound after a touch: call this from the first tap. */
  unlock = (): void => {
    if (this.unlocked) return;
    this.unlocked = true;
    for (const element of this.nature.values()) void element.play().catch(() => {});
    if (this.pendingVoice) {
      const src = this.pendingVoice;
      this.pendingVoice = null;
      void this.playVoice(src);
    }
  };

  isMuted = (): boolean => {
    this.loadMuted();
    return this.muted;
  };

  setMuted(muted: boolean): void {
    this.loadMuted();
    this.muted = muted;
    try {
      window.localStorage.setItem(MUTED_KEY, muted ? "1" : "0");
    } catch {
      // Storage can be unavailable (private mode); the switch still works for this visit.
    }
    if (this.voice) this.voice.muted = muted;
    for (const element of this.nature.values()) element.muted = muted;
    for (const listener of this.listeners) listener();
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Plays one narration clip, replacing any clip already speaking. Resolves when it ends. */
  playVoice(src: string): Promise<void> {
    this.stopVoice();
    if (!this.unlocked) {
      this.pendingVoice = src;
      return Promise.resolve();
    }
    const element = new Audio(src);
    element.muted = this.isMuted();
    this.voice = element;
    this.applyNatureVolume();
    return new Promise((resolve) => {
      const done = () => {
        if (this.voice === element) {
          this.voice = null;
          this.applyNatureVolume();
        }
        resolve();
      };
      element.addEventListener("ended", done, { once: true });
      element.addEventListener("error", done, { once: true });
      element.play().catch(done);
    });
  }

  stopVoice(): void {
    this.pendingVoice = null;
    if (!this.voice) return;
    this.voice.pause();
    this.voice = null;
    this.applyNatureVolume();
  }

  /** Starts a looping natural sound (water, birds, wind). */
  startNature(src: string): void {
    if (this.nature.has(src)) return;
    const element = new Audio(src);
    element.loop = true;
    element.muted = this.isMuted();
    this.nature.set(src, element);
    this.applyNatureVolume();
    if (this.unlocked) void element.play().catch(() => {});
  }

  stopNature(src?: string): void {
    const targets = src ? [src] : [...this.nature.keys()];
    for (const key of targets) {
      this.nature.get(key)?.pause();
      this.nature.delete(key);
    }
  }

  stopAll(): void {
    this.stopVoice();
    this.stopNature();
  }

  private applyNatureVolume(): void {
    const volume = this.voice ? NATURE_DUCKED : NATURE_VOLUME;
    for (const element of this.nature.values()) element.volume = volume;
  }

  private loadMuted(): void {
    if (this.mutedLoaded || typeof window === "undefined") return;
    this.mutedLoaded = true;
    try {
      this.muted = window.localStorage.getItem(MUTED_KEY) === "1";
    } catch {
      this.muted = false;
    }
  }
}

export const audioManager = new AudioManager();
