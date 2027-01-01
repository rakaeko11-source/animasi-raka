import test from "node:test";
import assert from "node:assert/strict";
import { EnvironmentLifeSystem } from "../src/environment/environment-life-system.js";

class Node {
  constructor() { this.position = { x: 0, y: 0, z: 0, set(x,y,z) { this.x=x; this.y=y; this.z=z; } }; this.rotation = { x: 0, y: 0, z: 0 }; this.children = []; }
  add(child) { this.children.push(child); }
}
class Geometry { constructor() { this.disposed = false; Geometry.all.push(this); } dispose() { this.disposed = true; } }
Geometry.all = [];
class Material { constructor(options) { Object.assign(this, options); this.disposed = false; Material.all.push(this); } dispose() { this.disposed = true; } }
Material.all = [];
class Mesh extends Node { constructor(geometry, material) { super(); this.geometry=geometry; this.material=material; this.scale={x:1,y:1,z:1,set(x,y,z){this.x=x;this.y=y;this.z=z;}}; } }
class Group extends Node {}
const THREE = {
  Group, Mesh,
  MeshBasicMaterial: Material,
  SphereGeometry: Geometry,
  BoxGeometry: Geometry,
  CylinderGeometry: Geometry,
  PlaneGeometry: Geometry
};
const scene = { children: [], add(node) { this.children.push(node); }, remove(node) { this.children = this.children.filter(item => item !== node); } };

test("environment life creates ambient elements and updates them", () => {
  const life = new EnvironmentLifeSystem({ THREE, scene, seed: 4 });
  assert.equal(life.birds.length, 5);
  assert.equal(life.butterflies.length, 4);
  assert.equal(life.grass.length, 24);
  assert.ok(life.flag);
  const before = life.birds[0].root.position.x;
  life.setWind(2);
  life.update(0.05);
  assert.ok(life.birds[0].root.position.x > before);
  assert.equal(life.wind, 2);
  life.dispose();
  assert.equal(life.birds.length, 0);
  assert.equal(life.flag, null);
  assert.ok(Geometry.all.every(item => item.disposed), "all generated geometries should be disposed");
  assert.ok(Material.all.every(item => item.disposed), "all generated materials should be disposed");
});

test("environment life validates required dependencies and clamps wind", () => {
  assert.throws(() => new EnvironmentLifeSystem({ scene }), /requires THREE and scene/);
  const life = new EnvironmentLifeSystem({ THREE, scene: { add() {}, remove() {} } });
  life.setWind(9);
  assert.equal(life.wind, 3);
  life.setWind(-2);
  assert.equal(life.wind, 0);
});


test("birds and butterflies stay within bounded hover paths over long updates", () => {
  const life = new EnvironmentLifeSystem({ THREE, scene, seed: 19 });
  const birdBase = life.birds[0].baseY;
  const butterfly = life.butterflies[0];
  for (let i = 0; i < 1200; i++) life.update(0.05);
  assert.ok(Math.abs(life.birds[0].root.position.y - birdBase) <= 0.121);
  assert.ok(Math.abs(butterfly.root.position.x - butterfly.baseX) <= 0.701);
  assert.ok(Math.abs(butterfly.root.position.z - butterfly.baseZ) <= 0.601);
  life.dispose();
});
