/**
 * Anatomy-aware rig adapters for Three.js r170.
 * Adapters discover and validate existing bones; they do not invent a rig.
 */
const HUMANOID_ALIASES = {
  hips: ["hips", "pelvis", "root"],
  spine: ["spine", "spine1", "chest"],
  head: ["head"],
  leftUpperArm: ["leftarm", "upperarm_l", "leftupperarm"],
  rightUpperArm: ["rightarm", "upperarm_r", "rightupperarm"],
  leftLowerArm: ["leftforearm", "lowerarm_l", "leftlowerarm"],
  rightLowerArm: ["rightforearm", "lowerarm_r", "rightlowerarm"],
  leftUpperLeg: ["leftupleg", "thigh_l", "leftupperleg"],
  rightUpperLeg: ["rightupleg", "thigh_r", "rightupperleg"],
  leftLowerLeg: ["leftleg", "calf_l", "leftlowerleg"],
  rightLowerLeg: ["rightleg", "calf_r", "rightlowerleg"]
};

const QUADRUPED_ALIASES = {
  root: ["root", "hips", "pelvis"],
  spine: ["spine", "spine1", "back"],
  neck: ["neck"],
  head: ["head"],
  frontLeftUpper: ["frontleftupperleg", "upper_foreleg_l", "shoulder_l"],
  frontRightUpper: ["frontrightupperleg", "upper_foreleg_r", "shoulder_r"],
  rearLeftUpper: ["rearleftupperleg", "thigh_l", "upleg_l"],
  rearRightUpper: ["rearrightupperleg", "thigh_r", "upleg_r"],
  tail: ["tail", "tail1"]
};

function normalizeBoneName(name) {
  return String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export class RigAdapter {
  constructor(type, aliases = {}, required = Object.keys(aliases)) {
    this.type = type;
    this.aliases = aliases;
    this.required = required;
  }

  inspect(root) {
    const bones = [];
    root?.traverse?.(node => {
      if (node.isBone) bones.push(node);
    });
    const byName = new Map(bones.map(bone => [normalizeBoneName(bone.name), bone]));
    const normalizedBones = bones.map(bone => ({ bone, name: normalizeBoneName(bone.name) }));
    const resolved = {};
    for (const [semantic, candidates] of Object.entries(this.aliases)) {
      resolved[semantic] = candidates.map(normalizeBoneName)
        .map(name => byName.get(name) || normalizedBones.find(item =>
          item.name.endsWith(name) || name.endsWith(item.name)
        )?.bone).find(Boolean) || null;
    }
    const missing = this.required.filter(name => !resolved[name]);
    const optionalMissing = Object.keys(resolved).filter(name =>
      !this.required.includes(name) && !resolved[name]
    );
    return {
      rigType: this.type,
      boneCount: bones.length,
      resolved,
      missing, optionalMissing,
      valid: bones.length > 0 && missing.length === 0
    };
  }

  bind(instance) {
    const report = this.inspect(instance.root);
    instance.rig = report;
    return report;
  }

  update() {}
}

export class HumanoidRigAdapter extends RigAdapter {
  constructor() { super("humanoid", HUMANOID_ALIASES); }
}

export class QuadrupedRigAdapter extends RigAdapter {
  constructor() {
    super("quadruped", QUADRUPED_ALIASES, [
      "root", "spine", "head", "frontLeftUpper", "frontRightUpper",
      "rearLeftUpper", "rearRightUpper"
    ]);
  }
}

export class CustomRigAdapter extends RigAdapter {
  constructor() { super("custom", {}); }
  inspect(root) {
    let boneCount = 0;
    root?.traverse?.(node => { if (node.isBone) boneCount++; });
    return { rigType: "custom", boneCount, resolved: {}, missing: [], valid: boneCount > 0, requiresCustomController: true };
  }
}

export class RigAdapterRegistry {
  constructor() {
    this.adapters = new Map([
      ["humanoid", new HumanoidRigAdapter()],
      ["quadruped", new QuadrupedRigAdapter()],
      ["custom", new CustomRigAdapter()]
    ]);
  }

  register(type, adapter) {
    if (!type || !adapter || typeof adapter.inspect !== "function") {
      throw new Error("A rig type and compatible adapter are required.");
    }
    if (this.adapters.has(type)) throw new Error("Rig adapter already registered: " + type);
    this.adapters.set(type, adapter);
    return adapter;
  }

  get(type) { return this.adapters.get(type) || null; }
  inspect(type, root) {
    const adapter = this.get(type);
    if (!adapter) throw new Error("No rig adapter registered for: " + type);
    return adapter.inspect(root);
  }
}
