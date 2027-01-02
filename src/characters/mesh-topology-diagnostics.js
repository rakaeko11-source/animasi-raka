/**
 * Geometry diagnostics for character base meshes.
 *
 * This module checks indexed and non-indexed triangle surfaces. It welds
 * coincident positions for topology analysis only; it never mutates geometry.
 * Passing these checks is necessary but does not prove good anatomical edge
 * flow or deformation quality.
 */

function readPosition(attribute, index) {
  if (typeof attribute.getX === "function") {
    return [attribute.getX(index), attribute.getY(index), attribute.getZ(index)];
  }
  const array = attribute.array || attribute;
  const size = attribute.itemSize || 3;
  return [array[index * size], array[index * size + 1], array[index * size + 2]];
}

function weldPositions(attribute, tolerance) {
  const ids = new Int32Array(attribute.count);
  const buckets = new Map();
  const positions = [];
  for (let i = 0; i < attribute.count; i++) {
    const p = readPosition(attribute, i);
    if (!p.every(Number.isFinite)) throw new Error("Position attribute contains non-finite coordinates.");
    const key = p.map(v => Math.round(v / tolerance)).join(",");
    let id = buckets.get(key);
    if (id === undefined) {
      id = positions.length;
      buckets.set(key, id);
      positions.push(p);
    }
    ids[i] = id;
  }
  return { ids, positions };
}

function triangleArea(a, b, c) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const cross = [
    ab[1] * ac[2] - ab[2] * ac[1],
    ab[2] * ac[0] - ab[0] * ac[2],
    ab[0] * ac[1] - ab[1] * ac[0]
  ];
  return Math.hypot(...cross) * 0.5;
}

/**
 * @param {object} geometry Three.js BufferGeometry-like object.
 * @param {{weldTolerance?:number, areaTolerance?:number}} options
 */
export function diagnoseMeshTopology(geometry, options = {}) {
  const position = geometry?.attributes?.position;
  if (!position || !Number.isInteger(position.count) || position.count < 3) {
    throw new Error("A position attribute with at least three vertices is required.");
  }
  const weldTolerance = options.weldTolerance ?? 1e-6;
  const areaTolerance = options.areaTolerance ?? 1e-12;
  if (!(weldTolerance > 0) || !(areaTolerance >= 0)) {
    throw new Error("Topology tolerances must be positive (area tolerance may be zero).");
  }

  const { ids: weldedIds, positions } = weldPositions(position, weldTolerance);
  const sourceIndices = geometry.index?.array
    ? Array.from(geometry.index.array)
    : Array.from({ length: position.count }, (_, i) => i);
  if (sourceIndices.length % 3 !== 0) {
    throw new Error("Triangle index count must be divisible by three.");
  }

  const parent = new Int32Array(positions.length);
  const rank = new Uint8Array(positions.length);
  const used = new Uint8Array(positions.length);
  for (let i = 0; i < parent.length; i++) parent[i] = i;
  const find = value => {
    let root = value;
    while (parent[root] !== root) root = parent[root];
    while (parent[value] !== value) {
      const next = parent[value];
      parent[value] = root;
      value = next;
    }
    return root;
  };
  const union = (a, b) => {
    let ra = find(a), rb = find(b);
    if (ra === rb) return;
    if (rank[ra] < rank[rb]) [ra, rb] = [rb, ra];
    parent[rb] = ra;
    if (rank[ra] === rank[rb]) rank[ra]++;
  };

  const edgeUse = new Map();
  const faces = new Set();
  let degenerateTriangleCount = 0;
  let duplicateTriangleCount = 0;
  const addEdge = (a, b) => {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    const key = lo + ":" + hi;
    edgeUse.set(key, (edgeUse.get(key) || 0) + 1);
  };

  for (let i = 0; i < sourceIndices.length; i += 3) {
    const source = sourceIndices.slice(i, i + 3);
    if (source.some(v => !Number.isInteger(v) || v < 0 || v >= position.count)) {
      throw new Error("Geometry index references a missing vertex.");
    }
    const [a, b, c] = source.map(v => weldedIds[v]);
    used[a] = used[b] = used[c] = 1;
    union(a, b); union(b, c);
    if (a === b || b === c || c === a ||
        triangleArea(positions[a], positions[b], positions[c]) <= areaTolerance) {
      degenerateTriangleCount++;
    }
    const faceKey = [a, b, c].sort((x, y) => x - y).join(":");
    if (faces.has(faceKey)) duplicateTriangleCount++;
    faces.add(faceKey);
    addEdge(a, b); addEdge(b, c); addEdge(c, a);
  }

  const componentRoots = new Set();
  for (let i = 0; i < positions.length; i++) {
    if (used[i]) componentRoots.add(find(i));
  }
  let boundaryEdgeCount = 0;
  let nonManifoldEdgeCount = 0;
  for (const count of edgeUse.values()) {
    if (count === 1) boundaryEdgeCount++;
    else if (count > 2) nonManifoldEdgeCount++;
  }
  const isolatedWeldedVertexCount = used.reduce((count, value) => count + (value ? 0 : 1), 0);

  return Object.freeze({
    available: true,
    sourceVertexCount: position.count,
    weldedVertexCount: positions.length,
    triangleCount: sourceIndices.length / 3,
    connectedSurfaceCount: componentRoots.size,
    boundaryEdgeCount,
    nonManifoldEdgeCount,
    degenerateTriangleCount,
    duplicateTriangleCount,
    isolatedWeldedVertexCount,
    isClosedManifold:
      componentRoots.size === 1 &&
      boundaryEdgeCount === 0 &&
      nonManifoldEdgeCount === 0 &&
      degenerateTriangleCount === 0 &&
      duplicateTriangleCount === 0 &&
      isolatedWeldedVertexCount === 0
  });
}
