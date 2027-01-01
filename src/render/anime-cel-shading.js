/**
 * Lightweight cel-shading treatment for Three.js assets.
 * Preserves base color maps and alpha settings; source textures remain authoritative.
 */
export function createAnimeGradientMap(THREE, levels = 4) {
  if (!THREE?.DataTexture) throw new Error("Three.js DataTexture is required.");
  const count = Math.max(2, Math.min(8, Math.floor(levels)));
  const data = new Uint8Array(count * 4);
  for (let i = 0; i < count; i++) {
    const value = Math.round(255 * (0.22 + 0.78 * i / (count - 1)));
    data.set([value, value, value, 255], i * 4);
  }
  const texture = new THREE.DataTexture(data, count, 1, THREE.RGBAFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
function toToonMaterial(THREE, source, gradientMap) {
  if (!source?.isMaterial || source.isMeshToonMaterial || (source.isMeshPhysicalMaterial && source.transmission > 0)) return source;
  const material = new THREE.MeshToonMaterial({
    color: source.color?.clone?.() || new THREE.Color(0xffffff),
    map: source.map || null, alphaMap: source.alphaMap || null,
    transparent: source.transparent, opacity: source.opacity,
    side: source.side, vertexColors: source.vertexColors,
    depthWrite: source.depthWrite, depthTest: source.depthTest,
    wireframe: source.wireframe, fog: source.fog,
    gradientMap
  });
  material.name = (source.name || "material") + " [anime cel]";
  material.userData = { ...source.userData, animeCelSource: source.name || "unnamed" };
  return material;
}
export function applyAnimeCelShading(root, THREE, { levels = 4, include = null, outlines = true, outlineColor = 0x182033, outlineScale = 1.025 } = {}) {
  if (!root?.traverse || !THREE) throw new Error("A Three.js root and namespace are required.");
  const gradientMap = createAnimeGradientMap(THREE, levels);
  const replacements = new Set(), outlineMeshes = [];
  let meshes = 0, materials = 0;
  root.traverse(node => {
    if (!node.isMesh || node.userData?.skipAnimeStyle || (include && !include(node))) return;
    meshes++;
    const list = Array.isArray(node.material) ? node.material : [node.material];
    const cutoutOrTransparent = list.some(material => material?.transparent || material?.alphaTest > 0 || material?.alphaMap);
    if (outlines && !cutoutOrTransparent && !node.userData?.skipAnimeOutline && node.geometry?.type !== "PlaneGeometry") outlineMeshes.push(node);
    const styled = list.map(source => {
      if (!source || source.isMeshBasicMaterial || source.isMeshToonMaterial) return source;
      const next = toToonMaterial(THREE, source, gradientMap);
      if (next !== source) { replacements.add(next); materials++; }
      return next;
    });
    node.material = Array.isArray(node.material) ? styled : styled[0];
    node.userData.animeCelStyled = true;
  });
  const outlineMaterial = outlines ? new THREE.MeshBasicMaterial({
    color: outlineColor, side: THREE.BackSide, depthWrite: true, depthTest: true
  }) : null;
  const createdOutlines = [];
  if (outlineMaterial) {
    for (const mesh of [...outlineMeshes]) {
      if (!mesh.parent || mesh.isInstancedMesh) continue;
      const shell = mesh.isSkinnedMesh
        ? new THREE.SkinnedMesh(mesh.geometry, outlineMaterial)
        : new THREE.Mesh(mesh.geometry, outlineMaterial);
      shell.name = (mesh.name || "mesh") + "__anime_outline";
      shell.userData.skipAnimeStyle = true;
      shell.userData.skipAnimeOutline = true;
      shell.position.copy(mesh.position);
      shell.quaternion.copy(mesh.quaternion);
      shell.scale.copy(mesh.scale).multiplyScalar(Math.max(1.001, outlineScale));
      shell.visible = mesh.visible;
      shell.renderOrder = mesh.renderOrder;
      shell.frustumCulled = mesh.frustumCulled;
      if (mesh.isSkinnedMesh && mesh.skeleton) {
        shell.bind(mesh.skeleton, mesh.bindMatrix);
      }
      if (mesh.morphTargetInfluences) {
        shell.morphTargetInfluences = mesh.morphTargetInfluences;
        shell.morphTargetDictionary = mesh.morphTargetDictionary;
      }
      mesh.parent.add(shell);
      createdOutlines.push(shell);
    }
  }
  return {
    meshes, materials, outlines: createdOutlines.length, gradientMap,
    dispose() {
      for (const outline of createdOutlines) outline.parent?.remove(outline);
      outlineMaterial?.dispose();
      for (const material of replacements) material.dispose();
      gradientMap.dispose();
    }
  };
}
