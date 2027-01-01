import { RigAdapterRegistry } from "./rig-adapters.js";

import { RigAdapterRegistry } from "./rig-adapters.js";

/**
 * Multi-character runtime for Three.js r170.
 * Keeps identity, assets and per-instance animation state separate.
 */
export class CharacterRegistry {
  constructor() { this.definitions = new Map(); }

  register(definition) {
    if (!definition || !/^[a-z0-9][a-z0-9-_]*$/.test(definition.id || "")) {
      throw new Error("Character definition requires a stable lowercase id.");
    }
    if (this.definitions.has(definition.id)) {
      throw new Error("Character id already registered: " + definition.id);
    }
    if (!definition.rigType) throw new Error("Character rigType is required.");
    const safe = Object.freeze({
      status: "DRAFT",
      capabilities: [],
      actions: {},
      ...definition,
      capabilities: Object.freeze([...(definition.capabilities || [])]),
      actions: Object.freeze({ ...(definition.actions || {}) })
    });
    this.definitions.set(safe.id, safe);
    return safe;
  }

  get(id) { return this.definitions.get(id) || null; }
  list() { return [...this.definitions.values()]; }
  has(id) { return this.definitions.has(id); }
}

export class CharacterController {
  constructor(instance, definition, mixer = null) {
    this.instance = instance;
    this.definition = definition;
    this.mixer = mixer;
    this.proceduralUpdate = instance.proceduralUpdate || null;
    this.rigAdapter = instance.rigAdapter || null;
    this.rigAdapter = instance.rigAdapter || null;
    this.actions = new Map();
    this.activeAction = null;
    this.state = "idle";
    this.disposed = false;

    if (mixer && instance.animations?.length) {
      for (const [semantic, clipName] of Object.entries(definition.actions || {})) {
        const clip = instance.animations.find(item => item.name === clipName);
        if (clip) this.actions.set(semantic, mixer.clipAction(clip));
      }
    }
  }

  supports(action) {
    return this.definition.capabilities.includes(action) ||
      this.actions.has(action);
  }

  play(action, options = {}) {
    if (this.disposed || !this.supports(action)) return false;
    const next = this.actions.get(action);
    if (!next) {
      // A capability may be driven by a custom/procedural controller.
      this.state = action;
      return true;
    }
    const fade = Math.max(0, options.fade ?? 0.2);
    next.reset();
    next.enabled = true;
    next.setLoop(options.loop === false ? 2200 : 2201, options.loop === false ? 1 : (options.repetitions ?? Infinity));
    next.play();
    if (this.activeAction && this.activeAction !== next) {
      this.activeAction.crossFadeTo(next, fade, false);
    } else if (fade > 0) {
      next.fadeIn(fade);
    }
    this.activeAction = next;
    this.state = action;
    return true;
  }

  update(deltaSeconds) {
    if (this.disposed) return;
    const delta = Math.min(Math.max(deltaSeconds, 0), 0.05);
    this.mixer?.update(delta);
    this.rigAdapter?.update?.({ deltaSeconds: delta, state: this.state, instance: this.instance });
    this.rigAdapter?.update?.({ deltaSeconds: delta, state: this.state, instance: this.instance });
    this.proceduralUpdate?.({ deltaSeconds: delta, state: this.state, instance: this.instance });
  }

  dispose() {
    if (this.disposed) return;
    this.mixer?.stopAllAction();
    this.actions.clear();
    this.activeAction = null;
    this.disposed = true;
  }
}

export class CharacterFactory {
  constructor(registry, THREE) {
    if (!registry || !THREE) throw new Error("CharacterFactory requires registry and THREE.");
    this.registry = registry;
    this.THREE = THREE;
    this.instances = new Map();
    this.nextInstance = 1;
    this.rigAdapters = new RigAdapterRegistry();
    this.rigAdapters = new RigAdapterRegistry();
  }

  attachExisting(characterId, object3D, options = {}) {
    const definition = this.registry.get(characterId);
    if (!definition) throw new Error("Unknown character id: " + characterId);
    if (!object3D?.isObject3D) throw new Error("A Three.js Object3D is required.");
    const instanceId = options.instanceId || characterId + "#" + this.nextInstance++;
    if (this.instances.has(instanceId)) throw new Error("Instance id already exists: " + instanceId);

    const animations = options.animations || [];
    const mixer = animations.length ? new this.THREE.AnimationMixer(object3D) : null;
    const instance = {
      instanceId, characterId, root: object3D, animations,
      metadata: { ...(options.metadata || {}) },
      proceduralUpdate: typeof options.update === "function" ? options.update : null,
      controller: null
    };
    instance.rigValidation = rigAdapter.bind(instance);\n    if (options.requireValidRig && !instance.rigValidation.valid) {\n      throw new Error("Rig validation failed for " + characterId + ": " + instance.rigValidation.missing.join(", "));\n    }\n    instance.rigValidation = rigAdapter.bind(instance);\n    if (options.requireValidRig && !instance.rigValidation.valid) {\n      throw new Error("Rig validation failed for " + characterId + ": " + instance.rigValidation.missing.join(", "));\n    }\n    instance.controller = new CharacterController(instance, definition, mixer);
    this.instances.set(instanceId, instance);
    return instance;
  }

  async create(characterId, options = {}) {
    const definition = this.registry.get(characterId);
    if (!definition) throw new Error("Unknown character id: " + characterId);

    if (typeof definition.build === "function") {
      const object3D = await definition.build({ THREE: this.THREE, options });
      return this.attachExisting(characterId, object3D, options);
    }

    if (!definition.model) {
      throw new Error("Character has no build function or model URL: " + characterId);
    }

    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(definition.model);
    const instance = this.attachExisting(characterId, gltf.scene, {
      ...options, animations: gltf.animations
    });
    instance.gltf = gltf;
    return instance;
  }

  remove(instanceId, { disposeObject = false } = {}) {
    const instance = this.instances.get(instanceId);
    if (!instance) return false;
    instance.controller.dispose();
    instance.root.parent?.remove(instance.root);
    if (disposeObject) {
      instance.root.traverse(node => {
        if (!node.isMesh) return;
        node.geometry?.dispose?.();
        // Materials/textures may be shared: release them through AssetManager,
        // not here, unless the caller explicitly owns those resources.
      });
    }
    this.instances.delete(instanceId);
    return true;
  }

  update(deltaSeconds) {
    for (const instance of this.instances.values()) {
      instance.controller.update(deltaSeconds);
    }
  }

  get(instanceId) { return this.instances.get(instanceId) || null; }
  list() { return [...this.instances.values()]; }
}
