import { VehiclePhysics, VehicleRigController, VehicleFleetSystem } from "./vehicle-physics.js";
import { applyAnimeCelShading } from "../render/anime-cel-shading.js";

/**
 * Scene-level bridge between Three.js vehicle models and the fleet physics.
 * The caller supplies a rigged or static vehicle Object3D; this class owns
 * simulation, input routing, fleet collisions and visual transform syncing.
 */
export class VehicleSceneSystem {
  constructor({ scene, THREE = null, collisionRestitution = 0.18, collisionIterations = 2 } = {}) {
    if (!scene?.add) throw new Error("VehicleSceneSystem requires a Three.js scene.");
    this.scene = scene;
    this.THREE = THREE;
    this.styles = new Map();
    this.fleet = new VehicleFleetSystem({ collisionRestitution, collisionIterations });
    this.rigs = new Map();
    this.inputs = {};
    this.environment = {};
  }

  add(id, { type = "car", root, wheels = [], steeringWheels = [], propeller = null, rotor = null, radius = 1.2, position = {}, physicsOptions = {}, onCollision = null } = {}) {
    if (!root?.position?.set || !root?.rotation?.set) throw new Error("Vehicle root must provide Three.js position and rotation transforms.");
    if (this.rigs.has(id)) throw new Error("Vehicle id already exists: " + id);
    const physics = new VehiclePhysics({ ...physicsOptions, type });
    physics.reset(position);
    const rig = new VehicleRigController({ physics, root, wheels, steeringWheels, propeller, rotor });
    if (this.THREE) this.styles.set(id, applyAnimeCelShading(root, this.THREE, { levels: 4 }));
    if (!root.parent) this.scene.add(root);
    this.fleet.add(id, physics, { radius, onCollision });
    this.rigs.set(id, rig);
    rig.sync(0);
    return { physics, rig };
  }

  remove(id, { removeObject = true } = {}) {
    const rig = this.rigs.get(id);
    if (!rig) return false;
    this.fleet.remove(id);
    this.styles.get(id)?.dispose();
    this.styles.delete(id);
    this.rigs.delete(id);
    if (removeObject) rig.root.parent?.remove?.(rig.root);
    return true;
  }

  get(id) { return this.fleet.get(id); }

  setInputs(inputs = {}, environment = {}) {
    this.inputs = inputs || {};
    this.environment = environment || {};
    return this;
  }

  update(deltaSeconds, inputs = this.inputs, environment = this.environment) {
    const result = this.fleet.update(deltaSeconds, inputs, environment);
    for (const rig of this.rigs.values()) rig.sync(deltaSeconds);
    return result;
  }

  dispose({ removeObjects = true } = {}) {
    for (const id of [...this.rigs.keys()]) this.remove(id, { removeObject: removeObjects });
    this.fleet.dispose();
  }
}
