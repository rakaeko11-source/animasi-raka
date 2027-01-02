import test from "node:test";
import assert from "node:assert/strict";
import { diagnoseMeshTopology } from "../src/characters/mesh-topology-diagnostics.js";

function geometry(positions, indices = null) {
  const attribute = { count: positions.length / 3, itemSize: 3, array: new Float32Array(positions) };
  return { attributes: { position: attribute }, index: indices ? { array: new Uint16Array(indices) } : null };
}

const tetraPositions = [
  0,0,0, 1,0,0, 0,1,0, 0,0,1
];
// Four consistently connected faces; edge incidence is two for every edge.
const tetraFaces = [0,2,1, 0,1,3, 1,2,3, 2,0,3];

test("recognizes a closed tetrahedral surface as one closed manifold", () => {
  const result = diagnoseMeshTopology(geometry(tetraPositions, tetraFaces));
  assert.equal(result.connectedSurfaceCount, 1);
  assert.equal(result.boundaryEdgeCount, 0);
  assert.equal(result.nonManifoldEdgeCount, 0);
  assert.equal(result.degenerateTriangleCount, 0);
  assert.equal(result.duplicateTriangleCount, 0);
  assert.equal(result.isClosedManifold, true);
});

test("detects open boundaries and does not certify a single triangle", () => {
  const result = diagnoseMeshTopology(geometry([0,0,0, 1,0,0, 0,1,0], [0,1,2]));
  assert.equal(result.boundaryEdgeCount, 3);
  assert.equal(result.isClosedManifold, false);
});

test("detects disconnected surface islands", () => {
  const positions = [...tetraPositions, 3,0,0, 4,0,0, 3,1,0, 3,0,1];
  const indices = [...tetraFaces, ...tetraFaces.map(index => index + 4)];
  const result = diagnoseMeshTopology(geometry(positions, indices));
  assert.equal(result.connectedSurfaceCount, 2);
  assert.equal(result.isClosedManifold, false);
});

test("welds coincident seam vertices for topology analysis without modifying source geometry", () => {
  const result = diagnoseMeshTopology(geometry([
    0,0,0, 1,0,0, 0,1,0,
    1,0,0, 1,1,0, 0,1,0
  ]));
  assert.equal(result.sourceVertexCount, 6);
  assert.equal(result.weldedVertexCount, 4);
  assert.equal(result.boundaryEdgeCount, 4);
  assert.equal(result.connectedSurfaceCount, 1);
});

test("detects non-manifold edges shared by more than two faces", () => {
  const result = diagnoseMeshTopology(geometry([
    0,0,0, 1,0,0, 0,1,0, 0,-1,0, 0,0,1
  ], [0,1,2, 1,0,3, 0,1,4]));
  assert.equal(result.nonManifoldEdgeCount, 1);
  assert.equal(result.isClosedManifold, false);
});

test("detects degenerate triangles", () => {
  const result = diagnoseMeshTopology(geometry([
    0,0,0, 1,0,0, 0,1,0, 1,0,0
  ], [0,1,2, 0,1,3]));
  assert.equal(result.degenerateTriangleCount, 1);
  assert.equal(result.duplicateTriangleCount, 0);
  assert.equal(result.isClosedManifold, false);
});

test("detects duplicate triangles independently", () => {
  const result = diagnoseMeshTopology(geometry([
    0,0,0, 1,0,0, 0,1,0,
    0,0,0, 1,0,0, 0,1,0
  ]));
  assert.equal(result.degenerateTriangleCount, 0);
  assert.equal(result.duplicateTriangleCount, 1);
  assert.equal(result.isClosedManifold, false);
});


test("welds vertices across neighboring spatial hash cells when within tolerance", () => {
  const result = diagnoseMeshTopology(geometry([
    0.99,0,0, 3,0,0, 0,3,0,
    1.01,0,0, 3,3,0, 0,3,0
  ]), { weldTolerance: 1 });
  assert.equal(result.weldedVertexCount, 4);
  assert.equal(result.connectedSurfaceCount, 1);
});

test("detects inconsistent shared-edge orientation", () => {
  const result = diagnoseMeshTopology(geometry(tetraPositions, [0,2,1, 0,1,3, 1,2,3, 2,3,0]));
  assert.ok(result.orientationConflictCount > 0);
  assert.equal(result.isClosedManifold, false);
});

test("rejects invalid indices, malformed triangle lists and non-finite vertices", () => {
  assert.throws(() => diagnoseMeshTopology(geometry([0,0,0, 1,0,0, 0,1,0], [0,1,9])), /missing vertex/);
  assert.throws(() => diagnoseMeshTopology(geometry([0,0,0, 1,0,0, 0,1,0], [0,1])), /divisible by three/);
  assert.throws(() => diagnoseMeshTopology(geometry([0,0,0, 1,0,0, NaN,1,0])), /non-finite/);
  assert.throws(() => diagnoseMeshTopology({ attributes: {} }), /position attribute/);
});
