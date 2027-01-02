import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { diagnoseMeshTopology } from "../src/characters/mesh-topology-diagnostics.js";

function parseObj(source) {
  const vertices = [];
  const faces = [];
  const indices = [];
  for (const line of source.split(/\\r?\\n/)) {
    if (line.startsWith("v ")) {
      vertices.push(line.trim().split(/\\s+/).slice(1, 4).map(Number));
    } else if (line.startsWith("f ")) {
      const face = line.trim().split(/\\s+/).slice(1);
      faces.push(face);
      const q = face.map(token => Number(token.split("/")[0]) - 1);
      assert.equal(q.length, 4);
      indices.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  return { vertices, faces, indices };
}

test("Arka young-male morph preserves HM08 topology and remains a closed manifold", async () => {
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
  assert.ok(maxDelta < 1, "morph deltas must remain within plausible source target bounds");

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
