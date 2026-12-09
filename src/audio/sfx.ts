const BASE = import.meta.env.BASE_URL;

export type Track = 'menu' | 'stage1' | 'stage2' | 'stage3' | 'stage4';

/** Every track, and the artist to thank for it. The credits panel reads this table. */
export const MUSIC: Record<Track, { title: string; artist: string; url: string; pack: string }> = {
  menu: {
    title: 'Story (Short)',
    artist: 'Pixel-boy and AAA',
    url: 'https://pixel-boy.itch.io/ninja-adventure-asset-pack',
    pack: 'Ninja Adventure Asset Pack',
  },
  stage1: {
    title: 'Stage 1',
    artist: 'Juhani Junkala (SubspaceAudio)',
    url: 'https://subspaceaudio.itch.io/indie-game-music-loops',
    pack: 'Chiptune Adventures',
  },
  stage2: {
    title: 'Stage 2',
    artist: 'Juhani Junkala (SubspaceAudio)',
    url: 'https://subspaceaudio.itch.io/indie-game-music-loops',
    pack: 'Chiptune Adventures',
  },
  stage3: {
    title: 'Stage Select',
    artist: 'Juhani Junkala (SubspaceAudio)',
    url: 'https://subspaceaudio.itch.io/indie-game-music-loops',
    pack: 'Chiptune Adventures',
  },
  stage4: {
    title: 'Boss Fight',
    artist: 'Juhani Junkala (SubspaceAudio)',
    url: 'https://subspaceaudio.itch.io/indie-game-music-loops',
    pack: 'Chiptune Adventures',
  },
};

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

  startMusic(track: Track): void {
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
