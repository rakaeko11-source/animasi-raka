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

test("time-of-day presets update ambient light, sun height and lamps", () => {
  const scene = { background: new Color(), fog: { color: new Color() }, add() {}, remove() {} };
  const sunlight = { intensity: 0, position: { y: 0 } };
  const ambientLight = { intensity: 0 };
  const lampHead = { material: { emissiveIntensity: 0 } };
  const system = new EnvironmentSystem({ THREE, scene, sunlight, ambientLight, lampHeads: [lampHead] });
  assert.equal(system.setTimeOfDay("night").ok, true);
  assert.equal(system.getState().timeOfDay, "night");
  assert.equal(sunlight.position.y, -3);
  assert.equal(ambientLight.intensity, 0.38);
  assert.equal(lampHead.material.emissiveIntensity, 1.8);
  assert.equal(system.setTimeOfDay("midnight").ok, false);
});

test("automatic day cycle advances through time presets", () => {
  const scene = { background: new Color(), fog: { color: new Color() }, add() {}, remove() {} };
  const sunlight = { intensity: 0, position: { y: 0 } };
  const ambientLight = { intensity: 0 };
  const system = new EnvironmentSystem({ THREE, scene, sunlight, ambientLight });
  system.time = 40;
  system.setAutoCycle(true);
  system.update(0.01);
  assert.equal(system.getState().timeOfDay, "day");
  system.time = 80;
  system.update(0.01);
  assert.equal(system.getState().timeOfDay, "sunset");
});
