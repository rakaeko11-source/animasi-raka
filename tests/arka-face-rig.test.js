import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildArkaFaceMorphTargets, ARKA_FACE_LANDMARKS } from "../src/characters/arka-face-rig.js";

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
  const jaw = changedVertices(base, targets[2].positions, (x, y) => Math.abs(x) < 0.55 && y < 6.75 && y > 4.8);
  const inhale = changedVertices(base, targets[3].positions, (x, y) => Math.abs(x) < 1.6 && y > 3.7 && y < 5.8);

  assert.ok(left.count >= 100 && left.maxDisplacement < 0.12, JSON.stringify(left));
  assert.ok(right.count >= 100 && right.maxDisplacement < 0.12, JSON.stringify(right));
  assert.ok(jaw.count >= 500 && jaw.maxDisplacement < 0.25, JSON.stringify(jaw));
  assert.ok(inhale.count >= 300 && inhale.maxDisplacement < 0.04, JSON.stringify(inhale));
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
