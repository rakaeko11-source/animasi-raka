import test from "node:test";
import assert from "node:assert/strict";
import { SpeciesMotionController } from "../src/characters/species-motion.js";
import { CharacterController } from "../src/characters/character-system.js";

const definitions = {
  humanoid: ["hips","spine","head","leftUpperArm","rightUpperArm","leftUpperLeg","rightUpperLeg"],
  quadruped: ["root","spine","head","frontLeftUpper","frontRightUpper","rearLeftUpper","rearRightUpper","tail"],
  avian: ["root","spine","head","leftWing","rightWing","leftLeg","rightLeg","leftWingTip","rightWingTip","tail"],
  serpentine: ["root","bodyFront","bodyMid","bodyRear","head","tail","neck"],
  insectoid: ["root","thorax","head","frontLeftLeg","frontRightLeg","middleLeftLeg","middleRightLeg","rearLeftLeg","rearRightLeg","abdomen","leftAntenna","rightAntenna"]
};
function makeInstance(type) {
  const bones = definitions[type].map(name => ({
    name, isBone: true,
    rotation: { x: 0, y: 0, z: 0 }
  }));
  const resolved = Object.fromEntries(bones.map(bone => [bone.name, bone]));
  const root = { traverse(fn) { bones.forEach(fn); } };
  return { root, rigValidation: { rigType: type, resolved } };
}

test("procedural motion supports five anatomy families without character-specific names", () => {
  const actions = {
    humanoid: "run", quadruped: "gallop", avian: "flap",
    serpentine: "slither", insectoid: "crawl"
  };
  for (const [type, action] of Object.entries(actions)) {
    const instance = makeInstance(type);
    const motion = new SpeciesMotionController(instance);
    assert.equal(motion.supports(action), true, type);
    let animated = 0;
    for (let i = 0; i < 40; i++) animated = motion.update(1 / 60, { action }).animatedBones;
    assert.ok(animated > 0, type + " should animate mapped bones");
    assert.ok(Object.values(instance.rigValidation.resolved).some(b => Math.abs(b.rotation.x) + Math.abs(b.rotation.y) + Math.abs(b.rotation.z) > 0.001), type + " pose should change");
    motion.reset();
    for (const bone of Object.values(instance.rigValidation.resolved)) {
      assert.equal(bone.rotation.x, 0);
      assert.equal(bone.rotation.y, 0);
      assert.equal(bone.rotation.z, 0);
    }
  }
});

test("switching actions clears joint offsets from the previous action", () => {
  const instance = makeInstance("humanoid");
  const motion = new SpeciesMotionController(instance);
  const arm = instance.rigValidation.resolved.rightUpperArm;
  motion.update(1 / 60, { action: "wave" });
  for (let i = 0; i < 30; i++) motion.update(1 / 60, { action: "wave" });
  assert.ok(Math.abs(arm.rotation.z) > 0.1);
  for (let i = 0; i < 90; i++) motion.update(1 / 60, { action: "idle" });
  assert.ok(Math.abs(arm.rotation.z) < 1e-9);
});

test("species motion rejects actions from another anatomy family", () => {
  const motion = new SpeciesMotionController(makeInstance("avian"));
  assert.equal(motion.setAction("slither"), false);
  assert.equal(motion.update(1 / 60, { action: "slither" }).ok, false);
});

test("procedural gait can be disabled for externally animated assets", () => {
  const motion = new SpeciesMotionController(makeInstance("humanoid"));
  assert.equal(motion.supports("wave"), true);
  assert.equal(motion.supports("fly"), false);
});

test("CharacterController exposes and updates species locomotion without a baked clip", () => {
  const instance = makeInstance("quadruped");
  instance.speciesMotion = new SpeciesMotionController(instance);
  instance.animations = [];
  const controller = new CharacterController(instance, { capabilities: [], actions: {} });
  assert.equal(controller.supports("trot"), true);
  assert.equal(controller.play("trot"), true);
  for (let i = 0; i < 45; i++) controller.update(1 / 60);
  assert.equal(controller.state, "trot");
  assert.ok(Object.values(instance.rigValidation.resolved).some(b => Math.abs(b.rotation.x) > 0.001));
});
