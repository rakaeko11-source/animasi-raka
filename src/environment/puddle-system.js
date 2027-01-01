/**
 * Small planar water mirrors for puddles.
 * Keep the count low and render targets small for Android-class GPUs.
 */
export class PuddleSystem {
  constructor({ THREE, scene, Reflector, resolution = 256 }) {
    if (!THREE || !scene || !Reflector) throw new Error("PuddleSystem requires THREE, scene and Reflector.");
    this.THREE = THREE;
    this.scene = scene;
    this.Reflector = Reflector;
    this.resolution = Math.max(128, Math.min(512, resolution));
    this.puddles = [];
  }

  add({ x = 0, z = 0, width = 1.2, depth = 0.7, y = -0.02, tint = 0x8ca9b7 } = {}) {
    const geometry = new this.THREE.PlaneGeometry(width, depth);
    const water = new this.Reflector(geometry, {
      clipBias: 0.003,
      textureWidth: this.resolution,
      textureHeight: this.resolution,
      color: tint
    });
    water.rotation.x = -Math.PI / 2;
    water.position.set(x, y, z);
    water.receiveShadow = true;
    water.userData.isPuddleReflection = true;
    this.scene.add(water);
    this.puddles.push(water);
    return water;
  }

  dispose() {
    for (const water of this.puddles) {
      this.scene.remove(water);
      water.geometry?.dispose?.();
      water.getRenderTarget?.()?.dispose?.();
      water.material?.dispose?.();
    }
    this.puddles.length = 0;
  }

  get count() { return this.puddles.length; }
}
