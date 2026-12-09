const BASE = import.meta.env.BASE_URL;

/** Thin wrapper over HTMLAudio: real pack samples, one element per hit so cues can overlap. */
export class Sfx {
  muted = false;
  private music: HTMLAudioElement | null = null;
  private track = '';

  constructor() {
    try {
      this.muted = localStorage.getItem('kc.muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  play(name: string, volume = 0.55): void {
    if (this.muted) return;
    const a = new Audio(`${BASE}audio/sfx/${name}.wav`);
    a.volume = volume;
    void a.play().catch(() => {});
  }

  startMusic(track: 'menu' | 'battle'): void {
    if (this.track === track && this.music && !this.music.paused) return;
    this.track = track;
    this.music?.pause();
    const a = new Audio(`${BASE}audio/music/${track}.ogg`);
    a.loop = true;
    a.volume = this.muted ? 0 : 0.28;
    this.music = a;
    void a.play().catch(() => {});
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.music) this.music.volume = muted ? 0 : 0.28;
    try {
      localStorage.setItem('kc.muted', muted ? '1' : '0');
    } catch {
      /* storage can be blocked */
    }
  }
}
