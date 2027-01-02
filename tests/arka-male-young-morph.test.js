import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { diagnoseMeshTopology } from "../src/characters/mesh-topology-diagnostics.js";

function parseObj(source) {
  const vertices = [];
  const faces = [];
  const indices = [];
  for (const line of source.split(/\r?\n/)) {
    if (line.startsWith("v ")) {
      vertices.push(line.trim().split(/\s+/).slice(1, 4).map(Number));
    } else if (line.startsWith("f ")) {
      const face = line.trim().split(/\s+/).slice(1);
      faces.push(face);
      const q = face.map(token => Number(token.split("/")[0]) - 1);
      assert.equal(q.length, 4);
      indices.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  return { vertices, faces, indices };
}

test("Arka young-male morph reproduces official MakeHuman target and remains a closed manifold", async () => {
  const baseText = await readFile(new URL("../assets/characters/humanoid-base-hm08.obj", import.meta.url), "utf8");
  const morphedText = await readFile(new URL("../assets/characters/arka-base-male-young.obj", import.meta.url), "utf8");
  const targetText = await readFile(new URL("../assets/characters/morph-targets/universal-male-young-minmuscle-averageweight.target", import.meta.url), "utf8");
  const base = parseObj(baseText);
  const morphed = parseObj(morphedText);
  assert.equal(base.vertices.length, 13380);
  assert.equal(morphed.vertices.length, base.vertices.length);
  assert.equal(base.faces.length, 13378);
  assert.deepEqual(morphed.faces, base.faces);

  const target = new Map();
  for (const line of targetText.split(/\r?\n/)) {
    if (!/^\d+\s/.test(line)) continue;
    const [index, dx, dz, dy] = line.trim().split(/\s+/).map(Number);
    // Official MakeHuman parser preserves the three target vector values as x, y, z.
    target.set(index, [dx, dz, dy]);
  }
  for (const index of target.keys()) if (index >= base.vertices.length) target.delete(index);
  const targetChangedVertices = [...target.values()].filter(delta => delta.some(value => Math.abs(value) > 1e-6)).length;
  assert.equal(target.size, 3585, "the official target must contain exactly 3,585 body morph rows");
  assert.equal(targetChangedVertices, 3585, "the official target must modify 3,585 body vertices");

  let changedVertices = 0;
  for (let i = 0; i < base.vertices.length; i++) {
    const delta = target.get(i) || [0, 0, 0];
    const expected = base.vertices[i].map((value, axis) => value + delta[axis]);
    const t = (expected[1] + 8.1676) / 16.6590;
    const smooth = (a, b, value) => { const q = Math.max(0, Math.min(1, (value-a)/(b-a))); return q*q*(3-2*q); };
    const pelvis = smooth(0.43, 0.54, t) * (1 - smooth(0.66, 0.76, t));
    const legs = 1 - smooth(0.43, 0.56, t);
    const abdomen = smooth(0.51, 0.60, t) * (1 - smooth(0.72, 0.80, t));
    const posterior = smooth(0.44, 0.53, t) * (1 - smooth(0.66, 0.75, t));
    const upper = smooth(0.57, 0.88, t);
    expected[0] *= 1 - 0.13 * legs - 0.11 * pelvis;
    if (expected[2] < 0) expected[2] *= 1 - 0.19 * posterior;
    if (expected[2] > 0) expected[2] *= 1 - 0.14 * abdomen;
    if (Math.abs(expected[0]) < 1.35) expected[2] -= 0.38 * upper;
    let vertexChanged = false;
    for (let axis = 0; axis < 3; axis++) {
      const actual = morphed.vertices[i][axis];
      assert.ok(Number.isFinite(actual));
      assert.ok(Math.abs(actual - expected[axis]) < 0.000002,
        "vertex " + i + " axis " + axis + " must match morph and proportion correction");
      if (Math.abs(actual - base.vertices[i][axis]) > 1e-6) vertexChanged = true;
    }
    if (vertexChanged) changedVertices++;
  }
  assert.ok(changedVertices >= targetChangedVertices, "the final mesh must retain all official morph changes");

  const topology = diagnoseMeshTopology({
    attributes: {
      position: {
        count: morphed.vertices.length,
        itemSize: 3,
        array: new Float32Array(morphed.vertices.flat())
      }
    },
    index: { array: new Uint16Array(morphed.indices) }
  }, { weldTolerance: 1e-7 });

  assert.equal(topology.connectedSurfaceCount, 1);
  assert.equal(topology.boundaryEdgeCount, 0);
  assert.equal(topology.nonManifoldEdgeCount, 0);
  assert.equal(topology.orientationConflictCount, 0);
  assert.equal(topology.degenerateTriangleCount, 0);
  assert.equal(topology.duplicateTriangleCount, 0);
  assert.equal(topology.isClosedManifold, true);
});
