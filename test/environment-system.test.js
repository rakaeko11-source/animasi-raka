import test from "node:test";
import assert from "node:assert/strict";
import { EnvironmentSystem } from "../src/environment/environment-system.js";

class Color {
  constructor() { this.hex = 0; }
  setHex(value) { this.hex = value; }
}
class Geometry {
  constructor() { this.attributes = {}; this.disposed = false; }
  setAttribute(name, value) { this.attributes[name] = value; }
  dispose() { this.disposed = true; }
}
class Attribute {
  constructor(array, size) { this.array = array; this.count = array.length / size; this.needsUpdate = false; }
  getX(i) { return this.array[i * 3]; }
  getY(i) { return this.array[i * 3 + 1]; }
  getZ(i) { return this.array[i * 3 + 2]; }
  setZ(i, z) { this.array[i * 3 + 2] = z; }
  setXYZ(i, x, y, z) { this.array.set([x, y, z], i * 3); }
}
class Points {
  constructor(geometry, material) { this.geometry = geometry; this.material = material; }
}
const THREE = {
  BufferGeometry: Geometry,
  BufferAttribute: Attribute,
  PointsMaterial: class { constructor(options) { Object.assign(this, options); } dispose() {} },
  Points
};

test("environment presets update sky, light and ground", () => {
  const scene = { background: new Color(), fog: { color: new Color() }, add() {}, remove() {} };
  const sunlight = { intensity: 0 };
  const ground = { material: { color: new Color() } };
  const system = new EnvironmentSystem({ THREE, scene, sunlight, ground });
  assert.equal(system.applyMode("sunset").ok, true);
  assert.equal(system.getState().mode, "sunset");
  assert.equal(sunlight.intensity, 1.55);
  assert.equal(system.applyMode("unknown").ok, false);
});

test("wind animates clouds and trees; rain can be enabled and cleared", () => {
  const scene = { background: new Color(), fog: { color: new Color() }, add() {}, remove() {} };
  const cloud = { position: { x: 0, y: 10 } };
  const tree = { rotation: { x: 0, z: 0 } };
  const system = new EnvironmentSystem({ THREE, scene, sunlight: { intensity: 0 }, clouds: [cloud], trees: [tree] });
  system.update(0.05);
  assert.notEqual(cloud.position.x, 0);
  assert.notEqual(tree.rotation.z, 0);
  system.applyMode("rainy");
  assert.equal(system.getState().raining, true);
  system.update(0.05);
  assert.equal(system.rain.geometry.attributes.position.needsUpdate, true);
  system.applyMode("sunny");
  assert.equal(system.getState().raining, false);
  assert.equal(system.rain, null);
});
