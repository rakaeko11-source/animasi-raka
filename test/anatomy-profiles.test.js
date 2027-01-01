import test from "node:test";
import assert from "node:assert/strict";
import { ANATOMY_PROFILES, getAnatomyProfile, validateAnatomyProfile } from "../src/characters/anatomy-profiles.js";

test("anatomy profiles cover distinct body plans without tying them to character names", () => {
  assert.deepEqual(Object.keys(ANATOMY_PROFILES), ["humanoid", "quadruped", "avian", "serpentine", "insectoid", "custom"]);
  assert.equal(getAnatomyProfile("humanoid").reference, "human");
  assert.equal(getAnatomyProfile("avian").required.includes("leftWing"), true);
  assert.equal(getAnatomyProfile("insectoid").required.length, 9);
});

test("custom anatomy requirements extend the base profile", () => {
  const profile = validateAnatomyProfile("humanoid", {
    required: ["jaw", "leftHand"],
    motionSet: ["dance"]
  });
  assert.equal(profile.required.includes("jaw"), true);
  assert.equal(profile.required.includes("hips"), true);
  assert.deepEqual(profile.motionSet, ["dance"]);
  assert.equal(Object.isFrozen(profile.required), true);
});

test("unknown anatomy profile is rejected", () => {
  assert.throws(() => validateAnatomyProfile("unicorn"), /Unknown anatomy profile/);
});
