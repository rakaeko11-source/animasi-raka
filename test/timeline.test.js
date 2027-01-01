import test from "node:test";
import assert from "node:assert/strict";
import { KeyframeTrack, AnimationSequence, TimelinePlayer } from "../src/animation/timeline.js";

test("keyframe track interpolates and clamps", () => {
  const track = new KeyframeTrack({
    target: "actor",
    path: "position.x",
    keyframes: [
      { time: 0, value: 0, easing: "linear" },
      { time: 2, value: 10, easing: "linear" }
    ]
  });
  assert.equal(track.sample(-1), 0);
  assert.equal(track.sample(1), 5);
  assert.equal(track.sample(3), 10);
});

test("timeline player applies tracks to registered targets", () => {
  const actor = { position: { x: 0 } };
  const sequence = new AnimationSequence({
    id: "walk-in",
    tracks: [{
      target: "actor",
      path: "position.x",
      keyframes: [{ time: 0, value: 0 }, { time: 2, value: 8 }]
    }]
  });
  const player = new TimelinePlayer(id => id === "actor" ? actor : null);
  player.play(sequence);
  for (let i = 0; i < 10; i++) player.update(0.1);
  assert.ok(Math.abs(actor.position.x - 4) < 1e-8);
  for (let i = 0; i < 10; i++) player.update(0.1);
  player.update(0.01);
  assert.ok(Math.abs(actor.position.x - 8) < 1e-8);
  assert.equal(player.playing, false);
});

test("invalid tracks and unresolved targets report errors", () => {
  assert.throws(() => new KeyframeTrack({
    target: "actor", path: "position.x",
    keyframes: [{ time: 0, value: 0 }, { time: 0, value: 2 }]
  }), /unique/);
  const track = new KeyframeTrack({
    target: "missing", path: "position.x",
    keyframes: [{ time: 0, value: 0 }, { time: 1, value: 1 }]
  });
  assert.equal(track.apply(0.5, () => null).reason, "target-not-found");
});
