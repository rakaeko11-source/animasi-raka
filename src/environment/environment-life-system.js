/**
 * Lightweight ambient life for browser/mobile scenes.
 * Adds simple birds, butterflies, grass and a wind-reactive flag.
 * This is procedural scenery, not a biological simulation.
 */
function disposeTree(root, geometries, materials) {
  if (!root) return;
  if (root.geometry && !geometries.has(root.geometry)) {
    geometries.add(root.geometry);
    root.geometry.dispose?.();
  }
  const list = Array.isArray(root.material) ? root.material : [root.material];
  for (const material of list) {
    if (!material || materials.has(material)) continue;
    materials.add(material);
    for (const value of Object.values(material)) {
      if (value?.isTexture) value.dispose?.();
    }
    material.dispose?.();
  }
  for (const child of root.children || []) disposeTree(child, geometries, materials);
}

export class EnvironmentLifeSystem {
  constructor({ THREE, scene, seed = 17 }) {
    if (!THREE || !scene) throw new Error("EnvironmentLifeSystem requires THREE and scene.");
    this.THREE = THREE;
    this.scene = scene;
    this.time = 0;
    this.wind = 0.7;
    this.birds = [];
    this.butterflies = [];
    this.grass = [];
    this.flag = null;
    this.randomState = seed >>> 0;
    this.createBirds();
    this.createButterflies();
    this.createGrass();
    this.createFlag();
  }

  random() {
    this.randomState = (1664525 * this.randomState + 1013904223) >>> 0;
    return this.randomState / 4294967296;
  }

  createBirds() {
    const T = this.THREE;
    const bodyMat = new T.MeshBasicMaterial({ color: 0x34414a });
    const wingMat = new T.MeshBasicMaterial({ color: 0x25313a });
    for (let i = 0; i < 5; i++) {
      const root = new T.Group();
      root.position.set(-7 + i * 2.8, 7.5 + this.random() * 2.5, -5 - this.random() * 18);
      const body = new T.Mesh(new T.SphereGeometry(0.12, 8, 6), bodyMat);
      body.scale.set(1.5, 0.65, 0.65);
      root.add(body);
      const wings = [];
      for (const side of [-1, 1]) {
        const wing = new T.Group();
        wing.position.set(0, 0.035, side * 0.08);
        const mesh = new T.Mesh(new T.BoxGeometry(0.32, 0.035, 0.18), wingMat);
        mesh.position.x = side * 0.13;
        wing.add(mesh);
        root.add(wing);
        wings.push({ pivot: wing, side });
      }
      this.scene.add(root);
      this.birds.push({ root, wings, phase: this.random() * Math.PI * 2, speed: 0.7 + this.random() * 0.5, baseY: root.position.y });
    }
  }

  createButterflies() {
    const T = this.THREE;
    const bodyMat = new T.MeshBasicMaterial({ color: 0x49352b });
    const wingMats = [0xffc857, 0xf18fbd, 0x8bd3dd].map(color => new T.MeshBasicMaterial({ color, side: T.DoubleSide }));
    for (let i = 0; i < 4; i++) {
      const root = new T.Group();
      root.position.set(-2.8 + this.random() * 5.6, 0.9 + this.random() * 1.3, 3 + this.random() * 13);
      const body = new T.Mesh(new T.CylinderGeometry(0.025, 0.035, 0.22, 6), bodyMat);
      root.add(body);
      const wings = [];
      const wingMat = wingMats[i % wingMats.length];
      for (const side of [-1, 1]) {
        const pivot = new T.Group();
        pivot.position.x = side * 0.025;
        const wing = new T.Mesh(new T.SphereGeometry(0.13, 8, 6), wingMat);
        wing.scale.set(1.15, 0.22, 0.75);
        wing.position.x = side * 0.12;
        pivot.add(wing);
        root.add(pivot);
        wings.push({ pivot, side });
      }
      this.scene.add(root);
      this.butterflies.push({ root, wings, phase: this.random() * Math.PI * 2, baseX: root.position.x, baseY: root.position.y, baseZ: root.position.z });
    }
  }

