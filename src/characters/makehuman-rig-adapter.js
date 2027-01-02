/**
 * Adapts MakeHuman's CC0 game-engine rig and weights to a continuous HM08 body mesh.
 * Bone endpoints are precomputed from the HM08 helper-joint groups in the same
 * morphed/normalized reference space as the body mesh.
 */
export function createMakeHumanSkinnedMesh(THREE, sourceMesh, rigData, scene) {
  if (!THREE?.Bone || !THREE?.SkinnedMesh || !sourceMesh?.isMesh || !scene?.isObject3D) {
    throw new Error("Three.js, a source Mesh, and a scene are required.");
  }
  const vertexCount = sourceMesh.geometry?.attributes?.position?.count;
  if (vertexCount !== rigData?.vertexCount || !Array.isArray(rigData.bones)) {
    throw new Error("MakeHuman rig data does not match the body mesh vertex count.");
  }
  if (rigData.skinIndices?.length !== vertexCount * 4 || rigData.skinWeights?.length !== vertexCount * 4) {
    throw new Error("MakeHuman skin arrays must contain exactly four influences per body vertex.");
  }

  const boneDefs = rigData.bones;
  const names = new Set(boneDefs.map(b => b.name));
  if (names.size !== boneDefs.length) throw new Error("Duplicate MakeHuman bone names.");
  const worldRotations = new Map();
  const boneMap = new Map();
  const yAxis = new THREE.Vector3(0, 1, 0);
  for (const def of boneDefs) {
    if (!def.head?.every(Number.isFinite) || !def.tail?.every(Number.isFinite)) {
      throw new Error("Invalid MakeHuman bone endpoint: " + def.name);
    }
    const direction = new THREE.Vector3(...def.tail).sub(new THREE.Vector3(...def.head));
    if (direction.lengthSq() < 1e-10) throw new Error("Zero-length MakeHuman bone: " + def.name);
    const worldQ = new THREE.Quaternion().setFromUnitVectors(yAxis, direction.normalize());
    worldRotations.set(def.name, worldQ);
    const bone = new THREE.Bone();
    bone.name = def.name;
    boneMap.set(def.name, bone);
  }
  for (const def of boneDefs) {
    const bone = boneMap.get(def.name);
    const head = new THREE.Vector3(...def.head);
    if (def.parent) {
      const parentDef = boneDefs.find(b => b.name === def.parent);
      const parentBone = boneMap.get(def.parent);
      if (!parentDef || !parentBone) throw new Error("Missing MakeHuman parent bone: " + def.parent);
      const inverseParentQ = worldRotations.get(def.parent).clone().invert();
      bone.position.copy(head.sub(new THREE.Vector3(...parentDef.head)).applyQuaternion(inverseParentQ));
      bone.quaternion.copy(inverseParentQ).multiply(worldRotations.get(def.name));
      parentBone.add(bone);
    } else {
      bone.position.copy(head);
      bone.quaternion.copy(worldRotations.get(def.name));
      scene.add(bone);
    }
  }

  const geometry = sourceMesh.geometry.clone();
  const indices = new Uint16Array(rigData.skinIndices.length);
  const weights = new Float32Array(rigData.skinWeights.length);
  let maxWeightSumError = 0;
  for (let i = 0; i < vertexCount; i++) {
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      const offset = i * 4 + k;
      const boneIndex = rigData.skinIndices[offset];
      const weight = rigData.skinWeights[offset];
      if (!Number.isInteger(boneIndex) || boneIndex < 0 || boneIndex >= boneDefs.length ||
          !Number.isFinite(weight) || weight < 0) {
        throw new Error("Invalid skin influence at vertex " + i);
      }
      indices[offset] = boneIndex;
      weights[offset] = weight;
      sum += weight;
    }
    maxWeightSumError = Math.max(maxWeightSumError, Math.abs(sum - 1));
  }
  if (maxWeightSumError > 1e-4) throw new Error("MakeHuman skin weights are not normalized.");

  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(indices, 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
  const skinned = new THREE.SkinnedMesh(geometry, sourceMesh.material);
  skinned.name = sourceMesh.name || "Arka_ContinuousBody";
  skinned.castShadow = sourceMesh.castShadow;
  skinned.receiveShadow = sourceMesh.receiveShadow;
  skinned.frustumCulled = false;
  skinned.position.copy(sourceMesh.position);
  skinned.quaternion.copy(sourceMesh.quaternion);
  skinned.scale.copy(sourceMesh.scale);
  const parent = sourceMesh.parent;
  if (!parent) throw new Error("Source body mesh must belong to a scene object.");
  parent.add(skinned);
  parent.remove(sourceMesh);

  scene.updateMatrixWorld(true);
  const bones = boneDefs.map(def => boneMap.get(def.name));
  const skeleton = new THREE.Skeleton(bones);
  skeleton.calculateInverses();
  skinned.bind(skeleton, skinned.matrixWorld.clone());
  skeleton.update();

  const probe = new THREE.Vector3();
  let maxBindPoseError = 0;
  for (let i = 0; i < vertexCount; i++) {
    const original = new THREE.Vector3().fromBufferAttribute(geometry.getAttribute("position"), i);
    const deformed = skinned.getVertexPosition(i, probe);
    maxBindPoseError = Math.max(maxBindPoseError, original.distanceTo(deformed));
  }
  if (maxBindPoseError > 1e-4) {
    parent.add(sourceMesh);
    parent.remove(skinned);
    for (const def of boneDefs) {
      const bone = boneMap.get(def.name);
      if (!def.parent) scene.remove(bone);
    }
    throw new Error("MakeHuman bind pose changed the body mesh: max error " + maxBindPoseError);
  }

  return {
    mesh: skinned,
    skeleton,
    bones: boneMap,
    helper: new THREE.SkeletonHelper(skinned),
    report: {
      jointCount: bones.length,
      skinnedVertexCount: vertexCount,
      maxWeightSumError,
      maxBindPoseError,
      maxInfluences: 4,
      source: "MakeHuman game-engine rig"
    }
  };
}
