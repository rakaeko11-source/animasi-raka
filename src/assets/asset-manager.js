/**
 * Shared GLTF/texture loader for browser-based Three.js scenes.
 * Cache entries are promises so simultaneous requests do not download twice.
 */
export class AssetManager {
  constructor(THREE, { gltfLoader = null, textureLoader = null } = {}) {
    if (!THREE) throw new Error("AssetManager requires THREE.");
    this.THREE = THREE;
    this.gltfLoader = gltfLoader;
    this.textureLoader = textureLoader || new THREE.TextureLoader();
    this.gltfCache = new Map();
    this.textureCache = new Map();
    this.disposed = false;
  }

  async getGLTFLoader() {
    if (this.gltfLoader) return this.gltfLoader;
    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
    this.gltfLoader = new GLTFLoader();
    return this.gltfLoader;
  }

  async loadGLTF(url) {
    if (this.disposed) throw new Error("AssetManager is disposed.");
    if (typeof url !== "string" || !url.trim()) throw new Error("A GLTF URL is required.");
    if (!this.gltfCache.has(url)) {
      const promise = this.getGLTFLoader().then(loader => loader.loadAsync(url))
        .catch(error => { this.gltfCache.delete(url); throw error; });
      this.gltfCache.set(url, promise);
    }
    return this.gltfCache.get(url);
  }

  async instantiateGLTF(url) {
    const gltf = await this.loadGLTF(url);
    const { clone } = await import("three/addons/utils/SkeletonUtils.js");
    return {
      scene: clone(gltf.scene),
      animations: [...(gltf.animations || [])],
      cameras: [...(gltf.cameras || [])],
      asset: gltf
    };
  }

  async loadTexture(url, options = {}) {
    if (this.disposed) throw new Error("AssetManager is disposed.");
    if (typeof url !== "string" || !url.trim()) throw new Error("A texture URL is required.");
    const key = url + "|" + (options.colorSpace || "srgb");
    if (!this.textureCache.has(key)) {
      const promise = this.textureLoader.loadAsync(url).then(texture => {
        texture.colorSpace = options.colorSpace === "linear"
          ? this.THREE.NoColorSpace : this.THREE.SRGBColorSpace;
        if (options.wrapS) texture.wrapS = options.wrapS;
        if (options.wrapT) texture.wrapT = options.wrapT;
        if (options.repeat) texture.repeat.set(options.repeat[0], options.repeat[1]);
        texture.needsUpdate = true;
        return texture;
      }).catch(error => { this.textureCache.delete(key); throw error; });
      this.textureCache.set(key, promise);
    }
    return this.textureCache.get(key);
  }

  async preload({ models = [], textures = [] } = {}) {
    const [loadedModels, loadedTextures] = await Promise.all([
      Promise.all(models.map(url => this.loadGLTF(url))),
      Promise.all(textures.map(item => this.loadTexture(typeof item === "string" ? item : item.url, typeof item === "string" ? {} : item)))
    ]);
    return { models: loadedModels, textures: loadedTextures };
  }

  clear() {
    this.gltfCache.clear();
    for (const promise of this.textureCache.values()) {
      promise.then(texture => texture.dispose()).catch(() => {});
    }
    this.textureCache.clear();
  }

  dispose() {
    this.clear();
    this.disposed = true;
  }
}
