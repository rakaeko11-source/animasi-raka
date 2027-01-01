/**
 * Character Behavior System
 * Separates high-level intent from anatomy-specific movement and animation.
 * Behavior handlers are supplied per character; no universal locomotion is faked.
 */
const DEFAULT_TRANSITIONS = Object.freeze({
  idle: ["wander", "follow", "approach", "greet", "avoid"],
  wander: ["idle", "follow", "approach", "greet", "avoid"],
  follow: ["idle", "approach", "greet", "avoid", "wander"],
  approach: ["idle", "follow", "greet", "avoid"],
  greet: ["idle", "follow", "approach", "avoid"],
  avoid: ["idle", "wander", "follow"]
});

export class BehaviorRegistry {
  constructor() { this.behaviors = new Map(); }

  register(name, definition) {
    if (!/^[a-z][a-z0-9_-]*$/.test(name || "")) throw new Error("Behavior needs a stable lowercase name.");
    if (this.behaviors.has(name)) throw new Error("Behavior already registered: " + name);
    if (!definition || typeof definition.update !== "function") {
      throw new Error("Behavior requires an update(context) handler.");
    }
    const safe = Object.freeze({
      priority: 0,
      animation: null,
      transitions: DEFAULT_TRANSITIONS[name] || [],
      ...definition,
      transitions: Object.freeze([...(definition.transitions || DEFAULT_TRANSITIONS[name] || [])])
    });
    this.behaviors.set(name, safe);
    return safe;
  }

  get(name) { return this.behaviors.get(name) || null; }
  list() { return [...this.behaviors.keys()]; }
}

export class CharacterBehaviorSystem {
  constructor(characterFactory, animationSystem, registry = new BehaviorRegistry()) {
    if (!characterFactory) throw new Error("CharacterBehaviorSystem requires CharacterFactory.");
    this.factory = characterFactory;
    this.animationSystem = animationSystem || null;
    this.registry = registry;
    this.controllers = new Map();
  }

  attach(instanceId, options = {}) {
    const instance = this.factory.get(instanceId);
    if (!instance) throw new Error("Unknown character instance: " + instanceId);
    if (this.controllers.has(instanceId)) throw new Error("Behavior controller already attached: " + instanceId);
    const controller = {
      instance, state: options.initial || "idle", elapsed: 0,
      traits: Object.freeze({ ...options.traits }),
      context: { ...(options.context || {}) },
      enabled: true, lastReason: "initial"
    };
    const initial = this.registry.get(controller.state);
    if (!initial) throw new Error("Unknown initial behavior: " + controller.state);
    this.controllers.set(instanceId, controller);
    initial.enter?.(this.makeContext(controller));
    if (initial.animation) this.animationSystem?.play(instanceId, initial.animation);
    return controller;
  }

  makeContext(controller) {
    return {
      instance: controller.instance,
      root: controller.instance.root,
      state: controller.state,
      elapsed: controller.elapsed,
      deltaSeconds: controller.deltaSeconds || 0,
      traits: controller.traits,
      data: controller.context,
      setContext: patch => Object.assign(controller.context, patch),
      transition: (next, reason = "handler") => this.transition(controller.instance.instanceId, next, reason),
      animation: (action, options) => this.animationSystem?.play(controller.instance.instanceId, action, options)
    };
  }

  transition(instanceId, nextState, reason = "external") {
    const controller = this.controllers.get(instanceId);
    const next = this.registry.get(nextState);
    if (!controller || !next || !controller.enabled) return false;
    if (controller.state === nextState) return true;
    const current = this.registry.get(controller.state);
    if (current && !current.transitions.includes(nextState)) return false;
    current?.exit?.(this.makeContext(controller), nextState);
    controller.state = nextState;
    controller.elapsed = 0;
    controller.lastReason = reason;
    next.enter?.(this.makeContext(controller), current?.name || null);
    if (next.animation) this.animationSystem?.play(instanceId, next.animation, next.animationOptions || {});
    return true;
  }

  trigger(instanceId, eventName, payload = {}) {
    const controller = this.controllers.get(instanceId);
    if (!controller) return false;
    const current = this.registry.get(controller.state);
    const handler = current?.events?.[eventName];
    if (typeof handler !== "function") return false;
    const next = handler({ ...this.makeContext(controller), payload });
    return typeof next === "string" ? this.transition(instanceId, next, "event:" + eventName) : true;
  }

  update(deltaSeconds) {
    const delta = Math.min(Math.max(Number(deltaSeconds) || 0, 0), 0.05);
    for (const controller of this.controllers.values()) {
      if (!controller.enabled) continue;
      controller.deltaSeconds = delta;
      controller.elapsed += delta;
      const behavior = this.registry.get(controller.state);
      const next = behavior?.update(this.makeContext(controller));
      if (typeof next === "string" && next !== controller.state) {
        this.transition(controller.instance.instanceId, next, "update");
      }
    }
  }

  setContext(instanceId, patch) {
    const controller = this.controllers.get(instanceId);
    if (!controller) return false;
    Object.assign(controller.context, patch);
    return true;
  }

  detach(instanceId) { return this.controllers.delete(instanceId); }
  get(instanceId) { return this.controllers.get(instanceId) || null; }
}
