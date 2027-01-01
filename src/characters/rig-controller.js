/**
 * Runtime controls for existing skeletal bones and facial morph targets.
 * This module does not generate a skeleton, mesh, or missing facial shapes.
 */
const normalize = value => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

const EXPRESSION_ALIASES = Object.freeze({
  neutral: {},
  happy: { smile: ["smile", "happy", "mouthsmile"], cheekRaise: ["cheekraise", "cheeksquint"] },
  sad: { frown: ["frown", "sad", "mouthfrown"], browDown: ["browdown", "browlowerer"] },
  angry: { browDown: ["browdown", "browlowerer"], squint: ["squint", "eyesquint"] },
  surprised: { jawOpen: ["jawopen", "mouthopen"], browUp: ["browup", "browinnerup"], eyesWide: ["eyeswide", "eyeswide"] },
  blink: { blink: ["blink", "eyeblink", "eyesclosed"] }
});

const BONE_ALIASES = Object.freeze({
  humanoid: {
    head: ["head"], neck: ["neck"],
    leftUpperArm: ["leftarm", "leftupperarm", "upperarml"],
    rightUpperArm: ["rightarm", "rightupperarm", "upperarmr"],
    leftLowerArm: ["leftforearm", "leftlowerarm", "forearml"],
    rightLowerArm: ["rightforearm", "rightlowerarm", "forearmr"],
    leftUpperLeg: ["leftupleg", "leftthigh", "thighl"],
    rightUpperLeg: ["rightupleg", "rightthigh", "thighr"],
    leftLowerLeg: ["leftleg", "leftcalf", "calfl"],
    rightLowerLeg: ["rightleg", "rightcalf", "calfr"]
  },
  quadruped: {
    head: ["head"], neck: ["neck"], tail: ["tail", "tail1"],
    frontLeftUpper: ["frontleftupperleg", "upperforelegl", "shoulderl"],
    frontRightUpper: ["frontrightupperleg", "upperforelegr", "shoulderr"],
    rearLeftUpper: ["rearleftupperleg", "thighl", "uplegl"],
    rearRightUpper: ["rearrightupperleg", "thighr", "uplegr"]
  },
  avian: { head: ["head"], neck: ["neck"], tail: ["tail", "tail1"], leftWing: ["leftwing", "wingl"], rightWing: ["rightwing", "wingr"], leftLeg: ["leftleg", "legl"], rightLeg: ["rightleg", "legr"] },
  serpentine: { head: ["head"], neck: ["neck"], bodyFront: ["bodyfront", "spine"], bodyMid: ["bodymid", "spine2"], bodyRear: ["bodyrear", "spine3"], tail: ["tail", "tail1"] },
  insectoid: { head: ["head"], thorax: ["thorax", "chest"], abdomen: ["abdomen"], frontLeftLeg: ["frontleftleg", "leg1l"], frontRightLeg: ["frontrightleg", "leg1r"], middleLeftLeg: ["middleleftleg", "leg2l"], middleRightLeg: ["middlerightleg", "leg2r"], rearLeftLeg: ["rearleftleg", "leg3l"], rearRightLeg: ["rearrightleg", "leg3r"] },
  custom: {}
});

export class CharacterRigController {
  constructor(instance) {
    if (!instance?.root) throw new Error("Rig controller requires a character instance with root.");
    this.instance = instance;
    this.bones = new Map();
    this.boneRest = new Map();
    this.morphs = [];
    this.morphRest = new Map();
    this.scan();
  }

  scan() {
    this.bones.clear();
    this.boneRest.clear();
    this.morphs = [];
    this.morphRest.clear();
    const boneNames = BONE_ALIASES[this.instance.rigValidation?.rigType] || {};
    // The adapter's resolved semantic map is authoritative. Alias scanning is
    // retained only as a fallback for legacy instances without adapter reports.
    for (const [semantic, bone] of Object.entries(this.instance.rigValidation?.resolved || {})) {
      if (bone?.isBone) {
        this.bones.set(semantic, bone);
        this.boneRest.set(bone, bone.quaternion?.clone?.() || null);
      }
    }
    const nodes = [];
    this.instance.root.traverse?.(node => {
      nodes.push(node);
      if (node.isBone) {
        const name = normalize(node.name);
        this.boneRest.set(node, node.quaternion?.clone?.() || null);
        for (const [semantic, aliases] of Object.entries(boneNames)) {
          if (!this.bones.has(semantic) && aliases.some(alias => name === normalize(alias) || (name.length > normalize(alias).length && name.endsWith(normalize(alias))))) {
            this.bones.set(semantic, node);
          }
        }
      }
      if (node.morphTargetDictionary && node.morphTargetInfluences) {
        for (const [name, index] of Object.entries(node.morphTargetDictionary)) {
          this.morphs.push({ mesh: node, name, normalized: normalize(name), index });
          this.morphRest.set(node.uuid + ":" + index, node.morphTargetInfluences[index] || 0);
        }
      }
    });
    return this.report();
  }

  report() {
    return {
      bones: [...this.bones.keys()],
      boneCount: this.boneRest.size,
      morphTargetCount: this.morphs.length,
      expressions: Object.keys(EXPRESSION_ALIASES)
    };
  }

  setBoneRotation(semantic, rotation = {}) {
    const bone = this.bones.get(semantic);
    if (!bone) return { ok: false, reason: "bone-not-found", semantic };
    for (const axis of ["x", "y", "z"]) {
      if (rotation[axis] !== undefined) {
        const value = Number(rotation[axis]);
        if (!Number.isFinite(value)) return { ok: false, reason: "invalid-rotation", axis };
        bone.rotation[axis] = value;
      }
    }
    bone.updateMatrix?.();
    return { ok: true, semantic };
  }

  resetPose() {
    for (const [bone, quaternion] of this.boneRest) {
      if (quaternion && bone.quaternion) bone.quaternion.copy(quaternion);
    }
    return { ok: true };
  }

  setExpression(expression, intensity = 1) {
    const definition = EXPRESSION_ALIASES[expression];
    if (!definition) return { ok: false, reason: "unknown-expression", expression };
    const amount = Math.max(0, Math.min(1, Number(intensity)));
    if (!Number.isFinite(amount)) return { ok: false, reason: "invalid-intensity" };
    const changed = [];
    const missing = [];
    for (const item of this.morphs) {
      const key = item.mesh.uuid + ":" + item.index;
      item.mesh.morphTargetInfluences[item.index] = this.morphRest.get(key) || 0;
    }
    if (expression === "neutral") {
      return { ok: true, expression, changed: this.morphs.length, missing: [] };
    }
    for (const [semantic, aliases] of Object.entries(definition)) {
      const matches = this.morphs.filter(item => aliases.some(alias => item.normalized === normalize(alias) || item.normalized.includes(normalize(alias))));
      if (!matches.length) missing.push(semantic);
      for (const item of matches) {
        item.mesh.morphTargetInfluences[item.index] = amount;
        changed.push(item.name);
      }
    }
    return { ok: changed.length > 0, expression, changed, missing, reason: changed.length ? undefined : "morph-targets-not-found" };
  }
}
