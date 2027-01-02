import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildArkaFaceMorphTargets, ARKA_FACE_LANDMARKS } from "../src/characters/arka-face-rig.js";
import { buildArkaJawSkinAttributes, setArkaJawOpen } from "../src/characters/arka-jaw-rig.js";

function parsePositions(source) {
  const positions = [];
  for (const line of source.split(/\r?\n/)) {
    if (!line.startsWith("v ")) continue;
    const xyz = line.trim().split(/\s+/).slice(1, 4).map(Number);
    if (xyz.length === 3) positions.push(...xyz);
  }
  return Float32Array.from(positions);
}

function changedVertices(base, target, predicate = () => true) {
  let count = 0, maxDisplacement = 0;
  for (let i = 0; i < base.length; i += 3) {
    const p = [base[i], base[i + 1], base[i + 2]];
    const delta = Math.hypot(target[i] - p[0], target[i + 1] - p[1], target[i + 2] - p[2]);
    if (delta > 1e-6) {
      assert.ok(predicate(...p), "deformation escaped its intended anatomical region at vertex " + i / 3);
      count++;
      maxDisplacement = Math.max(maxDisplacement, delta);
    }
  }
  return { count, maxDisplacement };
}

test("Arka first-stage facial and breathing morphs are present and localized", async () => {
  const source = await readFile(new URL("../assets/characters/arka-base-male-young.obj", import.meta.url), "utf8");
  const base = parsePositions(source);
  const targets = buildArkaFaceMorphTargets(base);
  assert.deepEqual(targets.map(target => target.name), ["blinkLeft", "blinkRight", "jawOpen", "inhale"]);
  assert.equal(base.length / 3, 13380);

  const left = changedVertices(base, targets[0].positions, (x, y) => x < 0 && y > 6.8 && y < 7.5);
  const right = changedVertices(base, targets[1].positions, (x, y) => x > 0 && y > 6.8 && y < 7.5);
  const jaw = changedVertices(base, targets[2].positions);
  const inhale = changedVertices(base, targets[3].positions, (x, y) => Math.abs(x) < 1.7 && y > 3.7 && y < 5.8);

  assert.ok(left.count >= 250 && left.maxDisplacement < 0.12, JSON.stringify(left));
  assert.ok(right.count >= 250 && right.maxDisplacement < 0.12, JSON.stringify(right));
  assert.equal(jaw.count, 0, "jawOpen morph must not compete with mandibular skinning");
  assert.ok(inhale.count >= 300 && inhale.maxDisplacement > 0.05 && inhale.maxDisplacement < 0.15, JSON.stringify(inhale));

  const eyeDirection = (base, target, centerY, side) => {
    let upper = 0, lower = 0, upperCount = 0, lowerCount = 0;
    for (let i = 0; i < base.length; i += 3) {
      const x = base[i], y = base[i + 1], dz = target[i + 1] - y;
      if (side === "left" ? x >= 0 : x <= 0) continue;
      if (Math.abs(x) > 0.50 || y < 7.15 || y > 7.42) continue;
      if (y >= centerY) { upper += dz; upperCount++; }
      else { lower += dz; lowerCount++; }
    }
    return { upper: upper / upperCount, lower: lower / lowerCount };
  };
  const leftClosure = eyeDirection(base, targets[0].positions, ARKA_FACE_LANDMARKS.leftEye.y, "left");
  const rightClosure = eyeDirection(base, targets[1].positions, ARKA_FACE_LANDMARKS.rightEye.y, "right");
  assert.ok(leftClosure.upper < 0 && leftClosure.lower > 0, JSON.stringify(leftClosure));
  assert.ok(rightClosure.upper < 0 && rightClosure.lower > 0, JSON.stringify(rightClosure));


});

test("Arka face landmarks are explicit and symmetric for eye controls", () => {
  assert.equal(ARKA_FACE_LANDMARKS.leftEye.x, -ARKA_FACE_LANDMARKS.rightEye.x);
  assert.equal(ARKA_FACE_LANDMARKS.leftEye.y, ARKA_FACE_LANDMARKS.rightEye.y);
  assert.equal(ARKA_FACE_LANDMARKS.leftEye.z, ARKA_FACE_LANDMARKS.rightEye.z);
  assert.ok(ARKA_FACE_LANDMARKS.jaw.y < ARKA_FACE_LANDMARKS.mouth.y);
});

test("Arka morph builder rejects invalid geometry data", () => {
  assert.throws(() => buildArkaFaceMorphTargets([0, 1]), /flat xyz/);
  assert.throws(() => buildArkaFaceMorphTargets([0, 1, NaN, 0, 0, 0, 0, 0, 0]), /Non-finite/);
});


test("Arka mandible skin weights are valid and localized", async () => {
  const source = await readFile(new URL("../assets/characters/arka-base-male-young.obj", import.meta.url), "utf8");
  const base = parsePositions(source);
  const rig = buildArkaJawSkinAttributes(base);
  assert.equal(rig.skinIndex.length, base.length / 3 * 4);
  assert.equal(rig.skinWeight.length, base.length / 3 * 4);
  assert.ok(rig.weightedVertices > 200, "mandible has too few weighted vertices");
  for (let i = 0; i < rig.skinWeight.length; i += 4) {
    const sum = rig.skinWeight[i] + rig.skinWeight[i + 1] + rig.skinWeight[i + 2] + rig.skinWeight[i + 3];
    assert.ok(Math.abs(sum - 1) < 1e-6, "skin weights must normalize to one");
    assert.ok(rig.skinWeight[i + 1] >= 0 && rig.skinWeight[i + 1] <= 1);
  }
});

test("Arka jaw control clamps and rotates the mandibular hinge", () => {
  const bone = { isBone: true, rotation: { set(x, y, z) { this.x=x;this.y=y;this.z=z; } }, updateMatrix() {} };
  assert.equal(setArkaJawOpen(bone, 0.5), 0.5);
  assert.ok(Math.abs(bone.rotation.x - 0.24) < 1e-9);
  assert.equal(setArkaJawOpen(bone, 4), 1);
  assert.ok(Math.abs(bone.rotation.x - 0.48) < 1e-9);
});

test("Arka jaw weights stay on the lower anterior mandible", () => {
  const positions = [
    0, 6.45, 1.15,  // anterior chin: jaw driven
    0, 6.76, 1.18,  // upper lip: fixed
    0, 6.45, 0.50,  // posterior neck: fixed
    0.82, 6.45, 1.15 // lateral cheek: fixed
  ];
  const rig = buildArkaJawSkinAttributes(positions);
  const weights = Array.from({length: 4}, (_, i) => rig.skinWeight[i * 4 + 1]);
  assert.ok(weights[0] > 0.9, "anterior mandible should follow the jaw");
  assert.equal(weights[1], 0, "upper lip must remain fixed");
  assert.equal(weights[2], 0, "posterior neck must remain fixed");
  assert.equal(weights[3], 0, "lateral cheek must remain fixed");
  assert.deepEqual(rig.pivot, {x: 0, y: 6.80, z: 0.82});
});
