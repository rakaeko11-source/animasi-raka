import test from "node:test";
import assert from "node:assert/strict";
import { PuddleSystem } from "../src/environment/puddle-system.js";

test("puddle creates a horizontal planar reflection and disposes resources", () => {
  const added = [];
  const removed = [];
  class PlaneGeometry {
    constructor(width, height) { this.width = width; this.height = height; this.disposed = false; }
    dispose() { this.disposed = true; }
  }
  class Reflector {
    constructor(geometry, options) {
      this.geometry = geometry;
      this.options = options;
      this.position = { set(x, y, z) { this.x=x; this.y=y; this.z=z; } };
      this.rotation = { x: 0 };
      this.userData = {};
      this.material = { dispose() { this.disposed = true; } };
      this.renderTarget = { dispose() { this.disposed = true; } };
    }
    getRenderTarget() { return this.renderTarget; }
  }
  const scene = { add(item) { added.push(item); }, remove(item) { removed.push(item); } };
  const system = new PuddleSystem({ THREE: { PlaneGeometry }, scene, Reflector, resolution: 1024 });
  const puddle = system.add({ x: 1, z: 2, width: 2, depth: 1 });
  assert.equal(system.count, 1);
  assert.equal(puddle.rotation.x, -Math.PI / 2);
  assert.equal(puddle.position.x, 1);
  assert.equal(puddle.options.textureWidth, 512);
  system.dispose();
  assert.equal(system.count, 0);
  assert.equal(removed[0], puddle);
  assert.equal(puddle.geometry.disposed, true);
  assert.equal(puddle.material.disposed, true);
  assert.equal(puddle.renderTarget.disposed, true);
});
