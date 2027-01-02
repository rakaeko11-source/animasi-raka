import test from "node:test";
import assert from "node:assert/strict";
import { sampleHumanoidPose, humanoidMotionOptions, normalizeMotionTime } from "../src/animation/puppet-humanoid-poses.js";

test("humanoid motion presets cover idle, walk, run, jump, wave and talk", () => {
  assert.deepEqual(humanoidMotionOptions().map(([id]) => id), ["idle", "walk", "run", "jump", "wave", "talk"]);
});

test("pose sampler returns finite additive transforms for all humanoid roles and modes", () => {
  const roles = ["torso", "head", "upperArmL", "upperArmR", "forearmL", "handR", "thighL", "shinR", "footL"];
  for (const mode of ["idle", "walk", "run", "jump", "wave", "talk"]) {
    for (const role of roles) {
      const pose = sampleHumanoidPose(role, mode, 0.73);
      assert.ok(Number.isFinite(pose.rotation), mode + " " + role + " rotation");
      assert.ok(Number.isFinite(pose.x), mode + " " + role + " x");
      assert.ok(Number.isFinite(pose.y), mode + " " + role + " y");
    }
  }
});

test("walk and run produce distinct leg cycles and arm counter-swing", () => {
  const walkLeg = sampleHumanoidPose("thighL", "walk", 0.2).rotation;
  const runLeg = sampleHumanoidPose("thighL", "run", 0.2).rotation;
  const walkArm = sampleHumanoidPose("upperArmL", "walk", 0.2).rotation;
  assert.notEqual(walkLeg, runLeg);
  assert.notEqual(walkLeg, walkArm);
});

test("jump lifts the torso and wave articulates the right forearm", () => {
  const jump = sampleHumanoidPose("torso", "jump", 0.4);
  const wave = sampleHumanoidPose("forearmR", "wave", 0.4);
  assert.ok(jump.y > 0);
  assert.notEqual(wave.rotation, 0);
});

test("talk adds subtle head and arm acting without translating the character", () => {
  const head = sampleHumanoidPose("head", "talk", 0.4);
  const arm = sampleHumanoidPose("upperArmR", "talk", 0.4);
  assert.notEqual(head.rotation, 0);
  assert.notEqual(arm.rotation, 0);
  assert.equal(head.x, 0);
});

test("motion time normalization clamps invalid and negative values", () => {
  assert.equal(normalizeMotionTime(-2), 0);
  assert.equal(normalizeMotionTime("bad"), 0);
  assert.equal(normalizeMotionTime(1.25), 1.25);
});
