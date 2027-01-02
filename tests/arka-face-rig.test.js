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
  const jaw = changedVertices(base, targets[2].positions, (x, y) => Math.abs(x) < 0.89 && y < 6.655 && y > 5.78);
  const inhale = changedVertices(base, targets[3].positions, (x, y) => Math.abs(x) < 1.7 && y > 3.7 && y < 5.8);

  assert.ok(left.count >= 250 && left.maxDisplacement < 0.12, JSON.stringify(left));
  assert.ok(right.count >= 250 && right.maxDisplacement < 0.12, JSON.stringify(right));
  assert.ok(jaw.count >= 200 && jaw.maxDisplacement < 0.45, JSON.stringify(jaw));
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

  let upperLipMovement = 0, lowerJawDown = 0, lowerJawCount = 0;
  for (let i = 0; i < base.length; i += 3) {
    const y = base[i + 1], dy = targets[2].positions[i + 1] - y;
    if (y > ARKA_FACE_LANDMARKS.mouth.y + 0.03 && y < 6.9 && Math.abs(base[i]) < 0.45) {
      upperLipMovement = Math.max(upperLipMovement, Math.abs(dy));
    }
    if (y > 6.0 && y < ARKA_FACE_LANDMARKS.mouth.y - 0.03 && Math.abs(base[i]) < 0.45 && dy < 0) {
      lowerJawDown += dy; lowerJawCount++;
    }
  }
  assert.ok(upperLipMovement < 1e-6, "upper lip moved during jaw opening");
  assert.ok(lowerJawCount >= 100 && lowerJawDown / lowerJawCount < -0.015, "lower jaw did not move down");

  // Regression: the lower lip must follow the mandible rotation, not receive
  // an independent downward offset that stretches or detaches it.
  const clamp01 = value => Math.max(0, Math.min(1, value));
  const smooth01 = value => { const t = clamp01(value); return t * t * (3 - 2 * t); };
  const jawPivot = ARKA_FACE_LANDMARKS.jaw;
  const mouth = ARKA_FACE_LANDMARKS.mouth;
  let maxRotationResidual = 0, checkedJawVertices = 0;
  for (let i = 0; i < base.length; i += 3) {
    const x = base[i], y = base[i + 1], z = base[i + 2];
    const belowUpperLip = smooth01((6.655 - y) / 0.045);
    const lowerBoundary = smooth01((y - 5.78) / 0.22);
    const lateral = 1 - smooth01((Math.abs(x) - 0.66) / 0.22);
    const anterior = smooth01((z - 0.08) / 0.28);
    const weight = belowUpperLip * lowerBoundary * lateral * anterior;
    if (weight < 0.01) continue;
    const angle = 0.52 * weight;
    const dy = y - jawPivot.y, dz = z - jawPivot.z;
    const expectedY = jawPivot.y + dy * Math.cos(angle) - dz * Math.sin(angle);
    const expectedZ = jawPivot.z + dy * Math.sin(angle) + dz * Math.cos(angle);
    const actual = targets[2].positions;
    maxRotationResidual = Math.max(
      maxRotationResidual,
      Math.abs(actual[i + 1] - expectedY),
      Math.abs(actual[i + 2] - expectedZ)
    );
    checkedJawVertices++;
  }
  assert.ok(checkedJawVertices >= 200, "jaw rotation region was not exercised");
  assert.ok(maxRotationResidual < 1e-6, "lower lip/mandible has an extra non-rotational pull");

  let lowerLipDrop = 0, chinDrop = 0;
  for (let i = 0; i < base.length; i += 3) {
    const x = base[i], y = base[i + 1], z = base[i + 2];
    const dy = targets[2].positions[i + 1] - y;
    if (Math.abs(x) < 0.30 && y > 6.48 && y < 6.62 && z > 0.90) lowerLipDrop = Math.max(lowerLipDrop, -dy);
    if (Math.abs(x) < 0.30 && y > 6.05 && y < 6.35 && z > 0.85) chinDrop = Math.max(chinDrop, -dy);
  }
  assert.ok(lowerLipDrop > 0.04, "lower lip is not following the jaw rotation");
  assert.ok(chinDrop > 0.08, "chin/mandible does not rotate visibly");
  let lateralJawDrop = 0, lateralJawVertices = 0;
  for (let i = 0; i < base.length; i += 3) {
    const x = base[i], y = base[i + 1], z = base[i + 2];
    const dy = targets[2].positions[i + 1] - y;
    if (Math.abs(x) > 0.35 && Math.abs(x) < 0.62 && y > 6.0 && y < 6.55 && z > 0.15) {
      lateralJawVertices++;
      lateralJawDrop = Math.max(lateralJawDrop, -dy);
    }
  }
  assert.ok(lateralJawVertices >= 50, "lateral jaw region was not sampled");
  assert.ok(lateralJawDrop > 0.06, "lateral mandible does not follow jaw rotation");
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
