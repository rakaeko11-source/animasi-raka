/**
 * Procedural surface maps for Three.js MeshStandard/Physical materials.
 * Generates tileable canvas maps locally; no external textures required.
 */
export function createProceduralSurfaceMaps(THREE, { size = 256, seed = 23 } = {}) {
  let state = seed >>> 0;
  const random = () => ((state = (1664525 * state + 1013904223) >>> 0) / 4294967296);
  const make = (draw, colorSpace = THREE.NoColorSpace) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    draw(ctx);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = colorSpace;
    texture.anisotropy = 4;
    return texture;
  };
  const noise = make(ctx => {
    const image = ctx.createImageData(size, size);
    for (let i = 0; i < image.data.length; i += 4) {
      const n = Math.floor(105 + random() * 90);
      image.data[i] = image.data[i + 1] = image.data[i + 2] = n;
      image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  });
  const roughness = make(ctx => {
    ctx.fillStyle = "#b8b8b8"; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < size * 5; i++) {
      const v = Math.floor(90 + random() * 150);
      ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
      ctx.fillRect(random() * size, random() * size, 1 + random() * 3, 1 + random() * 3);
    }
  });
  const bump = make(ctx => {
    ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < size * 2; i++) {
      const v = Math.floor(65 + random() * 125);
      ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
      ctx.beginPath(); ctx.arc(random() * size, random() * size, 1 + random() * 5, 0, Math.PI * 2); ctx.fill();
    }
  });
  return { noise, roughness, bump, dispose() { noise.dispose(); roughness.dispose(); bump.dispose(); } };
}
export function applyProceduralSurface(material, maps, { repeat = 2, bumpScale = 0.025 } = {}) {
  if (!material || !maps) throw new Error("Material and procedural maps are required.");
  material.map = maps.noise;
  material.roughnessMap = maps.roughness;
  material.bumpMap = maps.bump;
  material.bumpScale = bumpScale;
  material.roughness = 0.82;
  for (const map of [maps.noise, maps.roughness, maps.bump]) map.repeat.set(repeat, repeat);
  material.needsUpdate = true;
  return material;
}
export function configureCinematicRenderer(renderer, { exposure = 1.05 } = {}) {
  renderer.toneMapping = 4;
  renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = renderer.outputColorSpace || "srgb";
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = 2;
  return { toneMapping: "ACESFilmicToneMapping", exposure, shadows: true };
}
