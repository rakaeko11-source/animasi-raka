/**
 * Lightweight keyframe timeline for Three.js Object3D properties.
 * Tracks animate numeric dotted paths (e.g. position.x, rotation.y, visible is not numeric).
 * The caller supplies target resolution; this module has no global scene dependency.
 */
const EASING = Object.freeze({
  linear: t => t,
  easeIn: t => t * t,
  easeOut: t => 1 - (1 - t) * (1 - t),
  easeInOut: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
});

function readPath(target, path) {
  return path.split(".").reduce((value, key) => value?.[key], target);
}
function writePath(target, path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  const parent = keys.reduce((node, key) => node?.[key], target);
  if (!parent || typeof parent[last] !== "number") return false;
  parent[last] = value;
  return true;
}
function validateFrames(frames) {
  if (!Array.isArray(frames) || frames.length < 2) throw new Error("A track needs at least two keyframes.");
  const sorted = frames.map(frame => ({ time: Number(frame.time), value: Number(frame.value), easing: frame.easing || "linear" }))
    .sort((a, b) => a.time - b.time);
  if (sorted.some(frame => !Number.isFinite(frame.time) || frame.time < 0 || !Number.isFinite(frame.value))) {
    throw new Error("Keyframe times and values must be finite; time cannot be negative.");
  }
  if (new Set(sorted.map(frame => frame.time)).size !== sorted.length) throw new Error("Keyframe times must be unique per track.");
  for (const frame of sorted) if (!EASING[frame.easing]) throw new Error("Unknown easing: " + frame.easing);
  return Object.freeze(sorted.map(Object.freeze));
}

export class KeyframeTrack {
  constructor({ target, path, keyframes }) {
    if (!target || typeof target !== "string") throw new Error("Track target id is required.");
    if (!path || typeof path !== "string") throw new Error("Track property path is required.");
    this.target = target;
    this.path = path;
    this.keyframes = validateFrames(keyframes);
    this.duration = this.keyframes[this.keyframes.length - 1].time;
  }

  sample(time) {
    const frames = this.keyframes;
    if (time <= frames[0].time) return frames[0].value;
    if (time >= this.duration) return frames[frames.length - 1].value;
    let index = 0;
    while (index < frames.length - 1 && time > frames[index + 1].time) index++;
    const a = frames[index], b = frames[index + 1];
    const raw = (time - a.time) / (b.time - a.time);
    const t = EASING[a.easing](Math.max(0, Math.min(1, raw)));
    return a.value + (b.value - a.value) * t;
  }

  apply(time, resolveTarget) {
    const object = resolveTarget(this.target);
    if (!object) return { ok: false, reason: "target-not-found", target: this.target };
    const current = readPath(object, this.path);
    if (typeof current !== "number") return { ok: false, reason: "property-not-numeric", path: this.path };
    return { ok: writePath(object, this.path, this.sample(time)), target: this.target, path: this.path };
  }
}

export class AnimationSequence {
  constructor({ id, name = id, tracks = [], duration = null }) {
    if (!id || !/^[a-z0-9][a-z0-9-_]*$/.test(id)) throw new Error("Sequence needs a stable lowercase id.");
    this.id = id;
    this.name = name;
    this.tracks = tracks.map(track => track instanceof KeyframeTrack ? track : new KeyframeTrack(track));
    const trackDuration = Math.max(0, ...this.tracks.map(track => track.duration));
    this.duration = duration == null ? trackDuration : Number(duration);
    if (!Number.isFinite(this.duration) || this.duration < trackDuration) throw new Error("Sequence duration cannot be shorter than its tracks.");
    Object.freeze(this.tracks);
  }

  apply(time, resolveTarget) {
    const t = Math.max(0, Math.min(this.duration, Number(time) || 0));
    return this.tracks.map(track => track.apply(t, resolveTarget));
  }
}

export class TimelinePlayer {
  constructor(resolveTarget) {
    if (typeof resolveTarget !== "function") throw new Error("TimelinePlayer requires resolveTarget(id).");
    this.resolveTarget = resolveTarget;
    this.sequence = null;
    this.time = 0;
    this.playing = false;
    this.loop = false;
    this.speed = 1;
    this.onComplete = null;
  }

  play(sequence, { from = 0, speed = 1, loop = false, onComplete = null } = {}) {
    if (!(sequence instanceof AnimationSequence)) throw new Error("A valid AnimationSequence is required.");
    if (!Number.isFinite(speed) || speed <= 0) throw new Error("Playback speed must be greater than zero.");
    this.sequence = sequence;
    this.time = Math.max(0, Math.min(sequence.duration, from));
    this.speed = speed;
    this.loop = Boolean(loop);
    this.onComplete = typeof onComplete === "function" ? onComplete : null;
    this.playing = true;
    this.sequence.apply(this.time, this.resolveTarget);
    return this;
  }

  seek(seconds) {
    if (!this.sequence) return false;
    this.time = Math.max(0, Math.min(this.sequence.duration, Number(seconds) || 0));
    this.sequence.apply(this.time, this.resolveTarget);
    return true;
  }

  update(deltaSeconds) {
    if (!this.playing || !this.sequence) return;
    const delta = Math.max(0, Math.min(Number(deltaSeconds) || 0, 0.1)) * this.speed;
    const next = this.time + delta;
    if (next >= this.sequence.duration) {
      if (this.loop && this.sequence.duration > 0) this.time = next % this.sequence.duration;
      else {
        this.time = this.sequence.duration;
        this.playing = false;
      }
    } else this.time = next;
    this.sequence.apply(this.time, this.resolveTarget);
    if (!this.playing) this.onComplete?.(this.sequence);
  }

  pause() { this.playing = false; }
  resume() { if (this.sequence && this.time < this.sequence.duration) this.playing = true; }
  stop({ reset = false } = {}) { this.playing = false; if (reset) this.seek(0); }
}
