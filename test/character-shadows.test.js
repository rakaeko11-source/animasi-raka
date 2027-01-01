import test from "node:test";
import assert from "node:assert/strict";
import { configureCharacterShadows } from "../src/characters/character-system.js";

test("character shadow setup configures every mesh but ignores groups", () => {
  const meshes = [{ isMesh: true }, { isMesh: true }, { isMesh: false }];
  const root = { traverse(callback) { meshes.forEach(callback); } };
  assert.equal(configureCharacterShadows(root), 2);
  assert.equal(meshes[0].castShadow, true);
  assert.equal(meshes[0].receiveShadow, true);
  assert.equal(meshes[1].castShadow, true);
  assert.equal(configureCharacterShadows(root, { castShadow: false, receiveShadow: true }), 2);
  assert.equal(meshes[0].castShadow, false);
  assert.equal(meshes[0].receiveShadow, true);
});
