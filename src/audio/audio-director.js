/**
 * Timeline-aware browser audio mixer for dialogue, SFX, ambience and music.
 * Audio is loaded only after a user gesture (mobile autoplay policy).
 */
export class AudioDirector {
  constructor({ AudioClass = globalThis.Audio, URLApi = globalThis.URL } = {}) {
    if (!AudioClass) throw new Error("Audio is unavailable in this browser.");
    this.AudioClass = AudioClass;
    this.URLApi = URLApi;
    this.tracks = new Map();
    this.nextId = 1;
    this.masterVolume = 1;
    this.channelVolumes = { dialogue: 1, sfx: 1, ambience: 0.7, music: 0.65 };
    this.mood = "neutral";
    this.lastTime = 0;
    this.paused = false;
    this.disposed = false;
  }

  addTrack({ name, url, channel = "sfx", at = null, loop = false, volume = 1, temporary = false } = {}) {
    if (this.disposed) throw new Error("AudioDirector has been disposed.");
    if (!url) throw new Error("An audio URL or local file is required.");
    if (!Object.hasOwn(this.channelVolumes, channel)) throw new Error("Unknown audio channel: " + channel);
    const audio = new this.AudioClass(url);
    audio.preload = "auto";
    audio.loop = Boolean(loop);
    const id = "audio-" + this.nextId++;
    const track = {
      id, name: name || url.split("/").pop() || id, url, channel,
      at: Number.isFinite(at) ? Math.max(0, at) : null,
      loop: Boolean(loop), baseVolume: Number.isFinite(Number(volume)) ? Math.max(0, Math.min(1, Number(volume))) : 1,
      audio, fired: false, wasPlaying: false, temporary: Boolean(temporary), objectUrl: temporary ? url : null
    };
    audio.volume = this._volume(track);
    this.tracks.set(id, track);
    return this.describe(track);
  }

  addFile(file, options = {}) {
    if (!file || !String(file.type || "").startsWith("audio/")) throw new Error("Pilih file audio yang valid.");
    if (!Object.hasOwn(this.channelVolumes, options.channel || "sfx")) throw new Error("Unknown audio channel: " + options.channel);
    if (!this.URLApi?.createObjectURL) throw new Error("File URL is unavailable.");
    const url = this.URLApi.createObjectURL(file);
    try {
      return this.addTrack({ ...options, name: options.name || file.name, url, temporary: true });
    } catch (error) {
      this.URLApi.revokeObjectURL?.(url);
      throw error;
    }
  }

  describe(track) {
    return { id: track.id, name: track.name, channel: track.channel, at: track.at, loop: track.loop, temporary: track.temporary };
  }

  list() { return [...this.tracks.values()].map(track => this.describe(track)); }

  _volume(track) {
    const moodFactor = track.channel === "music" && this.mood === "tense" ? 0.85 : 1;
    return Math.max(0, Math.min(1, this.masterVolume * this.channelVolumes[track.channel] * track.baseVolume * moodFactor));
  }

  _refreshVolumes() {
    for (const track of this.tracks.values()) track.audio.volume = this._volume(track);
  }

  setMasterVolume(value) {
    this.masterVolume = Math.max(0, Math.min(1, Number(value) || 0));
    this._refreshVolumes();
  }

  setChannelVolume(channel, value) {
    if (!Object.hasOwn(this.channelVolumes, channel)) throw new Error("Unknown audio channel: " + channel);
    this.channelVolumes[channel] = Math.max(0, Math.min(1, Number(value) || 0));
    this._refreshVolumes();
  }

  setMood(mood) {
    this.mood = ["happy", "sad", "tense", "peaceful", "mysterious"].includes(mood) ? mood : "neutral";
    this._refreshVolumes();
  }

  async unlock() {
    const tracks = [...this.tracks.values()];
    for (const track of tracks) {
      const audio = track.audio;
      audio.muted = true;
      try {
        await audio.play();
        audio.pause();
        try { audio.currentTime = 0; } catch {}
        audio.muted = false;
      } catch (error) {
        audio.muted = false;
        throw error;
      }
    }
    return tracks.length;
  }

  async play(id, { restart = true } = {}) {
    const track = this.tracks.get(id);
    if (!track) throw new Error("Audio track not found: " + id);
    if (restart) {
      track.audio.pause();
      try { track.audio.currentTime = 0; } catch {}
    }
    track.audio.volume = this._volume(track);
    await track.audio.play();
    track.wasPlaying = false;
    track.fired = true;
    return this.describe(track);
  }

  pause() {
    this.paused = true;
    for (const track of this.tracks.values()) {
      track.wasPlaying = !track.audio.paused;
      track.audio.pause();
    }
  }

  resume() {
    this.paused = false;
    for (const track of this.tracks.values()) {
      if (!track.wasPlaying) continue;
      track.audio.play().then(() => {
        track.wasPlaying = false;
        track.audio.volume = this._volume(track);
      }).catch(error => {
        track.error = error?.message || "Playback resume failed";
      });
    }
  }

  stop(id) {
    const tracks = id ? [this.tracks.get(id)].filter(Boolean) : [...this.tracks.values()];
    for (const track of tracks) {
      track.audio.pause();
      try { track.audio.currentTime = 0; } catch {}
      track.wasPlaying = false;
      if (track.at !== null) track.fired = false;
    }
  }

  update(timeSeconds, { paused = false } = {}) {
    if (this.disposed) return;
    if (paused) {
      if (!this.paused) this.pause();
      return;
    }
    if (this.paused) this.resume();
    const time = Math.max(0, Number(timeSeconds) || 0);
    if (time + 0.05 < this.lastTime) {
      for (const track of this.tracks.values()) {
        if (track.at !== null && track.at >= time) {
          track.fired = false;
          track.audio.pause();
          try { track.audio.currentTime = 0; } catch {}
        }
      }
    }
    for (const track of this.tracks.values()) {
      if (track.at !== null && !track.fired && this.lastTime <= track.at && time >= track.at) {
        track.fired = true;
        this.play(track.id).catch(error => {
          track.fired = false;
          track.error = error?.message || "Playback failed";
        });
      }
    }
    this.lastTime = time;
  }

  remove(id) {
    const track = this.tracks.get(id);
    if (!track) return false;
    track.audio.pause();
    track.audio.removeAttribute?.("src");
    track.audio.load?.();
    if (track.objectUrl) this.URLApi?.revokeObjectURL?.(track.objectUrl);
    this.tracks.delete(id);
    return true;
  }

  exportManifest() {
    return [...this.tracks.values()].filter(track => !track.temporary).map(track => ({
      name: track.name, url: track.url, channel: track.channel, at: track.at,
      loop: track.loop, volume: track.baseVolume
    }));
  }

  dispose() {
    for (const id of [...this.tracks.keys()]) this.remove(id);
    this.disposed = true;
  }
}
