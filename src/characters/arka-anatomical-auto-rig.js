/**
 * Arka CHAR-MC-001 anatomical auto-rig v1.
 * Builds a shared humanoid skeleton and converts every semantic part to a SkinnedMesh.
 * Weights are assigned from explicit anatomical part groups; torso and limb segments
 * receive local two-bone blending. This is not a sculpted corrective-deformation system.
 */
export function createArkaAnatomicalAutoRig(THREE, model) {
  if (!THREE?.Bone || !THREE?.SkinnedMesh || !model?.isObject3D) {
    throw new Error("Three.js and a character Object3D are required.");
  }
  if (model.userData?.arkaRig?.version) throw new Error("Arka already has a rig.");

  const specs = [
    ["hips", null, [0,.91,0]], ["spine","hips",[0,1.16,0]],
    ["chest","spine",[0,1.39,0]], ["neck","chest",[0,1.54,0]],
    ["head","neck",[0,1.68,0]],
    ["leftClavicle","chest",[-.19,1.405,0]],
    ["leftUpperArm","leftClavicle",[-.205,1.405,0]],
    ["leftLowerArm","leftUpperArm",[-.405,1.235,.005]],
    ["leftHand","leftLowerArm",[-.535,.925,.045]],
    ["rightClavicle","chest",[.19,1.405,0]],
    ["rightUpperArm","rightClavicle",[.205,1.405,0]],
    ["rightLowerArm","rightUpperArm",[.405,1.235,.005]],
    ["rightHand","rightLowerArm",[.535,.925,.045]],
    ["leftUpperLeg","hips",[-.105,.51,0]],
    ["leftLowerLeg","leftUpperLeg",[-.105,.20,0]],
    ["leftFoot","leftLowerLeg",[-.105,.055,.065]],
    ["rightUpperLeg","hips",[.105,.51,0]],
    ["rightLowerLeg","rightUpperLeg",[.105,.20,0]],
    ["rightFoot","rightLowerLeg",[.105,.055,.065]]
  ];
  const bones = new Map();
  for (const [name] of specs) { const b = new THREE.Bone(); b.name = name; bones.set(name,b); }
  for (const [name,parent,position] of specs) {
    const b = bones.get(name);
    if (parent) {
      const p = specs.find(s=>s[0]===parent);
      bones.get(parent).add(b);
      b.position.set(position[0]-p[2][0],position[1]-p[2][1],position[2]-p[2][2]);
    } else { b.position.set(...position); model.add(b); }
  }
  model.updateMatrixWorld(true);
  const boneList = [...bones.values()];
  const boneIndex = new Map(boneList.map((b,i)=>[b.name,i]));

  const mapping = name => {
    const side = name.startsWith("left_") ? "left" : name.startsWith("right_") ? "right" : null;
    if (name === "pelvis" || name === "belt") return ["hips","spine"];
    if (name === "shirt_torso" || name.startsWith("shirt_") || name.startsWith("collar_") || name.startsWith("tie_") || name.startsWith("osis_") || name.startsWith("backpack_")) return ["spine","chest"];
    if (name === "neck") return ["chest","neck"];
    if (name === "head_face" || name.includes("hair") || name.includes("eye") || name.includes("iris") || name.includes("pupil") || name.includes("eyelid") || name.includes("eyebrow") || name.includes("ear") || name.startsWith("nose_") || name.startsWith("mouth_") || name.startsWith("cheek_")) return ["head"];
    if (!side) return ["chest"];
    if (name.includes("shoe")) return [side+"Foot"];
    if (name.includes("trouser") || name.includes("knee") || name.includes("crease")) return [side+"UpperLeg",side+"LowerLeg"];
    if (name.includes("sleeve")) return [side+"Clavicle",side+"UpperArm"];
    if (name.includes("upper_arm")) return [side+"UpperArm",side+"LowerArm"];
    if (name.includes("forearm")) return [side+"LowerArm",side+"Hand"];
    if (name.includes("hand") || name.includes("finger") || name.includes("thumb")) return [side+"Hand"];
    return ["chest"];
  };

  const originals = [];
  model.traverse(o=>{ if(o.isMesh) originals.push(o); });
  if (originals.length < 40) throw new Error("Arka anatomy mesh set is incomplete.");
  const skinnedMeshes = [];
  for (const source of originals) {
    source.updateMatrix();
    const geometry = source.geometry.clone();
    geometry.applyMatrix4(source.matrix);
    const pos = geometry.getAttribute("position");
    const choices = mapping(source.name).map(n=>boneIndex.get(n)).filter(Number.isInteger);
    if (!choices.length) throw new Error("Missing anatomical bone mapping: "+source.name);
    const indices = new Uint16Array(pos.count*4);
    const weights = new Float32Array(pos.count*4);
    for(let i=0;i<pos.count;i++) {
      const y=pos.getY(i);
      let a=choices[0], b=choices.length>1?choices[1]:choices[0], t=0;
      // Blend along the length of paired anatomical segments, not across unrelated parts.
      if(choices.length>1) {
        let low=0.0, high=1.0;
        if(source.name==="shirt_torso" || source.name==="pelvis" || source.name.startsWith("shirt_") || source.name.startsWith("backpack_") || source.name==="belt") {
          low=source.name==="pelvis"||source.name==="belt"?.82:1.05;
          high=source.name==="pelvis"||source.name==="belt"?1.12:1.48;
        } else if(source.name.includes("trouser")||source.name.includes("knee")||source.name.includes("crease")) {
          low=.2; high=.52;
        } else if(source.name.includes("sleeve")) { low=1.25; high=1.405; }
        else if(source.name.includes("upper_arm")) { low=1.145; high=1.27; }
        else if(source.name.includes("forearm")) { low=.89; high=1.145; }
        const descendingLimb = source.name.includes("trouser") || source.name.includes("knee") || source.name.includes("crease") || source.name.includes("sleeve") || source.name.includes("upper_arm") || source.name.includes("forearm");
        t=Math.max(0,Math.min(1,(y-low)/Math.max(.001,high-low)));
        if(descendingLimb) t=1-t;
        // Smoothstep prevents abrupt weight changes at the joint.
        t=t*t*(3-2*t);
      }
      indices[i*4]=a; weights[i*4]=1-t;
      indices[i*4+1]=b; weights[i*4+1]=t;
      if(choices.length===1) weights[i*4]=1;
    }
    geometry.setAttribute("skinIndex",new THREE.Uint16BufferAttribute(indices,4));
    geometry.setAttribute("skinWeight",new THREE.Float32BufferAttribute(weights,4));
    const mesh = new THREE.SkinnedMesh(geometry,source.material);
    mesh.name=source.name;
    mesh.castShadow=source.castShadow; mesh.receiveShadow=source.receiveShadow;
    mesh.frustumCulled=false;
    model.add(mesh);
    skinnedMeshes.push(mesh);
    source.parent?.remove(source);
  }
  model.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(boneList);
  for(const mesh of skinnedMeshes) mesh.bind(skeleton,mesh.matrixWorld.clone());
  skeleton.calculateInverses();
  // Rebind after inverse bind matrices are calculated in the final hierarchy.
  model.updateMatrixWorld(true);
  for(const mesh of skinnedMeshes) mesh.bind(skeleton,mesh.matrixWorld.clone());
  skeleton.update();
  model.userData.arkaRig = {
    version:"anatomical-skinning-v1", method:"semantic-part-mapping-with-local-two-bone-blending",
    jointCount:boneList.length, skinnedMeshCount:skinnedMeshes.length,
    vertexSkinning:true, organicCorrectives:false, requiresPoseReview:true
  };
  return {model,bones,skeleton,meshes:skinnedMeshes,report:{...model.userData.arkaRig}};
}
