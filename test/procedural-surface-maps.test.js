import test from "node:test";
import assert from "node:assert/strict";
import { applyProceduralSurfaceDetail, configureCinematicRenderer, createProceduralSurfaceMaps } from "../src/render/procedural-surface-maps.js";

test("surface detail maps preserve the material's authored color map", () => {
  const repeatCalls = [];
  const makeMap = () => ({ repeat: { set: (...v) => repeatCalls.push(v) }, clone() { return makeMap(); } });
  const maps = { roughness: makeMap(), bump: makeMap() };
  const colorMap = { name: "authored-color" };
  const material = { map: colorMap, roughness: 0.4 };
  applyProceduralSurfaceDetail(material, maps, { repeat: 7, bumpScale: 0.02 });
  assert.equal(material.map, colorMap);
  assert.notEqual(material.roughnessMap, maps.roughness);
  assert.notEqual(material.bumpMap, maps.bump);
  assert.equal(material.bumpScale, 0.02);
  assert.equal(material.roughness, 0.65);
  assert.equal(material.needsUpdate, true);
  assert.deepEqual(repeatCalls, [[7, 7], [7, 7]]);
});

test("surface detail map inputs are validated and bump strength is clamped", () => {
  assert.throws(() => applyProceduralSurfaceDetail(null, {}), /required/);
  const maps = {
    roughness: { repeat: { set() {} } },
    bump: { repeat: { set() {} } }
  };
  const material = { roughness: 0.9 };
  applyProceduralSurfaceDetail(material, maps, { bumpScale: 10 });
  assert.equal(material.bumpScale, 0.08);
});

test("cinematic renderer uses Three.js ACES and soft shadow constants", () => {
  const renderer = { shadowMap: {} };
  const THREE = { ACESFilmicToneMapping: 6, SRGBColorSpace: "srgb", PCFSoftShadowMap: 4 };
  const result = configureCinematicRenderer(renderer, THREE, { exposure: 1.08 });
  assert.equal(renderer.toneMapping, 6);
  assert.equal(renderer.toneMappingExposure, 1.08);
  assert.equal(renderer.outputColorSpace, "srgb");
  assert.equal(renderer.shadowMap.enabled, true);
  assert.equal(renderer.shadowMap.type, 4);
  assert.equal(result.toneMapping, "ACESFilmicToneMapping");
});

test("procedural map generation requires browser canvas support", () => {
  assert.throws(() => createProceduralSurfaceMaps({}), /browser canvas/);
});
