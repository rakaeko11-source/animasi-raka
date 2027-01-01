/**
 * Anatomy-aware semantic animation profiles.
 * This maps actions to clips already present in a character asset; it does not
 * synthesize skeletal motion or pretend missing clips exist.
 */
const PROFILES = Object.freeze({
  humanoid: Object.freeze({
    idle: ["idle", "stand", "standing"],
    walk: ["walk", "walking", "walk_forward"],
    run: ["run", "running", "jog"],
    jump: ["jump", "jump_start"],
    sit: ["sit", "sitting"],
    wave: ["wave", "greet", "waving"],
    interact: ["interact", "interaction", "talk"]
  }),
  quadruped: Object.freeze({
    idle: ["idle", "stand", "standing"],
    walk: ["walk", "walking", "walk_forward"],
    run: ["run", "running", "gallop", "trot"],
    jump: ["jump", "leap"],
    sit: ["sit", "sitting", "lie_down"]
  }),
  avian: Object.freeze({ idle: ["idle", "perch"], walk: ["walk", "walking"], run: ["run", "running"], hop: ["hop", "hopping"], flap: ["flap", "flapping"], glide: ["glide", "soar"], takeoff: ["takeoff", "take_off"], land: ["land", "landing"] }),
  serpentine: Object.freeze({ idle: ["idle", "rest"], slither: ["slither", "slithering"], coil: ["coil", "coiling"], strike: ["strike", "attack"], swim: ["swim", "swimming"] }),
  insectoid: Object.freeze({ idle: ["idle", "rest"], crawl: ["crawl", "crawling"], walk: ["walk", "walking"], run: ["run", "running"], climb: ["climb", "climbing"], fly: ["fly", "flying"] }),
  custom: Object.freeze({})
});

const normalize = value => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

export class UniversalAnimationSystem {
  constructor(characterFactory, customProfiles = {}) {
    if (!characterFactory) throw new Error("UniversalAnimationSystem requires a CharacterFactory.");
    this.factory = characterFactory;
    this.profiles = { ...PROFILES, ...customProfiles };
  }

  resolve(instance, semanticAction) {
    const profile = this.profiles[instance.rigValidation?.rigType] || {};
    const candidates = profile[semanticAction] || [];
    const explicit = instance.controller.actions.get(semanticAction);
    if (explicit) return { action: explicit, clipName: semanticAction, source: "definition" };

    const clips = instance.animations || [];
    const wanted = new Set(candidates.map(normalize));
    const clip = clips.find(item => wanted.has(normalize(item.name)));
    if (!clip) return null;
    const action = instance.controller.mixer.clipAction(clip);
    instance.controller.actions.set(semanticAction, action);
    return { action, clipName: clip.name, source: "profile" };
  }

  play(instanceId, semanticAction, options = {}) {
    const instance = this.factory.get(instanceId);
    if (!instance) return { ok: false, reason: "unknown-instance" };
    const resolved = this.resolve(instance, semanticAction);
    if (resolved) {
      const controller = instance.controller;
      const existing = controller.actions.get(semanticAction);
      controller.actions.set(semanticAction, resolved.action);
      const ok = controller.play(semanticAction, options);
      if (!ok) controller.actions.delete(semanticAction);
      return { ok, action: semanticAction, clip: resolved.clipName, source: resolved.source };
    }
    if (instance.controller.proceduralUpdate || instance.controller.definition.capabilities.includes(semanticAction)) {
      return { ok: instance.controller.play(semanticAction, options), action: semanticAction, source: "procedural" };
    }
    return { ok: false, reason: "clip-or-procedural-handler-missing", action: semanticAction };
  }

  available(instanceId) {
    const instance = this.factory.get(instanceId);
    if (!instance) return [];
    const profile = this.profiles[instance.rigValidation?.rigType] || {};
    const result = [];
    for (const semantic of Object.keys(profile)) {
      if (this.resolve(instance, semantic)) result.push(semantic);
    }
    if (instance.controller.proceduralUpdate) {
      for (const semantic of instance.controller.definition.capabilities) {
        if (!result.includes(semantic)) result.push(semantic);
      }
    }
    return result;
  }

  update(deltaSeconds) { this.factory.update(deltaSeconds); }
}
