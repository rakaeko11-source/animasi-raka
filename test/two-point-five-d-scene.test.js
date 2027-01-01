import test from "node:test";
import assert from "node:assert/strict";
import { normalizeShot, sampleMotion, validateLayer } from "../src/animation/two-point-five-d-scene.js";

test("validates and clamps image layer parameters", () => {
  const layer = validateLayer({ id: "arka", url: "blob:arka", width: -2, parallax: 4, opacity: -1 });
  assert.equal(layer.width, 0.01);
  assert.equal(layer.parallax, 2);
  assert.equal(layer.opacity, 0);
  assert.equal(layer.z, 0);
});

test("rejects missing layer identity and image source", () => {
  assert.throws(() => validateLayer({ url: "x" }), /id is required/);
  assert.throws(() => validateLayer({ id: "arka" }), /URL is required/);
});

test("interpolates camera and puppet motion with bounded easing", () => {
  assert.equal(sampleMotion(0, 10, -1), 0);
  assert.equal(sampleMotion(0, 10, 1), 10);
  assert.equal(sampleMotion(0, 10, 0.5, "linear"), 5);
  assert.equal(sampleMotion(0, 10, 0.5), 5);
});

test("normalizes shot package and rejects duplicate layer ids or invalid duration", () => {
  const shot = normalizeShot({ duration: 5, layers: [{ id: "bg", url: "bg.png" }] });
  assert.equal(shot.duration, 5);
  assert.equal(shot.layers.length, 1);
  assert.throws(() => normalizeShot({ duration: 0 }), /duration/);
  assert.throws(() => normalizeShot({ duration: 3, layers: [{ id: "x", url: "a" }, { id: "x", url: "b" }] }), /unique/);
});
