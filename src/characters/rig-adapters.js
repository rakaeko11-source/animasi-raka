import { validateAnatomyProfile } from "./anatomy-profiles.js";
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
  frontLeftUpper: ["frontleftupperleg", "frontleftupper", "upper_foreleg_l", "shoulder_l"],
  frontRightUpper: ["frontrightupperleg", "frontrightupper", "upper_foreleg_r", "shoulder_r"],
  rearLeftUpper: ["rearleftupperleg", "rearleftupper", "thigh_l", "upleg_l"],
  rearRightUpper: ["rearrightupperleg", "rearrightupper", "thigh_r", "upleg_r"],
  tail: ["tail", "tail1"]
};

const AVIAN_ALIASES = {
  root: ["root", "hips", "pelvis"], spine: ["spine", "body", "thorax"],
  head: ["head"], leftWing: ["leftwing", "wing_l", "wingleft"],
  rightWing: ["rightwing", "wing_r", "wingright"],
  leftLeg: ["leftleg", "leg_l"], rightLeg: ["rightleg", "leg_r"],
  neck: ["neck"], beak: ["beak", "bill"], tail: ["tail", "tail1"],
  leftWingTip: ["leftwingtip", "wingtip_l"], rightWingTip: ["rightwingtip", "wingtip_r"]
};
const SERPENTINE_ALIASES = {
  root: ["root", "hips"], bodyFront: ["bodyfront", "spine", "body1"],
  bodyMid: ["bodymid", "body2", "spine2"], bodyRear: ["bodyrear", "body3", "spine3"],
  head: ["head"], neck: ["neck"], tail: ["tail", "tail1"], jaw: ["jaw"]
};
const INSECTOID_ALIASES = {
  root: ["root", "hips"], thorax: ["thorax", "chest", "body"],
  head: ["head"], frontLeftLeg: ["frontleftleg", "leg1_l", "frontlegl"],
  frontRightLeg: ["frontrightleg", "leg1_r", "frontrightleg"],
  middleLeftLeg: ["middleleftleg", "leg2_l", "midlegl"],
  middleRightLeg: ["middlerightleg", "leg2_r", "midlegr"],
  rearLeftLeg: ["rearleftleg", "leg3_l", "rearlegl"],
  rearRightLeg: ["rearrightleg", "leg3_r", "rear_legr"],
  abdomen: ["abdomen"], leftAntenna: ["leftantenna", "antenna_l"],
  rightAntenna: ["rightantenna", "antenna_r"], mandible: ["mandible"]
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
          item.name.length > name.length && item.name.endsWith(name)
        )?.bone).find(Boolean) || null;
    }
    const missing = this.required.filter(name => !resolved[name]);
    const optionalMissing = Object.keys(resolved).filter(name =>
      !this.required.includes(name) && !resolved[name]
    );
    return {
      rigType: this.type,
      anatomy: validateAnatomyProfile(this.type),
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
  constructor() { super("humanoid", HUMANOID_ALIASES, validateAnatomyProfile("humanoid").required); }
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
      ["avian", new RigAdapter("avian", AVIAN_ALIASES, ["root", "spine", "head", "leftWing", "rightWing", "leftLeg", "rightLeg"])],
      ["serpentine", new RigAdapter("serpentine", SERPENTINE_ALIASES, ["root", "bodyFront", "bodyMid", "bodyRear", "head"])],
      ["insectoid", new RigAdapter("insectoid", INSECTOID_ALIASES, ["root", "thorax", "head", "frontLeftLeg", "frontRightLeg", "middleLeftLeg", "middleRightLeg", "rearLeftLeg", "rearRightLeg"])],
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
