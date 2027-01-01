/**
 * Reusable anatomy profiles. These describe semantic body structures, not a
 * single character's identity or proportions. They validate/map existing rigs;
 * they do not generate missing meshes, skeletons, or skin weights.
 */
export const ANATOMY_PROFILES = Object.freeze({
  humanoid: Object.freeze({
    family: "biped",
    reference: "human",
    required: ["hips", "spine", "head", "leftUpperArm", "rightUpperArm", "leftUpperLeg", "rightUpperLeg"],
    optional: ["neck", "chest", "jaw", "leftLowerArm", "rightLowerArm", "leftHand", "rightHand", "leftLowerLeg", "rightLowerLeg", "leftFoot", "rightFoot", "leftToes", "rightToes"],
    motionSet: ["idle", "walk", "run", "jump", "sit", "reach", "wave", "turn", "fall", "recover"]
  }),
  quadruped: Object.freeze({
    family: "four-limbed",
    reference: "mammal",
    required: ["root", "spine", "head", "frontLeftUpper", "frontRightUpper", "rearLeftUpper", "rearRightUpper"],
    optional: ["neck", "tail", "frontLeftLower", "frontRightLower", "rearLeftLower", "rearRightLower", "frontLeftPaw", "frontRightPaw", "rearLeftPaw", "rearRightPaw"],
    motionSet: ["idle", "walk", "trot", "run", "gallop", "jump", "lie", "turn"]
  }),
  avian: Object.freeze({
    family: "winged-biped",
    reference: "bird",
    required: ["root", "spine", "head", "leftWing", "rightWing", "leftLeg", "rightLeg"],
    optional: ["neck", "beak", "tail", "leftWingTip", "rightWingTip", "leftFoot", "rightFoot"],
    motionSet: ["idle", "walk", "hop", "flap", "glide", "takeoff", "land", "turn"]
  }),
  serpentine: Object.freeze({
    family: "elongated-axial",
    reference: "snake-or-wyrm",
    required: ["root", "bodyFront", "bodyMid", "bodyRear", "head"],
    optional: ["neck", "tail", "jaw", "leftFin", "rightFin"],
    motionSet: ["idle", "slither", "coil", "strike", "uncoil", "swim", "turn"]
  }),
  insectoid: Object.freeze({
    family: "multi-limbed",
    reference: "insect",
    required: ["root", "thorax", "head", "frontLeftLeg", "frontRightLeg", "middleLeftLeg", "middleRightLeg", "rearLeftLeg", "rearRightLeg"],
    optional: ["abdomen", "leftAntenna", "rightAntenna", "leftWing", "rightWing", "mandible"],
    motionSet: ["idle", "crawl", "walk", "run", "climb", "fly", "turn"]
  }),
  custom: Object.freeze({
    family: "custom",
    reference: "user-defined",
    required: ["root"],
    optional: [],
    motionSet: []
  })
});

export function getAnatomyProfile(type) {
  return ANATOMY_PROFILES[type] || null;
}

export function validateAnatomyProfile(type, profile = {}) {
  const base = getAnatomyProfile(type);
  if (!base) throw new Error("Unknown anatomy profile: " + type);
  const required = [...new Set([...(base.required || []), ...(profile.required || [])])];
  const optional = [...new Set([...(base.optional || []), ...(profile.optional || [])])]
    .filter(name => !required.includes(name));
  return Object.freeze({
    type, family: profile.family || base.family, reference: profile.reference || base.reference,
    required: Object.freeze(required), optional: Object.freeze(optional),
    motionSet: Object.freeze([...(profile.motionSet || base.motionSet)])
  });
}
