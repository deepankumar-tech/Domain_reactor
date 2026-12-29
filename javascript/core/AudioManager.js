export class AudioManager {
  constructor() {
    this.sounds = new Map();
    this.playing = new Set();
    this.muted = false;
    this.volume = 1;
  }

  register(name, source) {
    const audio = new Audio(source);
    audio.preload = "auto";
    this.sounds.set(name, audio);
  }

  async play(name) {
    const sound = this.sounds.get(name);
    if (!sound) {
      throw new Error(`Audio "${name}" has not been registered.`);
    }
    if (this.muted) return;

    const playback = sound.cloneNode();
    playback.volume = Math.max(0, Math.min(this.volume, 1));
    this.playing.add(playback);
    const removePlayback = () => this.playing.delete(playback);
    playback.addEventListener("ended", removePlayback, { once: true });
    playback.addEventListener("error", removePlayback, { once: true });
    try {
      await playback.play();
    } catch (error) {
      removePlayback();
      throw error;
    }
  }

  stopAll() {
    for (const sound of this.playing) {
      sound.pause();
      sound.currentTime = 0;
    }
    this.playing.clear();
  }
}
