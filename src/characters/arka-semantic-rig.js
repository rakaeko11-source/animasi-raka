/**
 * Arka CHAR-MC-001 semantic skeleton v1.
 * Uses explicit anatomical joint locations and rigid semantic mesh attachment.
 * This is a hierarchy/attachment rig, NOT vertex skinning or organic deformation.
 */
export function createArkaSemanticRig(THREE, model) {
  if (!THREE?.Bone || !THREE?.Vector3 || !model?.isObject3D) {
    throw new Error("Three.js Bone and a character Object3D are required.");
  }
  if (model.userData?.arkaRig?.version) {
    throw new Error("Arka semantic rig is already installed.");
  }

  model.updateMatrixWorld(true);
  const specs = [
    ["hips", null, [0, .91, 0]],
    ["spine", "hips", [0, 1.16, 0]],
    ["chest", "spine", [0, 1.39, 0]],
    ["neck", "chest", [0, 1.54, 0]],
    ["head", "neck", [0, 1.68, 0]],
    ["leftClavicle", "chest", [-.19, 1.405, 0]],
    ["leftUpperArm", "leftClavicle", [-.205, 1.405, 0]],
    ["leftLowerArm", "leftUpperArm", [-.405, 1.235, .005]],
    ["leftHand", "leftLowerArm", [-.535, .925, .045]],
    ["rightClavicle", "chest", [.19, 1.405, 0]],
    ["rightUpperArm", "rightClavicle", [.205, 1.405, 0]],
    ["rightLowerArm", "rightUpperArm", [.405, 1.235, .005]],
    ["rightHand", "rightLowerArm", [.535, .925, .045]],
    ["leftUpperLeg", "hips", [-.105, .51, 0]],
    ["leftLowerLeg", "leftUpperLeg", [-.105, .20, 0]],
    ["leftFoot", "leftLowerLeg", [-.105, .055, .065]],
    ["rightUpperLeg", "hips", [.105, .51, 0]],
    ["rightLowerLeg", "rightUpperLeg", [.105, .20, 0]],
    ["rightFoot", "rightLowerLeg", [.105, .055, .065]]
  ];
  const bones = new Map();
  for (const [name] of specs) {
    const bone = new THREE.Bone();
    bone.name = name;
    bones.set(name, bone);
  }
  for (const [name, parentName, position] of specs) {
    const bone = bones.get(name);
    if (parentName) {
      const parentSpec = specs.find(item => item[0] === parentName);
      bones.get(parentName).add(bone);
      bone.position.set(
        position[0] - parentSpec[2][0],
        position[1] - parentSpec[2][1],
        position[2] - parentSpec[2][2]
      );
    } else {
      bone.position.set(...position);
      model.add(bone);
    }
  }
  model.updateMatrixWorld(true);

  const resolveBone = name => {
    if (/^(left|right)_shoe/.test(name)) return name.startsWith("left") ? "leftFoot" : "rightFoot";
    if (/^(left|right)_trouser_leg|^(left|right)_knee|^(left|right)_crease/.test(name)) {
      return name.startsWith("left") ? "leftUpperLeg" : "rightUpperLeg";
    }
    if (/^(left|right)_sleeve/.test(name)) return name.startsWith("left") ? "leftClavicle" : "rightClavicle";
    if (/^(left|right)_upper_arm/.test(name)) return name.startsWith("left") ? "leftUpperArm" : "rightUpperArm";
    if (/^(left|right)_forearm/.test(name)) return name.startsWith("left") ? "leftLowerArm" : "rightLowerArm";
    if (/^(left|right)_hand|^(left|right)_finger_|^(left|right)_thumb/.test(name)) return name.startsWith("left") ? "leftHand" : "rightHand";
    if (name === "pelvis" || name === "belt") return "hips";
    if (/^(shirt_|collar_|tie_|osis_|backpack_|right_|left_)/.test(name)) {
      if (name.startsWith("backpack_")) return "chest";
      if (name.startsWith("osis_") || name.startsWith("shirt_") || name.startsWith("collar_") || name.startsWith("tie_")) return "chest";
    }
    if (/^(neck)$/.test(name)) return "neck";
    if (/^(head_face|nose_|mouth_|cheek_|hair_|.*_ear|.*_eye_|.*_iris|.*_pupil|.*_eyelid|.*_eyebrow)/.test(name)) return "head";
    return "chest";
  };

  const parts = [];
  model.updateMatrixWorld(true);
  const meshes = [];
  model.traverse(object => {
    if (object !== model && object.isMesh) meshes.push(object);
  });
  for (const mesh of meshes) {
    const boneName = resolveBone(mesh.name);
    const bone = bones.get(boneName);
    if (!bone) throw new Error("No semantic bone mapping for mesh: " + mesh.name);
    bone.attach(mesh);
    parts.push({ mesh: mesh.name, bone: boneName });
  }
  model.updateMatrixWorld(true);
  model.userData.arkaRig = {
    version: "semantic-rigid-v1",
    method: "explicit-joint-hierarchy-and-rigid-part-attachment",
    jointCount: bones.size,
    attachedPartCount: parts.length,
    vertexSkinning: false,
    organicDeformation: false,
    requiresReview: true
  };
  return { model, bones, parts, report: { ...model.userData.arkaRig } };
}
