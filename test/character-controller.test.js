import test from "node:test";
import assert from "node:assert/strict";
import { CharacterRegistry, CharacterFactory } from "../src/characters/character-system.js";

test("declared capabilities do not pretend a missing animation exists", () => {
  const registry = new CharacterRegistry();
  registry.register({
    id: "test-hero",
    rigType: "humanoid",
    capabilities: ["idle", "walk"]
  });
  const factory = new CharacterFactory(registry, {});
  const root = {
    isObject3D: true,
    traverse(callback) { callback(this); }
  };
  const instance = factory.attachExisting("test-hero", root);
  assert.equal(instance.controller.supports("walk"), false);
  assert.equal(instance.controller.play("walk"), false);
  assert.equal(instance.controller.state, "idle");
});
