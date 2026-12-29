function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

export class AudioManager {
  constructor() {
    this.context = null;
    this.masterGain = null;
    this.musicSource = null;
    this.musicGain = null;
    this.musicBuffer = null;
    this.noiseBuffer = null;
    this.musicRequested = false;
    this.playing = new Set();
    this.generation = 0;
    this.lastCollisionAt = -Infinity;
    this.unavailableReported = false;
    this._muted = false;
    this._volume = 0.35;
  }

  get muted() {
    return this._muted;
  }

  set muted(value) {
    this._muted = Boolean(value);
    this.updateMasterGain();
  }

  get volume() {
    return this._volume;
  }

  set volume(value) {
    if (!Number.isFinite(value)) {
      throw new RangeError("Audio volume must be a finite number.");
    }
    this._volume = clamp(value, 0, 1);
    this.updateMasterGain();
  }

  ensureContext() {
    if (this.context) return this.context;

    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      if (!this.unavailableReported) {
        console.error("Web Audio is not supported; game audio is unavailable.");
        this.unavailableReported = true;
      }
      return null;
    }

    try {
      this.context = new AudioContextConstructor();
    } catch (error) {
      console.error("The game audio context could not be created.", error);
      this.unavailableReported = true;
      return null;
    }

    this.masterGain = this.context.createGain();
    this.masterGain.gain.value = this._muted ? 0 : this._volume;
    this.masterGain.connect(this.context.destination);
    return this.context;
  }

  withContext(callback) {
    const context = this.ensureContext();
    if (!context || context.state === "closed") return;
    const generation = this.generation;
    if (context.state === "running") {
      callback(context);
      return;
    }

    context.resume()
      .then(() => {
        if (context.state === "running" && generation === this.generation) callback(context);
      })
      .catch((error) => {
        console.error("The game audio context could not be resumed.", error);
      });
  }

  updateMasterGain() {
    if (!this.context || !this.masterGain) return;
    const now = this.context.currentTime;
    const targetVolume = this._muted ? 0 : this._volume;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(targetVolume, now, 0.025);
  }

  pause() {
    if (!this.context || this.context.state === "closed") return;
    this.context.suspend().catch((error) => {
      console.error("The game audio context could not be suspended.", error);
    });
  }

  resume() {
    if (!this.context || this.context.state === "closed") return;
    this.context.resume().catch((error) => {
      console.error("The game audio context could not be resumed.", error);
    });
  }

  startMusic() {
    this.musicRequested = true;
    this.withContext((context) => {
      if (!this.musicRequested || this.musicSource) return;

      const source = context.createBufferSource();
      const musicGain = context.createGain();
      source.buffer = this.musicBuffer || this.createMusicBuffer(context);
      source.loop = true;
      musicGain.gain.setValueAtTime(0, context.currentTime);
      musicGain.gain.linearRampToValueAtTime(0.75, context.currentTime + 1.8);
      source.connect(musicGain);
      musicGain.connect(this.masterGain);
      source.onended = () => {
        this.playing.delete(source);
        if (this.musicSource === source) {
          this.musicSource = null;
          this.musicGain = null;
        }
      };

      this.musicSource = source;
      this.musicGain = musicGain;
      this.playing.add(source);
      source.start();
    });
  }

  createMusicBuffer(context) {
    if (this.musicBuffer) return this.musicBuffer;

    const duration = 8;
    const frameCount = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const samples = buffer.getChannelData(0);

    for (let frame = 0; frame < frameCount; frame += 1) {
      const time = frame / context.sampleRate;
      const breath = 0.72 + Math.sin((Math.PI * 2 * time) / duration) * 0.2;
      const chord = Math.sin(Math.PI * 2 * 55 * time) * 0.42
        + Math.sin(Math.PI * 2 * 82.5 * time) * 0.25
        + Math.sin(Math.PI * 2 * 110 * time) * 0.17
        + Math.sin(Math.PI * 2 * 165 * time) * 0.1
        + Math.sin(Math.PI * 2 * 220 * time) * 0.06;
      samples[frame] = chord * breath * 0.2;
    }

    this.musicBuffer = buffer;
    return buffer;
  }

  playDominoFall() {
    this.withContext((context) => {
      const now = context.currentTime;
      this.playTone(context, 108, 48, 0.14, 0.16, "triangle", now);
      this.playNoise(context, now, 0.025, 0.045, 650, "lowpass");
    });
  }

  playCollision(impactSpeed) {
    const intensity = clamp(Number.isFinite(impactSpeed) ? impactSpeed / 55 : 0.5, 0, 1);
    this.withContext((context) => {
      const now = context.currentTime;
      if (now - this.lastCollisionAt < 0.045) return;
      this.lastCollisionAt = now;
      const frequency = 620 + intensity * 360;
      this.playTone(context, frequency, frequency * 0.48, 0.045 + intensity * 0.035, 0.055, "triangle", now);
      this.playNoise(context, now, 0.012, 0.018 + intensity * 0.02, 2200, "highpass");
    });
  }

  playTargetActivation() {
    this.withContext((context) => {
      const now = context.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((frequency, index) => {
        this.playTone(
          context,
          frequency,
          frequency * 1.5,
          0.075,
          0.34,
          "sine",
          now + index * 0.12,
        );
      });
    });
  }

  playTone(context, frequency, finalFrequency, volume, duration, type, startTime) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    oscillator.frequency.exponentialRampToValueAtTime(finalFrequency, startTime + duration);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    oscillator.connect(gain);
    gain.connect(this.masterGain);
    this.track(oscillator);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.01);
  }

  playNoise(context, startTime, duration, volume, cutoff, filterType) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.noiseBuffer || this.createNoiseBuffer(context);
    filter.type = filterType;
    filter.frequency.setValueAtTime(cutoff, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    this.track(source);
    source.start(startTime);
    source.stop(startTime + duration + 0.01);
  }

  createNoiseBuffer(context) {
    if (this.noiseBuffer) return this.noiseBuffer;

    const frameCount = Math.floor(context.sampleRate * 0.2);
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let frame = 0; frame < frameCount; frame += 1) {
      samples[frame] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  track(source) {
    this.playing.add(source);
    source.addEventListener("ended", () => this.playing.delete(source), { once: true });
  }

  stopAll() {
    this.generation += 1;
    this.musicRequested = false;
    if (!this.context) return;
    const now = this.context.currentTime;

    for (const source of this.playing) {
      if (
        source === this.musicSource
        && this.musicGain
        && this.context.state === "running"
      ) {
        this.musicGain.gain.cancelScheduledValues(now);
        this.musicGain.gain.setTargetAtTime(0, now, 0.04);
        source.stop(now + 0.18);
      } else {
        source.stop(now);
      }
    }
    this.playing.clear();
    this.musicSource = null;
    this.musicGain = null;
  }
}
