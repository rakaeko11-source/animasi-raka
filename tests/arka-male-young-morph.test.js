import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { diagnoseMeshTopology } from "../src/characters/mesh-topology-diagnostics.js";

function parseObj(source) {
  const vertices = [];
  const faces = [];
  const indices = [];
  for (const line of source.split(/\r?\n/)) {
    if (line.startsWith("v ")) vertices.push(line.trim().split(/\s+/).slice(1,4).map(Number));
    else if (line.startsWith("f ")) faces.push(line.trim().split(/\s+/).slice(1));
  }
  return { vertices, faces, indices };
}

test("Arka young-male morph preserves HM08 body topology and changes only vertex positions", async () => {
  const baseText = await readFile(new URL("../assets/characters/humanoid-base-hm08.obj", import.meta.url), "utf8");
  const morphedText = await readFile(new URL("../assets/characters/arka-base-male-young.obj", import.meta.url), "utf8");
  const base = parseObj(baseText);
  const morphed = parseObj(morphedText);
  assert.equal(base.vertices.length, 13380);
  assert.equal(morphed.vertices.length, base.vertices.length);
  assert.equal(base.faces.length, 13378);
  assert.deepEqual(morphed.faces, base.faces);
  let changedVertices = 0;
  let maxDelta = 0;
  for (let i = 0; i < base.vertices.length; i++) {
    let vertexChanged = false;
    for (let axis = 0; axis < 3; axis++) {
      const delta = morphed.vertices[i][axis] - base.vertices[i][axis];
      assert.ok(Number.isFinite(delta));
      maxDelta = Math.max(maxDelta, Math.abs(delta));
      if (Math.abs(delta) > 1e-6) vertexChanged = true;
    }
    if (vertexChanged) changedVertices++;
  }
  assert.equal(changedVertices, 3585);
  assert.ok(maxDelta < 1, "morph deltas must remain within plausible source target bounds");\n  const topology = diagnoseMeshTopology({\n    attributes: { position: { count: morphed.vertices.length, itemSize: 3, array: new Float32Array(morphed.vertices.flat()) } },\n    index: { array: new Uint16Array(morphed.indices) }\n  }, { weldTolerance: 1e-7 });\n  assert.equal(topology.connectedSurfaceCount, 1);\n  assert.equal(topology.boundaryEdgeCount, 0);\n  assert.equal(topology.nonManifoldEdgeCount, 0);\n  assert.equal(topology.orientationConflictCount, 0);\n  assert.equal(topology.degenerateTriangleCount, 0);\n  assert.equal(topology.duplicateTriangleCount, 0);\n  assert.equal(topology.isClosedManifold, true);
});
