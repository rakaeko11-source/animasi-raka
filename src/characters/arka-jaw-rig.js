/**
 * Arka CHAR-MC-001 mandibular skinning.
 * Source axes: X lateral, Y vertical, +Z anterior.
 * The jaw is a child bone hinged at the mandibular condyle approximation.
 * Weights are calibrated to the current HM08-derived mesh and require visual review.
 */
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };

export function buildArkaJawSkinAttributes(positions, pivot = { x: 0, y: 6.80, z: 0.82 }) {
  if (!positions || positions.length < 9 || positions.length % 3) {
    throw new Error("Arka jaw skinning requires a flat xyz position array.");
  }
  const vertexCount = positions.length / 3;
  const skinIndex = new Uint16Array(vertexCount * 4);
  const skinWeight = new Float32Array(vertexCount * 4);
  let weightedVertices = 0;
  for (let i = 0; i < positions.length; i += 3) {
    const vertex = i / 3, offset = vertex * 4;
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    if (![x, y, z].every(Number.isFinite)) throw new Error("Non-finite jaw skin coordinate at vertex " + vertex);
    const belowMouth = smooth((6.685 - y) / 0.095);
    const chinToNeck = smooth((y - 5.92) / 0.34);
    const lateral = 1 - smooth((Math.abs(x) - 0.69) / 0.24);
    const anterior = smooth((z - 0.72) / 0.34);
    const jaw = clamp(belowMouth * chinToNeck * lateral * anterior);
    skinIndex[offset] = 0; skinIndex[offset + 1] = 1; skinIndex[offset + 2] = 0; skinIndex[offset + 3] = 0;
    skinWeight[offset] = 1 - jaw; skinWeight[offset + 1] = jaw;
    skinWeight[offset + 2] = 0; skinWeight[offset + 3] = 0;
    if (jaw > 0.05) weightedVertices++;
  }
  return { skinIndex, skinWeight, weightedVertices, pivot: { ...pivot } };
}

export function attachArkaJawSkeleton(THREE, sourceMesh, options = {}) {
  if (!THREE?.Bone || !THREE?.Skeleton || !THREE?.SkinnedMesh || !sourceMesh?.isMesh) {
    throw new Error("Three.js Bone, Skeleton, SkinnedMesh and a source Mesh are required.");
  }
  const position = sourceMesh.geometry.getAttribute("position");
  if (!position) throw new Error("Arka jaw rig requires a position attribute.");
  const data = buildArkaJawSkinAttributes(position.array, options.pivot);
  sourceMesh.geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(data.skinIndex, 4));
  sourceMesh.geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(data.skinWeight, 4));

  const rootBone = new THREE.Bone();
  rootBone.name = "Arka_HeadRoot";
  const jawBone = new THREE.Bone();
  jawBone.name = "Arka_Mandible";
  jawBone.position.set(data.pivot.x, data.pivot.y, data.pivot.z);
  rootBone.add(jawBone);
  rootBone.updateMatrixWorld(true);

  const skinned = new THREE.SkinnedMesh(sourceMesh.geometry, sourceMesh.material);
  skinned.name = sourceMesh.name || "Arka_CHAR-MC-001_FaceMesh";
  skinned.position.copy(sourceMesh.position);
  skinned.quaternion.copy(sourceMesh.quaternion);
  skinned.scale.copy(sourceMesh.scale);
  skinned.morphTargetDictionary = sourceMesh.morphTargetDictionary;
  skinned.morphTargetInfluences = sourceMesh.morphTargetInfluences;
  skinned.add(rootBone);
  const skeleton = new THREE.Skeleton([rootBone, jawBone]);
  skinned.bind(skeleton);
  skinned.normalizeSkinWeights();
  skinned.userData = {
    ...sourceMesh.userData,
    jawRig: {
      type: "skinned-mandible",
      pivot: data.pivot,
      weightedVertices: data.weightedVertices,
      requiresVisualReview: true
    }
  };
  skinned.updateMatrixWorld(true);
  return { mesh: skinned, rootBone, jawBone, skeleton, weightedVertices: data.weightedVertices };
}

export function setArkaJawOpen(jawBone, amount) {
  if (!jawBone?.isBone) throw new Error("Arka mandibular bone is required.");
  const value = clamp(Number(amount));
  // Positive X rotation lowers the anterior mandible around the hinge.
  jawBone.rotation.set(0.48 * value, 0, 0);
  jawBone.updateMatrix();
  return value;
}
