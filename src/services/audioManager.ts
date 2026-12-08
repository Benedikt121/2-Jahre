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
  private sfxCache = new Map<SfxId, Howl>();
  private muted = false;
  private unlocked = false;
  private pausedByVisibility = false;
  private baseVolume = 0.75;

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
   * Fehlende Audio-Dateien werden still abgefangen.
   */
  public playTrack(trackId: AudioTrackId | null, fadeMs = 1000): void {
    if (trackId === null) {
      this.stopTrack(fadeMs);
      return;
    }

    if (this.currentTrackId === trackId && this.currentHowl?.playing()) {
      return;
    }

    const previousHowl = this.currentHowl;
    if (previousHowl) {
      const prevVol = previousHowl.volume();
      previousHowl.fade(prevVol, 0, fadeMs);
      window.setTimeout(() => {
        if (this.currentHowl !== previousHowl) {
          previousHowl.stop();
        }
      }, fadeMs + 50);
    }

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
    if (!this.muted && !document.hidden) {
      howl.volume(0);
      howl.play();
      howl.fade(0, this.baseVolume, fadeMs);
    }
  }

  public stopTrack(fadeMs = 800): void {
    const howl = this.currentHowl;
    this.currentTrackId = null;
    this.currentHowl = null;

    if (!howl) return;
    const currentVol = howl.volume();
    howl.fade(currentVol, 0, fadeMs);
    window.setTimeout(() => {
      howl.stop();
    }, fadeMs + 50);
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

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      if (this.currentHowl?.playing()) {
        this.currentHowl.pause();
        this.pausedByVisibility = true;
      }
    } else if (this.pausedByVisibility) {
      this.pausedByVisibility = false;
      if (this.currentHowl && !this.muted) {
        this.currentHowl.play();
      }
    }
  };
}

export const audioManager = new AudioManager();
