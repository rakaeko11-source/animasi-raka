import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { diagnoseMeshTopology } from "../src/characters/mesh-topology-diagnostics.js";

test("HM08 extracted body asset contains only connected quad body topology", async () => {
  const source = await readFile(new URL("../assets/characters/humanoid-base-hm08.obj", import.meta.url), "utf8");
  const positions = [];
  const indices = [];
  let group = "";
  let faceCount = 0;
  for (const line of source.split(/\\r?\\n/)) {
    if (line.startsWith("v ")) positions.push(...line.slice(2).trim().split(/\\s+/).map(Number));
    else if (line.startsWith("g ")) group = line.slice(2).trim();
    else if (line.startsWith("f ") && group === "body") {
      const face = line.slice(2).trim().split(/\\s+/).map(token => Number(token.split("/")[0]) - 1);
      assert.equal(face.length, 4, "body faces must remain quads");
      indices.push(face[0], face[1], face[2], face[0], face[2], face[3]);
      faceCount++;
    } else if (line.startsWith("o ") && !line.includes("humanoid_body_hm08")) {
      assert.fail("unexpected object in body-only asset");
    }
  }
  assert.equal(positions.length / 3, 13380);
  assert.equal(faceCount, 13378);
  const result = diagnoseMeshTopology({
    attributes: { position: { count: positions.length / 3, itemSize: 3, array: new Float32Array(positions) } },
    index: { array: new Uint16Array(indices) }
  }, { weldTolerance: 1e-7 });
  assert.equal(result.connectedSurfaceCount, 1);
  assert.equal(result.boundaryEdgeCount, 0);
  assert.equal(result.nonManifoldEdgeCount, 0);
  assert.equal(result.orientationConflictCount, 0);
  assert.equal(result.degenerateTriangleCount, 0);
  assert.equal(result.duplicateTriangleCount, 0);
  assert.equal(result.isClosedManifold, true);
});