  createGrass() {
    const T = this.THREE;
    const mat = new T.MeshBasicMaterial({ color: 0x397b38 });
    for (let i = 0; i < 24; i++) {
      const root = new T.Group();
      root.position.set((this.random() - 0.5) * 8, 0, -2 + this.random() * 22);
      if (Math.abs(root.position.x) < 2.3) root.position.x += root.position.x < 0 ? -1.5 : 1.5;
      for (let j = 0; j < 3; j++) {
        const blade = new T.Mesh(new T.BoxGeometry(0.035, 0.42 + this.random() * 0.22, 0.035), mat);
        blade.position.set((j - 1) * 0.09, 0.23, 0);
        blade.rotation.z = (j - 1) * 0.22;
        root.add(blade);
      }
      this.scene.add(root);
      this.grass.push(root);
    }
  }

  createFlag() {
    const T = this.THREE;
    const root = new T.Group();
    root.position.set(1.5, 0, 14.8);
    const pole = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 4.2, 8), new T.MeshBasicMaterial({ color: 0x5a5a5a }));
    pole.position.y = 2.1;
    root.add(pole);
    const flag = new T.Mesh(new T.PlaneGeometry(1.5, 0.85), new T.MeshBasicMaterial({ color: 0xd62828, side: T.DoubleSide }));
    flag.position.set(0.78, 3.55, 0);
    root.add(flag);
    const white = new T.Mesh(new T.PlaneGeometry(1.5, 0.425), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }));
    white.position.set(0.78, 3.34, 0.006);
    root.add(white);
    this.scene.add(root);
    this.flag = { root, cloth: flag, white };
  }

  setWind(value) {
    this.wind = Math.max(0, Math.min(3, Number(value) || 0));
  }

  update(delta) {
    const dt = Math.min(Math.max(Number(delta) || 0, 0), 0.05);
    this.time += dt;
    for (const bird of this.birds) {
      const phase = this.time * 9 * bird.speed + bird.phase;
      bird.root.position.x += dt * 0.55 * bird.speed;
      if (bird.root.position.x > 11) bird.root.position.x = -11;
      bird.root.position.y = bird.baseY + Math.sin(this.time * 1.2 + bird.phase) * 0.12;
      bird.root.rotation.y = Math.sin(phase) * 0.08;
      for (const wing of bird.wings) wing.pivot.rotation.x = Math.sin(phase) * 0.75 * wing.side;
    }
    for (const butterfly of this.butterflies) {
      const phase = this.time * 7 + butterfly.phase;
      butterfly.root.position.x = butterfly.baseX + Math.sin(phase * 0.35) * 0.7;
      butterfly.root.position.y = butterfly.baseY + Math.sin(phase) * 0.22;
      butterfly.root.position.z = butterfly.baseZ + Math.cos(phase * 0.25) * 0.6;
      for (const wing of butterfly.wings) wing.pivot.rotation.y = Math.sin(phase * 1.8) * 0.85 * wing.side;
    }
    for (let i = 0; i < this.grass.length; i++) {
      this.grass[i].rotation.z = Math.sin(this.time * 2 + i) * 0.035 * this.wind;
    }
    if (this.flag) {
      this.flag.cloth.rotation.y = Math.sin(this.time * 2.1) * 0.18 * this.wind;
      this.flag.white.rotation.y = this.flag.cloth.rotation.y;
    }
  }

  dispose() {
    const geometries = new Set();
    const materials = new Set();
    const roots = [
      ...this.birds.map(item => item.root),
      ...this.butterflies.map(item => item.root),
      ...this.grass,
      this.flag?.root
    ].filter(Boolean);
    for (const root of roots) {
      this.scene.remove(root);
      disposeTree(root, geometries, materials);
    }
    this.birds.length = 0;
    this.butterflies.length = 0;
    this.grass.length = 0;
    this.flag = null;
  }
}
