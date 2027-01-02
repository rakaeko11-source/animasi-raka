/**
 * Procedural oral cavity for Arka's current HM08-derived head mesh.
 * This is a fitted insert, not a replacement for missing anatomical mouth topology.
 * Upper boundary stays with the maxilla; lower boundary opens with the mandible control.
 */
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

export function createArkaMouthGeometry(THREE, options = {}) {
  if (!THREE?.BufferGeometry || !THREE?.Mesh || !THREE?.TubeGeometry) {
    throw new Error("Three.js geometry, mesh and tube support are required.");
  }
  const cx = options.x ?? 0;
  const cy = options.y ?? 6.645;
  const cz = options.z ?? 1.222;
  const halfWidth = options.halfWidth ?? 0.145;
  const upperHeight = options.upperHeight ?? 0.027;
  const lowerHeight = options.lowerHeight ?? 0.027;
  const depth = options.depth ?? 0.052;
  const segments = 48;
  const group = new THREE.Group();
  group.name = "Arka_OralCavityAssembly";

  // Recessed dark oral volume: front boundary is an ellipse, rear boundary is smaller.
  const vertices = [];
  const indices = [];
  for (let ring = 0; ring < 2; ring++) {
    const inset = ring === 0 ? 1 : 0.72;
    const z = ring === 0 ? cz : cz - depth;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const s = Math.sin(a);
      const h = s >= 0 ? upperHeight : lowerHeight;
      vertices.push(cx + Math.cos(a) * halfWidth * inset, cy + s * h * inset, z);
    }
  }
  for (let i = 0; i < segments; i++) {
    const n = (i + 1) % segments;
    indices.push(i, n, segments + n, i, segments + n, segments + i);
  }
  const backCenter = vertices.length / 3;
  vertices.push(cx, cy, cz - depth * 1.015);
  for (let i = 0; i < segments; i++) indices.push(segments + i, segments + ((i + 1) % segments), backCenter);
  const cavityGeometry = new THREE.BufferGeometry();
  cavityGeometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  cavityGeometry.setIndex(indices);
  cavityGeometry.computeVertexNormals();
  const cavity = new THREE.Mesh(cavityGeometry, new THREE.MeshStandardMaterial({
    color: 0x241018, roughness: 1, metalness: 0, side: THREE.DoubleSide
  }));
  cavity.name = "Arka_RecessedOralVolume";
  group.add(cavity);

  const makeLip = (upper) => {
    const points = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const x = -halfWidth + 2 * halfWidth * u;
      const arch = Math.sin(Math.PI * u);
      const y = upper
        ? cy + upperHeight * arch * 0.92
        : cy - lowerHeight * arch * 0.92;
      points.push(new THREE.Vector3(x + cx, y, cz + 0.004));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const lip = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 48, upper ? 0.010 : 0.012, 8, false),
      new THREE.MeshStandardMaterial({ color: upper ? 0x98615d : 0xa66a68, roughness: 0.82 })
    );
    lip.name = upper ? "Arka_UpperLipContour" : "Arka_LowerLipContour";
    group.add(lip);
    return lip;
  };
  const upperLip = makeLip(true);
  const lowerLip = makeLip(false);
  const baseLower = lowerLip.geometry.attributes.position.array.slice();

  function setOpen(amount) {
    const value = clamp(Number(amount) || 0);
    const drop = 0.072 * value;
    const p = cavityGeometry.attributes.position;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      if (Math.sin(a) < 0) {
        const delta = drop * Math.pow(Math.abs(Math.sin(a)), 0.7);
        p.setY(i, cy + Math.sin(a) * lowerHeight - delta);
        p.setY(segments + i, cy + Math.sin(a) * lowerHeight * 0.72 - delta * 0.72);
      }
    }
    p.needsUpdate = true;
    cavityGeometry.computeVertexNormals();
    const lp = lowerLip.geometry.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const y = baseLower[i * 3 + 1];
      const arch = Math.sin(Math.PI * (i / (lp.count - 1)));
      lp.setY(i, y - drop * arch);
    }
    lp.needsUpdate = true;
    lowerLip.geometry.computeVertexNormals();
    return value;
  }
  group.userData.setOpen = setOpen;
  group.userData.mouthGeometry = {
    type: "recessed-oral-volume-with-upper-and-lower-lip-contours",
    segments, halfWidth, upperHeight, lowerHeight, depth,
    sourceMeshHasNativeOralCavity: false
  };
  return group;
}
