import { RigAdapterRegistry } from "./rig-adapters.js";
import { AssetManager } from "../assets/asset-manager.js";
import { CharacterRigController } from "./rig-controller.js";
import { SpeciesMotionController } from "./species-motion.js";

/** Registry of reusable character definitions. */
export class CharacterRegistry {
  constructor() { this.definitions = new Map(); }

  register(definition) {
    if (!definition || !/^[a-z0-9][a-z0-9-_]*$/.test(definition.id || "")) {
      throw new Error("Character definition requires a stable lowercase id.");
    }
    if (this.definitions.has(definition.id)) throw new Error("Character id already registered: " + definition.id);
    if (!definition.rigType) throw new Error("Character rigType is required.");
    const safe = Object.freeze({
      status: "DRAFT", capabilities: [], actions: {}, ...definition,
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
    this.speciesMotion = instance.speciesMotion || null;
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
    return this.actions.has(action) || this.speciesMotion?.supports(action) === true || (this.definition.capabilities?.includes(action) === true && typeof this.proceduralUpdate === "function");
  }

  play(action, options = {}) {
    if (this.disposed || !this.supports(action)) return false;
    const next = this.actions.get(action);
    if (!next) {
      if (this.speciesMotion?.supports(action)) {
        if (this.activeAction) this.activeAction.fadeOut(Math.max(0, options.fade ?? 0.2));
        this.activeAction = null;
        this.speciesMotion.reset();
        this.speciesMotion.setAction(action);
        this.state = action;
        return true;
      }
      if (!this.proceduralUpdate) return false;
      this.state = action;
      return true;
    }
    this.speciesMotion?.reset();
    const fade = Math.max(0, options.fade ?? 0.2);
    next.reset();
    next.enabled = true;
    next.setLoop(options.loop === false ? 2200 : 2201,
      options.loop === false ? 1 : (options.repetitions ?? Infinity));
    next.clampWhenFinished = options.loop === false;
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

  stop(fade = 0.2) {
    if (this.activeAction) this.activeAction.fadeOut(Math.max(0, fade));
    this.activeAction = null;
    this.state = "idle";
  }

  update(deltaSeconds) {
    if (this.disposed) return;
    const delta = Math.min(Math.max(Number(deltaSeconds) || 0, 0), 0.05);
    this.mixer?.update(delta);
    this.rigAdapter?.update?.({ deltaSeconds: delta, state: this.state, instance: this.instance });
    if (!this.activeAction && !this.proceduralUpdate && this.speciesMotion?.supports(this.state)) {
      this.speciesMotion.update(delta, { action: this.state });
    }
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

/**
 * Enables directional-light shadow casting/receiving on every mesh in a character.
 * Imported GLTF assets often ship with these flags disabled.
 */
export function configureCharacterShadows(root, { castShadow = true, receiveShadow = true } = {}) {
  if (!root?.traverse) return 0;
  let configured = 0;
  root.traverse(node => {
    if (!node.isMesh) return;
    node.castShadow = Boolean(castShadow);
    node.receiveShadow = Boolean(receiveShadow);
    configured++;
  });
  return configured;
}

export class CharacterFactory {
  constructor(registry, THREE) {
    if (!registry || !THREE) throw new Error("CharacterFactory requires registry and THREE.");
    this.registry = registry;
    this.THREE = THREE;
    this.instances = new Map();
    this.nextInstance = 1;
    this.rigAdapters = new RigAdapterRegistry();
    this.assets = new AssetManager(THREE);
  }

  attachExisting(characterId, object3D, options = {}) {
    const definition = this.registry.get(characterId);
    if (!definition) throw new Error("Unknown character id: " + characterId);
    if (!object3D?.isObject3D) throw new Error("A Three.js Object3D is required.");
    if (options.shadows !== false) configureCharacterShadows(object3D, options.shadowOptions);
    const instanceId = options.instanceId || characterId + "#" + this.nextInstance++;
    if (this.instances.has(instanceId)) throw new Error("Instance id already exists: " + instanceId);

    const animations = options.animations || [];
    const mixer = animations.length ? new this.THREE.AnimationMixer(object3D) : null;
    const rigAdapter = this.rigAdapters.get(definition.rigType);
    if (!rigAdapter) throw new Error("No rig adapter registered for: " + definition.rigType);
    const instance = {
      instanceId, characterId, root: object3D, animations,
      metadata: { ...(options.metadata || {}) },
      proceduralUpdate: typeof options.update === "function" ? options.update : null,
      rigAdapter, controller: null
    };
    instance.rigValidation = rigAdapter.bind(instance);
    instance.rigController = new CharacterRigController(instance);
    instance.speciesMotion = options.proceduralMotion === false ? null : new SpeciesMotionController(instance);
    if (options.requireValidRig && !instance.rigValidation.valid) {
      throw new Error("Rig validation failed for " + characterId + ": " + instance.rigValidation.missing.join(", "));
    }
    instance.controller = new CharacterController(instance, definition, mixer);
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
    if (!definition.model) throw new Error("Character has no build function or model URL: " + characterId);
    const gltf = await this.assets.instantiateGLTF(definition.model);
    const instance = this.attachExisting(characterId, gltf.scene, { ...options, animations: gltf.animations });
    instance.gltf = gltf.asset;
    return instance;
  }

  remove(instanceId, { disposeObject = false } = {}) {
    const instance = this.instances.get(instanceId);
    if (!instance) return false;
    instance.controller.dispose();
    instance.root.parent?.remove(instance.root);
    if (disposeObject) instance.root.traverse(node => {
      if (node.isMesh) node.geometry?.dispose?.();
    });
    this.instances.delete(instanceId);
    return true;
  }

  update(deltaSeconds) {
    for (const instance of this.instances.values()) instance.controller.update(deltaSeconds);
  }
  get(instanceId) { return this.instances.get(instanceId) || null; }
  list() { return [...this.instances.values()]; }
}
