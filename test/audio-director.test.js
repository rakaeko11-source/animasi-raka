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
