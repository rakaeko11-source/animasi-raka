import test from "node:test";
import assert from "node:assert/strict";
import { CharacterController } from "../src/characters/character-system.js";

test("behavior action drives the attached procedural motion handler", () => {
  const calls = [];
  const instance = {
    instanceId: "test-character",
    proceduralUpdate: context => calls.push(context),
    animations: []
  };
  const definition = { capabilities: ["idle", "walk", "wave"], actions: {} };
  const controller = new CharacterController(instance, definition);

  assert.equal(controller.play("walk"), true);
  controller.update(1 / 60);

  assert.equal(calls.length, 1);
  assert.equal(calls[0].state, "walk");
  assert.equal(calls[0].instance, instance);
  assert.ok(calls[0].deltaSeconds > 0);
  assert.ok(calls[0].deltaSeconds <= 0.05);
});
