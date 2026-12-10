import { Howl, Howler } from 'howler';
import {
  STORY_CONFIG,
  type AudioTrackId,
  type SfxId,
} from '../config/storyConfig';

class AudioManager {
  private currentTrackId: AudioTrackId | null = null;
  private currentHowl: Howl | null = null;
  private trackCache = new Map<AudioTrackId, Howl>();
  private stopTimers = new Map<AudioTrackId, number>();
  private playGeneration = 0;
  private sfxCache = new Map<SfxId, Howl>();
  private muted = false;
  private unlocked = false;
  private pausedByVisibility = false;
  private pausedExternally = false;
  private pauseTimer: number | null = null;
  private baseVolume = 0.75;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  /**
   * Muss im Rahmen einer User-Geste (z. B. Start-Tap auf Slide 1) aufgerufen werden,
   * damit iOS Safari den AudioContext entsperrt.
   */
  public async unlock(): Promise<void> {
    if (this.unlocked) return;
    try {
      const ctx = Howler.ctx;
      if (ctx && ctx.state === 'suspended') {
        await ctx.resume();
      }
      this.setupAnalyser();
      this.unlocked = true;
    } catch (err) {
      console.warn('[AudioManager] AudioContext konnte nicht entsperrt werden:', err);
    }
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    Howler.mute(muted);
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public getCurrentTrackId(): AudioTrackId | null {
    return this.currentTrackId;
  }

  /**
   * Startet ein Kapitel-Audio mit sanftem Crossfade (~1 s).
   * Race-Condition-sicher bei schnellem Slide-Wechsel: maximal 1 alter Track fadet aus,
   * alle älteren oder noch ladenden Tracks werden sofort gestoppt.
   */
  public playTrack(trackId: AudioTrackId | null, fadeMs = 1000): void {
    this.clearPauseTimer();
    this.pausedExternally = false;
    if (trackId === null) {
      this.stopTrack(fadeMs);
      return;
    }

    const prevId = this.currentTrackId;
    if (prevId === trackId && this.currentHowl?.playing()) {
      // Falls Track gerade noch am Ausfaden war, wieder sanft hochziehen
      this.clearStopTimer(trackId);
      if (!this.muted) {
        this.currentHowl.fade(this.currentHowl.volume(), this.baseVolume, 400);
      }
      return;
    }

    const gen = ++this.playGeneration;

    // Alle anderen Tracks sauber stoppen (nur den direkt vorherigen sanft ausfaden)
    for (const [id, cachedHowl] of this.trackCache.entries()) {
      if (id === trackId) continue;
      this.clearStopTimer(id);
      cachedHowl.off('load');
      cachedHowl.off('fade');

      if (id === prevId && cachedHowl.playing()) {
        const prevVol = cachedHowl.volume();
        const fromVol = prevVol > 0.01 ? prevVol : this.baseVolume;
        cachedHowl.fade(fromVol, 0, fadeMs);
        const timerId = window.setTimeout(() => {
          this.stopTimers.delete(id);
          if (this.currentTrackId !== id) {
            cachedHowl.stop();
          }
        }, fadeMs + 40);
        this.stopTimers.set(id, timerId);
      } else {
        // Alle noch älteren oder noch ladenden Tracks sofort hart stoppen
        cachedHowl.stop();
      }
    }

    this.clearStopTimer(trackId);
    const config = STORY_CONFIG.audioTracks[trackId];
    this.baseVolume = config.volume ?? 0.75;
    this.currentTrackId = trackId;

    let howl = this.trackCache.get(trackId);
    if (!howl) {
      howl = new Howl({
        src: [config.src],
        loop: true,
        volume: 0,
        html5: false,
        onloaderror: (_id, err) => {
          console.warn(
            `[AudioManager] Track "${config.src}" nicht gefunden oder nicht ladbar:`,
            err
          );
        },
        onplayerror: (_id, err) => {
          console.warn(
            `[AudioManager] Wiedergabe von "${config.src}" blockiert:`,
            err
          );
        },
      });
      this.trackCache.set(trackId, howl);
    }

    this.currentHowl = howl;

    const startPlayback = () => {
      // Nur starten, wenn dieser Track beim Abschluss des Ladens noch der aktuelle ist
      if (this.playGeneration !== gen || this.currentTrackId !== trackId) return;
      if (this.muted || document.hidden) return;
      howl.stop(); // Verhindert doppelte Instanzen desselben Tracks
      howl.volume(0);
      howl.play();
      howl.fade(0, this.baseVolume, fadeMs);
    };

    if (howl.state() === 'loaded') {
      startPlayback();
    } else {
      howl.once('load', startPlayback);
    }
  }

  public stopTrack(fadeMs = 450): void {
    this.clearPauseTimer();
    this.pausedExternally = false;
    this.playGeneration++;
    const prevId = this.currentTrackId;
    this.currentTrackId = null;
    this.currentHowl = null;

    for (const [id, cachedHowl] of this.trackCache.entries()) {
      this.clearStopTimer(id);
      cachedHowl.off('load');
      cachedHowl.off('fade');

      if (id === prevId && cachedHowl.playing()) {
        const currentVol = cachedHowl.volume();
        const fromVol = currentVol > 0.01 ? currentVol : this.baseVolume;
        cachedHowl.fade(fromVol, 0, fadeMs);
        const timerId = window.setTimeout(() => {
          this.stopTimers.delete(id);
          if (this.currentTrackId !== id) {
            cachedHowl.stop();
          }
        }, fadeMs + 40);
        this.stopTimers.set(id, timerId);
      } else {
        cachedHowl.stop();
      }
    }
  }

  private clearStopTimer(trackId: AudioTrackId): void {
    const existing = this.stopTimers.get(trackId);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      this.stopTimers.delete(trackId);
    }
  }

