/**
 * Procedural surface maps for Three.js MeshStandard/Physical materials.
 * Generated locally; terrain detail keeps the authored base color intact.
 */
export function createProceduralSurfaceMaps(THREE, { size = 128, seed = 23 } = {}) {
  if (!THREE || typeof document === "undefined") throw new Error("Three.js and a browser canvas are required.");
  const dimension = Math.max(16, Math.min(512, Math.floor(size)));
  let state = seed >>> 0;
  const random = () => ((state = (1664525 * state + 1013904223) >>> 0) / 4294967296);
  const make = (draw) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = dimension;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable.");
    draw(ctx);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = 2;
    return texture;
  };
  const roughness = make(ctx => {
    ctx.fillStyle = "#b8b8b8"; ctx.fillRect(0, 0, dimension, dimension);
    for (let i = 0; i < dimension * 4; i++) {
      const v = Math.floor(105 + random() * 135);
      ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
      ctx.fillRect(random() * dimension, random() * dimension, 1 + random() * 2, 1 + random() * 2);
    }
  });
  const bump = make(ctx => {
    ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, dimension, dimension);
    for (let i = 0; i < dimension * 2; i++) {
      const v = Math.floor(70 + random() * 115);
      ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
      ctx.beginPath(); ctx.arc(random() * dimension, random() * dimension, 1 + random() * 4, 0, Math.PI * 2); ctx.fill();
    }
  });
  return { roughness, bump, dispose() { roughness.dispose(); bump.dispose(); } };
}
export function applyProceduralSurfaceDetail(material, maps, { repeat = 2, bumpScale = 0.01 } = {}) {
  if (!material || !maps?.roughness || !maps?.bump) throw new Error("Material and valid detail maps are required.");
  // Clone textures so different surfaces can use independent UV repeat values.
  material.roughnessMap = maps.roughness.clone ? maps.roughness.clone() : maps.roughness;
  material.bumpMap = maps.bump.clone ? maps.bump.clone() : maps.bump;
  material.bumpScale = Math.max(0, Math.min(0.08, bumpScale));
  material.roughness = Math.max(material.roughness ?? 0.8, 0.65);
  for (const map of [material.roughnessMap, material.bumpMap]) map.repeat.set(repeat, repeat);
  material.needsUpdate = true;
  return material;
}
export function configureCinematicRenderer(renderer, THREE, { exposure = 1.05 } = {}) {
  if (!renderer || !THREE) throw new Error("Renderer and Three.js are required.");
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = Math.max(0.65, Math.min(1.5, exposure));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return { toneMapping: "ACESFilmicToneMapping", exposure: renderer.toneMappingExposure, shadows: true };
}
