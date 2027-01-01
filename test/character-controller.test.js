import test from "node:test";
import assert from "node:assert/strict";
import { CharacterController } from "../src/characters/character-system.js";

test("declared capabilities do not pretend a missing animation exists", () => {
  const definition = { capabilities: ["idle", "walk"], actions: {} };
  const instance = { proceduralUpdate: null, rigAdapter: null, animations: [] };
  const controller = new CharacterController(instance, definition);
  assert.equal(controller.supports("walk"), false);
  assert.equal(controller.play("walk"), false);
  assert.equal(controller.state, "idle");
});


test("procedural callbacks only accept declared capabilities", () => {
  const instance = { proceduralUpdate() {}, animations: [] };
  const controller = new CharacterController(instance, { capabilities: ["walk"], actions: {} });
  assert.equal(controller.supports("walk"), true);
  assert.equal(controller.play("walk"), true);
  assert.equal(controller.supports("fly"), false);
  assert.equal(controller.play("fly"), false);
  assert.equal(controller.state, "walk");
});