  private clearPauseTimer(): void {
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
  }

  /** Pausiert die Hintergrundmusik sanft (z. B. während Konzert-Videos oder Vinyls) und merkt sich die Stelle */
  public pauseTrack(fadeMs = 350): void {
    this.clearPauseTimer();
    this.pausedExternally = true;
    const howl = this.currentHowl;
    if (!howl || !howl.playing()) return;

    const currentVol = howl.volume();
    howl.fade(currentVol, 0, fadeMs);
    this.pauseTimer = window.setTimeout(() => {
      this.pauseTimer = null;
      if (this.pausedExternally && this.currentHowl === howl) {
        howl.pause();
      }
    }, fadeMs + 30);
  }

  /** Setzt eine zuvor per pauseTrack() pausierte Hintergrundmusik nahtlos mit Fade-in fort */
  public resumeTrack(fadeMs = 550): void {
    this.clearPauseTimer();
    if (!this.pausedExternally) return;
    this.pausedExternally = false;

    const howl = this.currentHowl;
    if (!howl || this.muted || document.hidden) return;

    if (!howl.playing()) {
      howl.volume(0);
      howl.play();
    }
    howl.fade(howl.volume(), this.baseVolume, fadeMs);
  }

  /** Dimmt die Hintergrundmusik (z. B. für Video-Polaroid) */
  public duck(targetVolume = 0.15, durationMs = 350): void {
    if (!this.currentHowl) return;
    this.currentHowl.fade(this.currentHowl.volume(), targetVolume, durationMs);
  }

  public unduck(durationMs = 450): void {
    if (!this.currentHowl) return;
    this.currentHowl.fade(this.currentHowl.volume(), this.baseVolume, durationMs);
  }

  public playSfx(sfxId: SfxId, volume = 0.65): void {
    if (this.muted) return;
    const src = STORY_CONFIG.sfx[sfxId];

    let howl = this.sfxCache.get(sfxId);
    if (!howl) {
      howl = new Howl({
        src: [src],
        loop: false,
        volume,
        onloaderror: (_id, err) => {
          console.warn(`[AudioManager] SFX "${src}" nicht gefunden:`, err);
        },
      });
      this.sfxCache.set(sfxId, howl);
    }

    howl.volume(volume);
    howl.play();
  }

  /**
   * Liefert einen dynamischen Bass-Kick-Pegel (0..1) für Musik-Atmen im Hintergrund-Shader.
   * Gibt 0 zurück, solange kein Audio läuft oder stummgeschaltet ist.
   */
  public getBassLevel(): number {
    if (this.muted || !this.currentHowl?.playing()) return 0;
    if (!this.analyser) {
      this.setupAnalyser();
    }
    if (!this.analyser || !this.freqData) return 0;

    this.analyser.getByteFrequencyData(this.freqData);
    // Untere Bass-Bins (~40–180 Hz) mitteln und Kontrast per Kurve betonen
    let sum = 0;
    const bins = 6;
    for (let i = 1; i <= bins; i++) {
      sum += this.freqData[i] ?? 0;
    }
    const normalized = sum / (bins * 255);
    const punch = Math.pow(Math.max(0, (normalized - 0.18) / 0.82), 1.8);
    return Math.min(1, Math.max(0, punch));
  }

  private setupAnalyser(): void {
    if (this.analyser) return;
    try {
      const ctx = Howler.ctx;
      const masterGain = Howler.masterGain;
      if (!ctx || !masterGain) return;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.55;
      masterGain.connect(analyser);
      this.analyser = analyser;
      this.freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    } catch {
      // Falls Web Audio Analyser nicht verfügbar ist, bleibt getBassLevel() still bei 0
    }
  }

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      if (this.currentHowl?.playing()) {
        this.currentHowl.pause();
        this.pausedByVisibility = true;
      }
    } else if (this.pausedByVisibility) {
      this.pausedByVisibility = false;
      if (this.currentHowl && !this.muted && !this.pausedExternally) {
        this.currentHowl.play();
      }
    }
  };
}

export const audioManager = new AudioManager();
