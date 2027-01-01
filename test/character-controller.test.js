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
