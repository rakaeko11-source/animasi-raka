import test from "node:test";
import assert from "node:assert/strict";
import { AudioDirector } from "../src/audio/audio-director.js";

class FakeAudio {
  constructor(src) { this.src = src; this.volume = 1; this.loop = false; this.currentTime = 0; this.paused = true; this.playCount = 0; }
  play() { this.paused = false; this.playCount++; return Promise.resolve(); }
  pause() { this.paused = true; }
  load() {}
  removeAttribute() {}
}

test("registers channels and computes bounded mixer volume", () => {
  const director = new AudioDirector({ AudioClass: FakeAudio });
  const track = director.addTrack({ url: "./assets/audio/theme.mp3", channel: "music", volume: 0.5 });
  assert.equal(track.channel, "music");
  director.setMasterVolume(0.5);
  assert.equal(director.tracks.get(track.id).audio.volume, 0.1625);
  director.setMood("tense");
  assert.equal(director.tracks.get(track.id).audio.volume, 0.138125);
});

test("timeline cues fire once when crossing their scheduled time and reset on rewind", async () => {
  const director = new AudioDirector({ AudioClass: FakeAudio });
  const cue = director.addTrack({ url: "step.mp3", channel: "sfx", at: 2 });
  director.update(1);
  director.update(2.1);
  await Promise.resolve();
  const audio = director.tracks.get(cue.id).audio;
  assert.equal(audio.playCount, 1);
  director.update(3);
  assert.equal(audio.playCount, 1);
  director.update(0);
  director.update(2.1);
  await Promise.resolve();
  assert.equal(audio.playCount, 2);
});

test("unlock primes audio elements for mobile playback", async () => {
  const director = new AudioDirector({ AudioClass: FakeAudio });
  director.addTrack({ url: "ambience.mp3", channel: "ambience" });
  assert.equal(await director.unlock(), 1);
  const audio = [...director.tracks.values()][0].audio;
  assert.equal(audio.paused, true);
  assert.equal(audio.muted, false);
});

test("pause freezes playback, resume and stop behave, temporary files revoke URLs", async () => {
  const revoked = [];
  const URLApi = { createObjectURL: file => "blob:" + file.name, revokeObjectURL: url => revoked.push(url) };
  const director = new AudioDirector({ AudioClass: FakeAudio, URLApi });
  const track = director.addTrack({ url: "music.mp3", channel: "music", loop: true });
  await director.play(track.id);
  director.pause();
  assert.equal(director.tracks.get(track.id).audio.paused, true);
  director.resume();
  director.stop(track.id);
  assert.equal(director.tracks.get(track.id).audio.currentTime, 0);
  const local = director.addFile({ name: "voice.mp3", type: "audio/mpeg" }, { channel: "dialogue" });
  assert.equal(director.remove(local.id), true);
  assert.deepEqual(revoked, ["blob:voice.mp3"]);
  director.dispose();
});


test("pause and resume restore only tracks that were playing", async () => {
  const director = new AudioDirector({ AudioClass: FakeAudio });
  const playing = director.addTrack({ url: "music.mp3", channel: "music" });
  const stopped = director.addTrack({ url: "later.mp3", channel: "sfx" });
  await director.play(playing.id);
  director.pause();
  assert.equal(director.tracks.get(playing.id).audio.paused, true);
  assert.equal(director.tracks.get(stopped.id).audio.playCount, 0);
  director.resume();
  await Promise.resolve();
  assert.equal(director.tracks.get(playing.id).audio.paused, false);
  assert.equal(director.tracks.get(playing.id).audio.playCount, 2);
  assert.equal(director.tracks.get(stopped.id).audio.playCount, 0);
});

test("invalid audio channel does not leak a temporary object URL", () => {
  const revoked = [];
  const URLApi = { createObjectURL: file => "blob:" + file.name, revokeObjectURL: url => revoked.push(url) };
  const director = new AudioDirector({ AudioClass: FakeAudio, URLApi });
  assert.throws(() => director.addFile({ name: "bad.mp3", type: "audio/mpeg" }, { channel: "unknown" }), /Unknown audio channel/);
  assert.deepEqual(revoked, []);
});
