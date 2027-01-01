import test from "node:test";
import assert from "node:assert/strict";
import { CharacterRigController } from "../src/characters/rig-controller.js";

function makeBone(name) {
  return {
    name, isBone: true,
    rotation: { x: 0, y: 0, z: 0 },
    quaternion: { value: name, clone() { return { value: this.value, copy(other) { this.value = other.value; } }; } },
    updateMatrix() {}
  };
}

function makeInstance() {
  const head = makeBone("mixamorigHead");
  const arm = makeBone("mixamorigLeftArm");
  const mesh = {
    uuid: "face-1",
    morphTargetDictionary: { mouthSmile: 0, eyeBlinkLeft: 1, eyeBlinkRight: 2 },
    morphTargetInfluences: [0, 0, 0]
  };
  const nodes = [head, arm, mesh];
  return {
    rigValidation: { rigType: "humanoid" },
    root: { traverse(callback) { nodes.forEach(callback); } },
    nodes
  };
}

test("discovers semantic humanoid bones and rotates a resolved bone", () => {
  const instance = makeInstance();
  const rig = new CharacterRigController(instance);
  assert.equal(rig.report().boneCount, 2);
  assert.equal(rig.setBoneRotation("head", { y: 0.5 }).ok, true);
  assert.equal(instance.nodes[0].rotation.y, 0.5);
  assert.equal(rig.setBoneRotation("tail", { y: 1 }).reason, "bone-not-found");
});

test("applies facial morph expressions and resets previous expression", () => {
  const rig = new CharacterRigController(makeInstance());
  const happy = rig.setExpression("happy", 0.8);
  assert.equal(happy.ok, true);
  const instance = rig.instance;
  assert.equal(instance.nodes[2].morphTargetInfluences[0], 0.8);
  const blink = rig.setExpression("blink", 1);
  assert.equal(blink.ok, true);
  assert.equal(instance.nodes[2].morphTargetInfluences[0], 0);
  assert.equal(instance.nodes[2].morphTargetInfluences[1], 1);
  assert.equal(rig.setExpression("neutral").ok, true);
  assert.deepEqual(instance.nodes[2].morphTargetInfluences, [0, 0, 0]);
});

test("reports missing facial morph targets instead of claiming an expression worked", () => {
  const rig = new CharacterRigController({
    rigValidation: { rigType: "humanoid" },
    root: { traverse(callback) { callback(makeBone("Head")); } }
  });
  const result = rig.setExpression("happy");
  assert.equal(result.ok, false);
  assert.equal(result.reason, "morph-targets-not-found");
});


test("uses semantic bones resolved by the anatomy adapter", () => {
  const hips = makeBone("pelvis_custom");
  const head = makeBone("skull_custom");
  const rig = new CharacterRigController({
    rigValidation: { rigType: "custom", resolved: { hips, head } },
    root: { traverse(callback) { callback(hips); callback(head); } }
  });
  assert.equal(rig.setBoneRotation("hips", { y: 0.25 }).ok, true);
  assert.equal(hips.rotation.y, 0.25);
  assert.equal(rig.setBoneRotation("head", { x: 0.2 }).ok, true);
  assert.equal(head.rotation.x, 0.2);
});
