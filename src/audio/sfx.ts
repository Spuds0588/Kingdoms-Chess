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

/** The options the pause menu owns. Saved as one JSON blob. */
export interface Settings {
  music: boolean;
  sfx: boolean;
  shake: boolean;
  vibrate: boolean;
}

export const DEFAULT_SETTINGS: Settings = { music: true, sfx: true, shake: true, vibrate: true };

export function readSettings(): Settings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem('kc.settings') ?? '{}') };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function writeSettings(s: Settings): void {
  try {
    localStorage.setItem('kc.settings', JSON.stringify(s));
  } catch {
    /* storage can be blocked */
  }
}

/** Thin wrapper over HTMLAudio: real pack samples, one element per hit so cues can overlap. */
export class Sfx {
  soundOn = true;
  musicOn = true;
  private music: HTMLAudioElement | null = null;
  private track = '';

  play(name: string, volume = 0.55): void {
    if (!this.soundOn) return;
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
    a.volume = this.musicOn ? 0.28 : 0;
    this.music = a;
    void a.play().catch(() => {});
  }

  setSound(on: boolean): void {
    this.soundOn = on;
  }

  setMusic(on: boolean): void {
    this.musicOn = on;
    if (this.music) this.music.volume = on ? 0.28 : 0;
  }
}
