import test from "node:test";
import assert from "node:assert/strict";
import { VehicleSceneSystem } from "../src/vehicles/vehicle-scene-system.js";

function makeRoot() {
  return {
    position: { set(x,y,z) { this.x=x; this.y=y; this.z=z; } },
    rotation: { set(x,y,z,order) { this.x=x; this.y=y; this.z=z; this.order=order; } },
    parent: null
  };
}
function makeScene() {
  return {
    children: [],
    add(root) { this.children.push(root); root.parent=this; },
    remove(root) { this.children=this.children.filter(item=>item!==root); root.parent=null; }
  };
}

test("VehicleSceneSystem adds, simulates, synchronizes and removes a vehicle model", () => {
  const scene = makeScene();
  const system = new VehicleSceneSystem({ scene });
  const root = makeRoot();
  const wheel = { rotation: { x: 0, y: 0 } };
  const { physics } = system.add("hero-car", { type: "car", root, wheels: [wheel], position: { x: 2, z: -1 } });
  assert.equal(scene.children.length, 1);
  assert.equal(root.position.x, 2);
  system.setInputs({ "hero-car": { throttle: 1 } });
  for (let i=0; i<120; i++) system.update(1/60);
  assert.ok(physics.state.speed > 0);
  assert.ok(root.position.z > -1);
  assert.ok(wheel.rotation.x > 0);
  assert.equal(system.get("hero-car"), physics);
  assert.equal(system.remove("hero-car"), true);
  assert.equal(scene.children.length, 0);
  assert.equal(system.remove("hero-car"), false);
});

test("VehicleSceneSystem routes fleet collisions to both vehicle callbacks", () => {
  const scene = makeScene();
  const system = new VehicleSceneSystem({ scene });
  const a = makeRoot(), b = makeRoot();
  let hits = 0;
  const car = system.add("a", { type: "car", root: a, position: { x: 0, z: 0 }, radius: 1, onCollision: () => hits++ }).physics;
  const truck = system.add("b", { type: "truck", root: b, position: { x: 1, z: 0 }, radius: 1, onCollision: () => hits++ }).physics;
  car.state.vx = 2;
  truck.state.vx = -1;
  const result = system.update(1/120);
  assert.ok(result.collisions.length > 0);
  assert.equal(hits, 2);
});
