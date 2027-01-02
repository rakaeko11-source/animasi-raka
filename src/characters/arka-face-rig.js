/**
 * First-stage facial and breathing morphs for Arka CHAR-MC-001.
 *
 * This is deliberately separate from the generic distance-weighted body auto-rig.
 * The current HM08 base is a single continuous mesh; facial zones are spatially
 * calibrated against its source coordinates (X lateral, Y vertical, +Z anterior).
 * The resulting morphs are provisional until the browser review passes.
 */
const DEFAULT_LANDMARKS = Object.freeze({
  // Landmarks calibrated from the actual front-view HM08 vertex distribution.
  leftEye:  { x: -0.30, y: 7.285, z: 1.08, radiusX: 0.19, radiusY: 0.085 },
  rightEye: { x:  0.30, y: 7.285, z: 1.08, radiusX: 0.19, radiusY: 0.085 },
  jaw: { x: 0, y: 6.58, z: 0.68 },
  mouth: { x: 0, y: 6.635, z: 1.12, radiusX: 0.28, radiusY: 0.085 },
  chest: { yMin: 3.75, yMax: 5.55, centerY: 4.65, centerZ: 0.02 }
});

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const gaussian = (x, y, rx, ry) => Math.exp(-2.6 * ((x / rx) ** 2 + (y / ry) ** 2));

function validatePositions(positions) {
  if (!positions || typeof positions.length !== "number" || positions.length < 9 || positions.length % 3) {
    throw new Error("Arka morph generation requires a flat xyz position array.");
  }
  for (let i = 0; i < positions.length; i++) {
    if (!Number.isFinite(positions[i])) throw new Error("Non-finite vertex coordinate at " + i);
  }
}

function copyPositions(positions) {
  return Float32Array.from(positions);
}

export function buildArkaFaceMorphTargets(positions, landmarks = DEFAULT_LANDMARKS) {
  validatePositions(positions);
  const targets = [];
  const add = (name, mutate) => {
    const result = copyPositions(positions);
    for (let i = 0; i < result.length; i += 3) mutate(result, i, positions[i], positions[i + 1], positions[i + 2]);
    targets.push({ name, positions: result });
  };

  for (const side of ["left", "right"]) {
    const eye = landmarks[side + "Eye"];
    add("blink" + (side === "left" ? "Left" : "Right"), (out, i, x, y, z) => {
      // Restrict the deformation to the anterior eye aperture, not the whole skull.
      const front = smooth((z - (eye.z - 0.24)) / 0.12);
      const mask = gaussian(x - eye.x, y - eye.y, eye.radiusX, eye.radiusY) * front;
      if (mask < 0.015) return;
      const vertical = y >= eye.y ? -1 : 1;
      out[i + 1] += vertical * eye.radiusY * 1.05 * mask;
      // A small inward compression closes the outer and inner corners naturally.
      out[i] += (eye.x - x) * 0.045 * mask;
      out[i + 2] += 0.012 * mask;
    });
  }

  add("jawOpen", (out, i, x, y, z) => {
    const jaw = landmarks.jaw;
    const mouth = landmarks.mouth;
    // Rotate the whole lower mandible, including the lower lip and chin.
    // The transition starts just below the upper lip and fades toward the
    // upper face/neck; broader lateral and depth masks include jaw volume.
    const belowUpperLip = smooth((6.655 - y) / 0.045);
    const lowerBoundary = smooth((y - 5.78) / 0.22);
    const lateral = 1 - smooth((Math.abs(x) - 0.66) / 0.22);
    // Include the lateral mandibular body, not only the front chin surface.
    const anterior = smooth((z - 0.08) / 0.28);
    const weight = belowUpperLip * lowerBoundary * lateral * anterior;
    if (weight < 0.01) return;
    // Hinge-like rotation: mandible drops and moves slightly backward.
    const angle = 0.52 * weight;
    const dy = y - jaw.y;
    const dz = z - jaw.z;
    out[i + 1] = jaw.y + dy * Math.cos(angle) - dz * Math.sin(angle);
    out[i + 2] = jaw.z + dy * Math.sin(angle) + dz * Math.cos(angle);
  });

  add("inhale", (out, i, x, y, z) => {
    const chest = landmarks.chest;
    const band = smooth((y - chest.yMin) / 0.30) * (1 - smooth((y - chest.yMax) / 0.25));
    const centerFade = 1 - smooth((Math.abs(x) - 1.35) / 0.30);
    const weight = band * centerFade;
    if (weight < 0.01) return;
    out[i] = x * (1 + 0.075 * weight);
    out[i + 1] += 0.028 * weight;
    out[i + 2] = chest.centerZ + (z - chest.centerZ) * (1 + 0.085 * weight);
  });

  return targets;
}

export function attachArkaFaceMorphTargets(THREE, mesh, landmarks = DEFAULT_LANDMARKS) {
  if (!THREE?.Float32BufferAttribute || !mesh?.isMesh || !mesh.geometry?.getAttribute("position")) {
    throw new Error("Three.js Mesh and BufferAttribute are required to attach Arka morph targets.");
  }
  const geometry = mesh.geometry;
  const position = geometry.getAttribute("position");
  const targets = buildArkaFaceMorphTargets(position.array, landmarks);
  geometry.morphAttributes.position = targets.map(target => {
    const attribute = new THREE.Float32BufferAttribute(target.positions, 3);
    attribute.name = target.name;
    return attribute;
  });
  // Recompute target normals so jaw/eyelid motion does not keep stale base shading.
  geometry.morphAttributes.normal = targets.map(target => {
    const targetGeometry = geometry.clone();
    targetGeometry.setAttribute("position", new THREE.Float32BufferAttribute(target.positions, 3));
    targetGeometry.morphAttributes = {};
    targetGeometry.computeVertexNormals();
    const normal = targetGeometry.getAttribute("normal");
    normal.name = target.name;
    return normal;
  });
  geometry.morphTargetsRelative = false;
  mesh.updateMorphTargets();
  mesh.userData = {
    ...mesh.userData,
    arkaFaceMorphs: targets.map(target => target.name),
    rigStage: "face-and-breathing-morph-review",
    requiresVisualReview: true
  };
  return {
    names: targets.map(target => target.name),
    indices: { blinkLeft: 0, blinkRight: 1, jawOpen: 2, inhale: 3 },
    count: targets.length,
    method: "localized-spatial-morph-targets",
    requiresVisualReview: true
  };
}

export const ARKA_FACE_LANDMARKS = DEFAULT_LANDMARKS;
