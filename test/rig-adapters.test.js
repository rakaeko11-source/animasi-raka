import test from "node:test";
import assert from "node:assert/strict";
import { RigAdapterRegistry } from "../src/characters/rig-adapters.js";

function skeleton(names) {
  const nodes = names.map(name => ({ name, isBone: true }));
  return { traverse(fn) { nodes.forEach(fn); } };
}

test("registry exposes multiple anatomy adapters", () => {
  const registry = new RigAdapterRegistry();
  for (const type of ["humanoid", "quadruped", "avian", "serpentine", "insectoid", "custom"]) {
    assert.ok(registry.get(type), type + " adapter should exist");
  }
});

test("avian adapter resolves winged biped anatomy", () => {
  const registry = new RigAdapterRegistry();
  const report = registry.inspect("avian", skeleton([
    "root", "spine", "head", "leftWing", "rightWing", "leftLeg", "rightLeg"
  ]));
  assert.equal(report.valid, true);
  assert.equal(report.anatomy.reference, "bird");
  assert.deepEqual(report.missing, []);
});

test("serpentine and insectoid adapters report missing required bones", () => {
  const registry = new RigAdapterRegistry();
  const serpent = registry.inspect("serpentine", skeleton(["root", "bodyFront", "head"]));
  const insect = registry.inspect("insectoid", skeleton(["root", "thorax", "head"]));
  assert.equal(serpent.valid, false);
  assert.ok(serpent.missing.includes("bodyMid"));
  assert.equal(insect.valid, false);
  assert.ok(insect.missing.includes("rearRightLeg"));
});

test("quadruped adapter accepts a four-limbed skeleton", () => {
  const registry = new RigAdapterRegistry();
  const report = registry.inspect("quadruped", skeleton([
    "root", "spine", "head", "frontLeftUpperLeg", "frontRightUpperLeg", "rearLeftUpperLeg", "rearRightUpperLeg"
  ]));
  assert.equal(report.valid, true);
  assert.equal(report.anatomy.reference, "mammal");
});


test("humanoid lower-arm and lower-leg bones remain optional", () => {
  const registry = new RigAdapterRegistry();
  const report = registry.inspect("humanoid", skeleton([
    "Hips", "Spine", "Head", "LeftArm", "RightArm", "LeftUpLeg", "RightUpLeg"
  ]));
  assert.equal(report.valid, true);
  assert.deepEqual(report.missing, []);
  assert.ok(report.optionalMissing.includes("leftLowerArm"));
  assert.ok(report.optionalMissing.includes("leftLowerLeg"));
});

test("adapter does not map one short bone name to several semantic bones", () => {
  const registry = new RigAdapterRegistry();
  const report = registry.inspect("humanoid", skeleton([
    "Hips", "Spine", "Head", "LeftArm", "RightArm", "LeftUpLeg", "RightUpLeg", "Arm"
  ]));
  assert.equal(report.resolved.leftUpperArm.name, "LeftArm");
  assert.equal(report.resolved.rightUpperArm.name, "RightArm");
});


test("serpentine and insectoid adapters accept complete anatomy maps", () => {
  const registry = new RigAdapterRegistry();
  const serpent = registry.inspect("serpentine", skeleton([
    "root", "bodyFront", "bodyMid", "bodyRear", "head"
  ]));
  const insect = registry.inspect("insectoid", skeleton([
    "root", "thorax", "head", "frontLeftLeg", "frontRightLeg",
    "middleLeftLeg", "middleRightLeg", "rearLeftLeg", "rearRightLeg"
  ]));
  assert.equal(serpent.valid, true);
  assert.equal(insect.valid, true);
  assert.deepEqual(serpent.missing, []);
  assert.deepEqual(insect.missing, []);
});
